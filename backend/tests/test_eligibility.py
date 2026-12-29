import os
import secrets
from uuid import UUID, uuid4

import httpx2
import pytest
from pydantic import ValidationError

from backend.app.core.config import Settings
from backend.app.core.database import user_transaction
from backend.app.eligibility.purchases import remaining_clinics
from backend.tests.local_purchases import clear_test_mail, local_stack, seed_purchase

ISSUER = "http://127.0.0.1:55321/auth/v1"
LOCAL = dict(database_url="postgresql://api:test@127.0.0.1:55322/postgres",
             auth_issuer=ISSUER, allowed_origins=["http://localhost:3000"])


def test_production_denies_fixtures():
    settings = Settings(**LOCAL, environment="production", local_purchases=False)
    assert remaining_clinics(None, settings) == 0
    with pytest.raises(ValidationError):
        Settings(**LOCAL, environment="production", local_purchases=True)
    with pytest.raises(RuntimeError):
        local_stack("production")


@pytest.mark.parametrize("override", [
    {"auth_issuer": "https://auth.example.org/auth/v1"},
    {"database_url": "postgresql://api:test@127.0.0.1:5432/postgres"},
])
def test_reject_nonlocal_fixture_target(override):
    with pytest.raises(ValidationError):
        Settings(**(LOCAL | override), environment="development", local_purchases=True)


@pytest.mark.skipif(os.getenv("GRADELEVE_TEST_LOCAL_DB") != "1", reason="requires local Auth")
def test_direct_signup_and_binding(local_app):
    status, conn = local_stack("test")
    email = f"{uuid4().hex}@example.org"
    other = f"{uuid4().hex}@example.org"
    missing = f"{uuid4().hex}@example.org"
    changed_email = f"{uuid4().hex}@example.org"
    password = secrets.token_urlsafe(24)
    key = status["PUBLISHABLE_KEY"]
    admin = {"apikey": status["SERVICE_ROLE_KEY"], "Authorization": "Bearer " + status["SERVICE_ROLE_KEY"]}
    settings = Settings(**LOCAL, environment="test", local_purchases=True)
    with conn, httpx2.Client(trust_env=False, headers={"apikey": key}) as client:
        with conn.transaction():
            purchase = seed_purchase(conn, email, "Escala")
            inactive = seed_purchase(conn, other, "Essencial", active=False)
        try:
            closed_by_default = os.getenv("SUPABASE_AUTH_ENABLE_SIGNUP") != "true"
            assert client.get(ISSUER + "/settings").json()["disable_signup"] is closed_by_default
            if closed_by_default:
                closed = client.post(ISSUER + "/signup", json={"email": email, "password": password})
                assert closed.json()["error_code"] == "signup_disabled"
                assert not conn.execute("select 1 from auth.users where email=%s", (email,)).fetchone()
                return

            for address in (other, missing):
                response = client.post(ISSUER + "/signup", json={
                    "email": address, "password": password,
                    "data": {"email": email, "role": "gestor", "paid": True,
                             "invited": True, "subscription_id": str(purchase)},
                })
                assert response.status_code == 403
                assert conn.execute("select count(*) from auth.users where email=%s", (address,)).fetchone() == (0,)

            signup = client.post(ISSUER + "/signup", json={"email": email, "password": password})
            signup.raise_for_status()
            subject = UUID(signup.json()["id"])
            assert "access_token" not in signup.json()

            def binding():
                return conn.execute("""
                    select pending_id, purchaser_id from local_purchases.subscriptions where id=%s
                """, (purchase,)).fetchone()

            def capacity():
                with user_transaction(local_app.state.pool, subject) as scoped:
                    return remaining_clinics(scoped, settings)

            assert binding() == (subject, None)
            assert capacity() == 0
            link = client.post(ISSUER + "/admin/generate_link", headers=admin,
                               json={"type": "magiclink", "email": email})
            link.raise_for_status()
            verify = client.post(ISSUER + "/verify", json={
                "type": "email", "token_hash": link.json()["hashed_token"],
            })
            verify.raise_for_status()
            assert binding() == (None, subject)
            assert capacity() == 3
            with user_transaction(local_app.state.pool, uuid4()) as scoped:
                assert remaining_clinics(scoped, settings) == 0
            changed = client.put(f"{ISSUER}/admin/users/{subject}", headers=admin,
                                 json={"email": changed_email, "email_confirm": True})
            changed.raise_for_status()
            assert binding() == (None, subject)
            again = client.post(ISSUER + "/signup", json={"email": email, "password": password})
            assert again.status_code == 403
            assert binding() == (None, subject)
        finally:
            ids = conn.execute("""
                select id from auth.users where email in (%s, %s, %s, %s)
            """, (email, other, missing, changed_email)).fetchall()
            for (user_id,) in ids:
                client.delete(f"{ISSUER}/admin/users/{user_id}", headers=admin).raise_for_status()
            conn.execute("delete from local_purchases.subscriptions where id in (%s, %s)", (purchase, inactive))
            clear_test_mail(email, other, missing, changed_email)
