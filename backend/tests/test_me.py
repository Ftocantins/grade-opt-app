"""Exercise /me through local Auth, the restricted pool and real RLS policies."""

import secrets
from contextlib import contextmanager
from uuid import UUID, uuid4

import httpx2
import psycopg
import pytest

from backend.app.services import me
from backend.tests.local_purchases import seed_purchase
from backend.tests.test_auth import check_error


@contextmanager
def account(status, email, name):
    issuer = status["API_URL"] + "/auth/v1"
    key = status["SERVICE_ROLE_KEY"]
    admin = {"apikey": key, "Authorization": "Bearer " + key}
    credentials = {"email": email, "password": secrets.token_urlsafe(24)}
    with httpx2.Client(trust_env=False, headers={"apikey": status["PUBLISHABLE_KEY"]}) as auth:
        created = auth.post(issuer + "/admin/users", headers=admin, json={
            **credentials, "email_confirm": True,
            "user_metadata": {"full_name": name, "role": "gestor", "paid": True},
        })
        created.raise_for_status()
        subject = UUID(created.json()["id"])
        try:
            login = auth.post(issuer + "/token?grant_type=password", json=credentials)
            login.raise_for_status()
            yield subject, {"Authorization": "Bearer " + login.json()["access_token"]}
        finally:
            auth.delete(f"{issuer}/admin/users/{subject}", headers=admin).raise_for_status()


@pytest.fixture
def purchaser(local_resources):
    status, db = local_resources
    email = f"{uuid4().hex}@example.org"
    purchase = seed_purchase(db, email, "Escala")
    try:
        with account(status, email, "  Ana  ") as (subject, headers):
            yield subject, email, headers, purchase
    finally:
        db.execute("DELETE FROM local_purchases.subscriptions WHERE id=%s", (purchase,))


def read(client, headers):
    response = client.get("/me", headers=headers)
    assert response.status_code == 200
    assert response.headers["cache-control"] == "private, no-store"
    return response.json()


def test_first_entry_and_eligibility_outage(local_client, local_admin, purchaser, monkeypatch):
    subject, email, headers, _ = purchaser
    expected = {
        "user": {"id": str(subject), "email": email, "full_name": "Ana"},
        "memberships": [],
        "clinic_creation": {"allowed": True, "remaining_clinics": 3},
    }
    assert read(local_client, headers) == expected
    execute = psycopg.Connection.execute

    def outage(conn, query, *args, **kwargs):
        if "local_purchases.subscriptions" in str(query):
            raise psycopg.errors.UndefinedTable("private SQL details")
        return execute(conn, query, *args, **kwargs)

    with monkeypatch.context() as patch:
        patch.setattr(psycopg.Connection, "execute", outage)
        check_error(local_client.get("/me", headers=headers), 503, "unavailable")
    assert read(local_client, headers) == expected
    assert not local_admin.execute(
        "SELECT 1 FROM app.profiles WHERE user_id=%s", (subject,)
    ).fetchone()


@pytest.fixture
def workspace(local_resources, purchaser):
    status, db = local_resources
    owner, _, _, purchase = purchaser
    other = f"{uuid4().hex}@example.org"
    clinics = sorted(uuid4() for _ in range(3))
    a, b, z = clinics
    with account(status, other, ["invalid"]) as (manager, headers):
        with db.transaction(), db.cursor() as cur:
            cur.execute("INSERT INTO app.profiles(user_id, full_name) VALUES (%s,'Ana Lima')", (owner,))
            cur.executemany("""
                INSERT INTO app.clinics(id, name, contact_email, timezone)
                VALUES (%s,%s,'clinic@example.org','America/Sao_Paulo')
            """, [(z, "Alfa"), (b, "Beta"), (a, "Beta")])
            cur.executemany("""
                INSERT INTO app.clinic_memberships(clinic_id,user_id,role,status)
                VALUES (%s,%s,%s,'active')
            """, [(b, owner, "gerente"), (z, owner, "gestor"), (a, owner, "gerente"),
                  (z, manager, "gerente")])
            cur.executemany("""
                INSERT INTO app.membership_permissions(clinic_id,user_id,permission,enabled)
                VALUES (%s,%s,%s,%s)
            """, [(z, manager, "test_z", True), (z, manager, "test_a", True),
                  (z, manager, "disabled", False)])
            cur.execute("""
                INSERT INTO local_purchases.allocations(clinic_id,subscription_id) VALUES (%s,%s)
            """, (z, purchase))
        try:
            yield clinics, manager, other, headers
        finally:
            with db.transaction():
                db.execute("DELETE FROM app.membership_permissions WHERE clinic_id=ANY(%s)", (clinics,))
                db.execute("DELETE FROM app.clinic_memberships WHERE clinic_id=ANY(%s)", (clinics,))
                db.execute("DELETE FROM local_purchases.allocations WHERE clinic_id=%s", (z,))
                db.execute("DELETE FROM app.clinics WHERE id=ANY(%s)", (clinics,))
                db.execute("DELETE FROM app.profiles WHERE user_id=%s", (owner,))


def test_membership_isolation_and_revocation(local_client, local_admin, purchaser, workspace, monkeypatch):
    owner, email, headers, _ = purchaser
    (a, b, z), manager, other, manager_headers = workspace
    seen = []
    remaining = me.remaining_clinics

    def observe(conn, settings):
        seen.append(conn.execute(
            "SELECT pg_backend_pid(), current_setting('transaction_read_only')"
        ).fetchone())
        return remaining(conn, settings)

    monkeypatch.setattr(me, "remaining_clinics", observe)
    expected = {
        "user": {"id": str(owner), "email": email, "full_name": "Ana Lima"},
        "memberships": [
            {"clinic_id": str(cid), "clinic_name": name, "role": role, "permissions": []}
            for cid, name, role in [(z, "Alfa", "gestor"), (a, "Beta", "gerente"), (b, "Beta", "gerente")]
        ],
        "clinic_creation": {"allowed": True, "remaining_clinics": 2},
    }
    assert read(local_client, headers) == expected
    single = {
        "user": {"id": str(manager), "email": other, "full_name": None},
        "memberships": [{"clinic_id": str(z), "clinic_name": "Alfa", "role": "gerente",
                         "permissions": ["test_a", "test_z"]}],
        "clinic_creation": {"allowed": False, "remaining_clinics": 0},
    }
    assert read(local_client, manager_headers) == single
    local_admin.execute("UPDATE app.clinic_memberships SET status='revoked' WHERE user_id=%s", (manager,))
    assert read(local_client, manager_headers) == single | {"memberships": []}
    assert read(local_client, headers) == expected
    with local_client.app.state.pool.connection() as conn:
        pid, clean = conn.execute("""
            SELECT pg_backend_pid(), current_user=session_user
                AND nullif(current_setting('app.user_id', true), '') IS NULL
        """).fetchone()
    assert clean
    assert seen == [(pid, "on")] * 4
