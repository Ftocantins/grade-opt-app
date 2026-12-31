"""HTTP contract tests, including real local Auth, RLS and commit visibility."""

from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from uuid import UUID, uuid4

import psycopg
import pytest
from fastapi.testclient import TestClient

from backend.app.services import clinics
from backend.tests.local_purchases import seed_purchase
from backend.tests.test_auth import api, check_error
from backend.tests.test_clinics_schema import GOLDEN, fields
from backend.tests.test_me import account, read


def test_auth_and_production_gate(api):
    provider, client = api
    key = {"Idempotency-Key": str(uuid4())}
    headers = key | {"Authorization": "Bearer " + provider.token()}
    check_error(client.post("/clinics", headers=key, json=GOLDEN), 401, "unauthenticated")
    provider.user["is_anonymous"] = True
    check_error(client.post("/clinics", headers=headers, json=GOLDEN), 401, "unauthenticated")
    provider.user["is_anonymous"] = False
    provider.user_status = 429
    limited = client.post("/clinics", headers=headers, json=GOLDEN)
    check_error(limited, 429, "rate_limited")
    assert limited.headers["retry-after"] == "17"
    provider.user_status = 503
    check_error(client.post("/clinics", headers=headers, json=GOLDEN), 503, "unavailable")
    provider.user_status = 200
    check_error(client.post("/clinics", headers=headers, json=GOLDEN), 403, "subscription_required")


def test_reject_invalid_request_before_transaction(api, monkeypatch):
    provider, client = api
    auth = {"Authorization": "Bearer " + provider.token()}
    headers = auth | {"Idempotency-Key": str(uuid4())}
    monkeypatch.setattr(clinics, "create_clinic", lambda *args: pytest.fail("unexpected creation"))
    check_error(client.post("/clinics?role=gestor", headers=headers, json=GOLDEN), 400, "bad_request")
    check_error(client.post("/clinics", headers=headers, content="{}"), 400, "bad_request")
    assert fields(client.post("/clinics", headers=auth, json=GOLDEN)) == [
        {"path": "header.idempotency_key", "code": "required"}
    ]
    repeated = [*headers.items(), ("Idempotency-Key", str(uuid4()))]
    assert fields(client.post("/clinics", headers=repeated, json=GOLDEN)) == [
        {"path": "header.idempotency_key", "code": "duplicate"}
    ]
    for change, path, code in [
        ({"user_id": "private"}, "body", "unexpected_field"),
        ({"timezone": "+03:00"}, "timezone", "unsupported_value"),
        ({"operating_hours": [GOLDEN["operating_hours"][0],
                              {"weekday": 1, "start": "09:00", "end": "13:00"}]},
         "operating_hours.1.start", "overlap"),
    ]:
        assert fields(client.post("/clinics", headers=headers, json=GOLDEN | change)) == [
            {"path": path, "code": code}
        ]


@contextmanager
def buyer(resources, plan="Essencial", limit=None):
    status, db = resources
    email = f"{uuid4().hex}@example.org"
    purchase = seed_purchase(db, email, plan, custom_limit=limit)
    try:
        with account(status, email, "Test") as (actor, auth):
            try:
                yield actor, auth
            finally:
                with db.transaction():
                    ids = [r[0] for r in db.execute(
                        "select clinic_id from app.clinic_creation_receipts where actor_id=%s", (actor,)
                    )]
                    db.execute("delete from local_purchases.allocations where clinic_id=any(%s)", (ids,))
                    db.execute("delete from app.clinic_creation_receipts where actor_id=%s", (actor,))
                    db.execute("delete from app.audit_events where actor_id=%s", (actor,))
                    db.execute("delete from app.clinic_hours where clinic_id=any(%s)", (ids,))
                    db.execute("delete from app.clinic_memberships where clinic_id=any(%s)", (ids,))
                    db.execute("delete from app.clinics where id=any(%s)", (ids,))
    finally:
        db.execute("delete from local_purchases.subscriptions where id=%s", (purchase,))


def post(client, auth, key, payload=GOLDEN):
    return client.post("/clinics", json=payload, headers=auth | {"Idempotency-Key": str(key)})


def test_commit_before_lost_response_and_equivalent_replay(local_client, local_resources):
    _, db = local_resources
    key = uuid4()
    with buyer(local_resources) as (actor, auth):
        committed = []

        async def disconnect(scope, receive, send):
            async def drop(message):
                if message["type"] == "http.response.start":
                    assert message["status"] == 201
                    # A different database connection must see the commit before headers.
                    committed.extend(db.execute("""
                        select r.clinic_id from app.clinic_creation_receipts r
                        join app.audit_events a using (clinic_id,actor_id)
                        join local_purchases.allocations l using (clinic_id)
                        where r.actor_id=%s and r.idempotency_key=%s
                    """, (actor, key)).fetchall())
                    raise ConnectionResetError("lost response")
            await local_client.app(scope, receive, drop)

        with pytest.raises(ConnectionResetError):
            post(TestClient(disconnect), auth, key)
        [(clinic,)] = committed
        split = GOLDEN | {"name": "  Clínica Horizonte ", "operating_hours": [
            *reversed(GOLDEN["operating_hours"][1:]),
            {"weekday": 1, "start": "10:00", "end": "12:00"},
            {"weekday": 1, "start": "08:00", "end": "10:00"},
        ]}
        response = post(local_client, auth, key, split)
        assert response.status_code == 200
        assert response.json() == {"clinic_id": str(clinic), "creator_user_id": str(actor)}
        assert response.headers["cache-control"] == "private, no-store"
        assert len(read(local_client, auth)["memberships"]) == 1
        check_error(post(local_client, auth, key, GOLDEN | {"name": "Changed"}), 409, "idempotency_conflict")
        assert db.execute("select name from app.clinics where id=%s", (clinic,)).fetchone() == (GOLDEN["name"],)
        db.execute("update app.clinic_memberships set status='revoked' where clinic_id=%s", (clinic,))
        for payload in (GOLDEN, GOLDEN | {"name": "Changed"}):
            check_error(post(local_client, auth, key, payload), 403, "access_denied")


@pytest.mark.parametrize("plan,limit", [
    ("Essencial", 1), ("Professional", 1), ("Escala", 3), ("Personalizado", 4), ("Personalizado", None),
])
def test_plan_limits(local_client, local_resources, plan, limit):
    with buyer(local_resources, plan, limit if plan == "Personalizado" else None) as (actor, auth):
        for _ in range(limit or 0):
            response = post(local_client, auth, uuid4())
            assert response.status_code == 201
            assert response.headers["cache-control"] == "private, no-store"
            assert response.json() == {
                "clinic_id": str(UUID(response.json()["clinic_id"])), "creator_user_id": str(actor),
            }
        check_error(post(local_client, auth, uuid4()), 403,
                    "clinic_limit_reached" if limit else "subscription_required")
        entry = read(local_client, auth)
        assert len(entry["memberships"]) == (limit or 0)
        assert entry["clinic_creation"] == {"allowed": False, "remaining_clinics": 0}


def test_cross_account_key_and_independent_gerente(local_client, local_resources):
    _, db = local_resources
    key = uuid4()
    with buyer(local_resources) as (a, first), buyer(local_resources) as (b, second):
        one = post(local_client, first, key)
        assert one.status_code == 201
        db.execute("""
            insert into app.clinic_memberships (clinic_id,user_id,role,status)
            values (%s,%s,'gerente','active')
        """, (one.json()["clinic_id"], b))
        try:
            two = post(local_client, second, key)
            assert two.status_code == 201
            assert one.json()["clinic_id"] != two.json()["clinic_id"]
            for user, headers, original in [(a, first, one), (b, second, two)]:
                replay = post(local_client, headers, key)
                assert replay.status_code == 200 and replay.json() == original.json()
                assert replay.json()["creator_user_id"] == str(user)
            assert {m["clinic_id"]: m["role"] for m in read(local_client, second)["memberships"]} == {
                one.json()["clinic_id"]: "gerente", two.json()["clinic_id"]: "gestor",
            }
        finally:
            db.execute("delete from app.clinic_memberships where user_id=%s and clinic_id=%s",
                       (b, one.json()["clinic_id"]))


@pytest.mark.parametrize("same_key", [True, False])
def test_concurrent_http_creation(local_client, local_resources, same_key):
    local_client.app.state.pool.resize(1, 2)
    _, db = local_resources
    payload = GOLDEN | {"institutional_email": GOLDEN["contact_email"], "operating_hours": [
        {"weekday": day, "start": start, "end": end}
        for day in range(1, 6) for start, end in [("08:00", "12:00"), ("13:00", "18:00")]
    ]}
    with buyer(local_resources) as (actor, auth), ThreadPoolExecutor(max_workers=2) as executor:
        key = uuid4()
        results = list(executor.map(lambda k: post(local_client, auth, k, payload),
                                    [key, key if same_key else uuid4()]))
        created, = [response for response in results if response.status_code == 201]
        other, = [response for response in results if response.status_code != 201]
        if same_key:
            assert other.status_code == 200 and other.json() == created.json()
        else:
            check_error(other, 403, "clinic_limit_reached")
        winner = created.request.headers["Idempotency-Key"]
        replay = post(local_client, auth, winner, payload)
        assert replay.status_code == 200 and replay.json() == created.json()
        assert db.execute("""
            select r.clinic_id, m.role, m.status, a.action
            from app.clinic_creation_receipts r
            join app.clinic_memberships m using (clinic_id)
            join app.audit_events a using (clinic_id)
            join local_purchases.allocations l using (clinic_id)
            where r.actor_id=%s and m.user_id=r.actor_id and a.actor_id=r.actor_id
        """, (actor,)).fetchall() == [(UUID(created.json()["clinic_id"]), "gestor", "active", "clinic.created")]
        assert db.execute("select count(*) from app.clinic_hours where clinic_id=%s",
                          (created.json()["clinic_id"],)).fetchone() == (10,)


def test_failed_commit_and_private_database_error(local_client, local_resources, monkeypatch):
    original = clinics.user_transaction

    @contextmanager
    def failed_commit(*args):
        with original(*args) as conn:
            yield conn
            raise psycopg.OperationalError("private failure before commit")

    @contextmanager
    def wrong_sqlstate(*args):
        with original(*args) as conn:
            conn.execute("do $$ begin raise exception 'clinic_limit_reached'; end $$")
            yield conn

    with buyer(local_resources) as (_, auth):
        key = uuid4()
        for transaction, status, code in [(failed_commit, 503, "unavailable"),
                                          (wrong_sqlstate, 500, "internal_error")]:
            with monkeypatch.context() as patch:
                patch.setattr(clinics, "user_transaction", transaction)
                check_error(post(local_client, auth, key), status, code)
            assert read(local_client, auth)["memberships"] == []
        assert post(local_client, auth, key).status_code == 201
