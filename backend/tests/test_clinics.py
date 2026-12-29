"""Exercise the creation function through real restricted connections on gradeleve-local."""

from concurrent.futures import ThreadPoolExecutor
from queue import Queue
from time import monotonic, sleep
from uuid import uuid4

import psycopg
import pytest
from psycopg.types.json import Jsonb

from backend.app.core.database import user_transaction
from backend.tests.local_purchases import seed_purchase


@pytest.fixture
def purchaser(local_admin):
    users = []
    purchases = []

    def create(plan="Essencial", **options):
        actor = uuid4()
        email = f"{actor}@example.org"
        users.append(actor)
        if plan:
            purchases.append(seed_purchase(local_admin, email, plan, **options))
        local_admin.execute("""
            insert into auth.users (id, email, email_confirmed_at) values (%s, %s, now())
        """, (actor, email))
        return actor

    try:
        yield create
    finally:
        with local_admin.transaction():
            ids = [row[0] for row in local_admin.execute(
                "select id from app.clinics where contact_email = any(%s)",
                ([f"{actor}@example.org" for actor in users],),
            )]
            local_admin.execute("delete from local_purchases.allocations where clinic_id = any(%s)", (ids,))
            local_admin.execute("delete from app.clinic_creation_receipts where clinic_id = any(%s)", (ids,))
            local_admin.execute("delete from app.audit_events where clinic_id = any(%s)", (ids,))
            local_admin.execute("delete from app.clinic_hours where clinic_id = any(%s)", (ids,))
            local_admin.execute("delete from app.clinic_memberships where clinic_id = any(%s)", (ids,))
            local_admin.execute("delete from app.clinics where id = any(%s)", (ids,))
            local_admin.execute("delete from local_purchases.subscriptions where id = any(%s)", (purchases,))
            local_admin.execute("delete from auth.users where id = any(%s)", (users,))


def submit(conn, actor, key, name="Test"):
    payload = {
        "name": name, "address": None, "contact_email": f"{actor}@example.org",
        "institutional_email": None, "professional_count_estimate": None,
        "timezone": "America/Sao_Paulo",
        "operating_hours": [{"weekday": 7, "start": "12:00", "end": "13:00"}],
    }
    return conn.execute("select * from app.create_clinic(%s,%s,%s)",
                        (key, Jsonb(payload), uuid4())).fetchone()


def counts(admin, actor):
    return admin.execute("""
        with clinics as (select id from app.clinics where contact_email = %s)
        select (select count(*) from clinics),
               (select count(*) from app.clinic_memberships where user_id = %s),
               (select count(*) from app.clinic_hours where clinic_id in (select id from clinics)),
               (select count(*) from app.audit_events where actor_id = %s),
               (select count(*) from app.clinic_creation_receipts where actor_id = %s),
               (select count(*) from local_purchases.allocations where clinic_id in (select id from clinics))
    """, (f"{actor}@example.org", actor, actor, actor)).fetchone()


@pytest.mark.parametrize("race", ["same-key", "last-slot", "deactivated"])
def test_concurrent_creation(local_app, local_admin, purchaser, race):
    pool = local_app.state.pool
    pool.resize(1, 2)
    actor, key = purchaser(), uuid4()
    waiting = Queue()

    def contender():
        with user_transaction(pool, actor) as conn:
            conn.execute("set local lock_timeout = '15s'")
            waiting.put(conn.info.backend_pid)
            return submit(conn, actor, key if race == "same-key" else uuid4())

    with ThreadPoolExecutor(max_workers=1) as executor:
        with user_transaction(pool, actor) as first:
            clinic, creator, replay = submit(first, actor, key)
            assert creator == actor and not replay
            future = executor.submit(contender)
            second_pid = waiting.get(timeout=10)
            assert second_pid != first.info.backend_pid
            # Hold the uncommitted winner until the other transaction really waits.
            deadline = monotonic() + 8
            while not future.done() and monotonic() < deadline:
                if local_admin.execute("select %s = any(pg_blocking_pids(%s))",
                                       (first.info.backend_pid, second_pid)).fetchone()[0]:
                    break
                sleep(0.02)
            else:
                pytest.fail("Second creation did not wait for the first transaction")
            if race == "deactivated":
                with local_admin.transaction():
                    local_admin.execute("set local lock_timeout = '3s'")
                    local_admin.execute("""
                        update local_purchases.subscriptions set active=false where purchaser_id=%s
                    """, (actor,))
        if race == "same-key":
            assert future.result() == (clinic, actor, True)
        else:
            error = "subscription_required" if race == "deactivated" else "clinic_limit_reached"
            with pytest.raises(psycopg.errors.InsufficientPrivilege, match=error):
                future.result()

    with user_transaction(pool, actor) as conn:
        assert submit(conn, actor, key) == (clinic, actor, True)
    assert counts(local_admin, actor) == (1,) * 6


def test_rollback_then_retry(local_app, local_admin, purchaser):
    actor, key = purchaser(), uuid4()
    with pytest.raises(RuntimeError, match="abort after allocation"):
        with user_transaction(local_app.state.pool, actor) as conn:
            assert submit(conn, actor, key)[2] is False
            raise RuntimeError("abort after allocation")
    assert counts(local_admin, actor) == (0,) * 6
    with user_transaction(local_app.state.pool, actor) as conn:
        assert submit(conn, actor, key)[2] is False
    assert counts(local_admin, actor) == (1,) * 6


def test_actor_isolation_conflict_and_revocation(local_app, local_admin, purchaser):
    pool = local_app.state.pool
    first, second, key = purchaser(), purchaser(), uuid4()
    with user_transaction(pool, first) as conn:
        pid = conn.info.backend_pid
        clinic, _, _ = submit(conn, first, key)
    with user_transaction(pool, second) as conn:
        assert conn.info.backend_pid == pid
        other, actor, replay = submit(conn, second, key)
        assert other != clinic and actor == second and not replay
    with pytest.raises(psycopg.errors.RaiseException, match="idempotency_conflict"):
        with user_transaction(pool, first) as conn:
            submit(conn, first, key, "Changed")
    assert local_admin.execute("select name from app.clinics where id=%s", (clinic,)).fetchone() == ("Test",)
    local_admin.execute("update app.clinic_memberships set status='revoked' where user_id=%s", (first,))
    for name in ("Test", "Changed"):
        with pytest.raises(psycopg.errors.InsufficientPrivilege, match="access_denied"):
            with user_transaction(pool, first) as conn:
                submit(conn, first, key, name)
    with user_transaction(pool, second) as conn:
        assert submit(conn, second, key) == (other, second, True)


@pytest.mark.parametrize("plan,limit", [
    ("Essencial", 1), ("Professional", 1), ("Escala", 3), ("Personalizado", 5),
    ("Personalizado", None), (None, None),
])
def test_capacity(local_app, local_admin, purchaser, plan, limit):
    actor = purchaser(plan, custom_limit=limit if plan == "Personalizado" else None)
    for _ in range(limit or 0):
        with user_transaction(local_app.state.pool, actor) as conn:
            assert submit(conn, actor, uuid4())[2] is False
    reason = "clinic_limit_reached" if limit else "subscription_required"
    with pytest.raises(psycopg.errors.InsufficientPrivilege, match=reason):
        with user_transaction(local_app.state.pool, actor) as conn:
            submit(conn, actor, uuid4())
    assert counts(local_admin, actor) == (limit or 0,) * 6
