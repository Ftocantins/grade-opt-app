"""End-to-end Auth check against the disposable local stack only."""

import json
import os
import secrets
import subprocess
from uuid import UUID, uuid4

import httpx2
import pytest

from backend.app.auth.identity import Identity, Verifier
from backend.app.core.config import Settings


@pytest.mark.skipif(os.getenv("GRADELEVE_TEST_LOCAL_DB") != "1", reason="requires local Auth")
def test_local_supabase_access_token(monkeypatch):
    status = json.loads(subprocess.check_output(["supabase", "status", "-o", "json"]))
    if status["API_URL"] != "http://127.0.0.1:55321":
        pytest.fail("Expected isolated local Supabase")
    issuer = status["API_URL"] + "/auth/v1"
    key = status["PUBLISHABLE_KEY"]
    monkeypatch.setenv("GRADELEVE_AUTH_ISSUER", issuer)
    monkeypatch.setenv("GRADELEVE_SUPABASE_PUBLISHABLE_KEY", key)
    settings = Settings(database_url="postgresql://api:test@localhost:55322/postgres",
                        allowed_origins=["http://localhost:3000"])
    credentials = {"email": f"{uuid4().hex}@example.org", "password": secrets.token_urlsafe(24)}
    admin = {"apikey": status["SERVICE_ROLE_KEY"], "Authorization": "Bearer " + status["SERVICE_ROLE_KEY"]}
    with httpx2.Client(trust_env=False, headers={"apikey": key}) as client:
        created = client.post(issuer + "/admin/users", headers=admin,
                              json=credentials | {"email_confirm": True})
        created.raise_for_status()
        subject = UUID(created.json()["id"])
        try:
            # The local baseline disables password login alongside signup.
            # Generate a one-time link for the existing synthetic account without sending mail.
            link = client.post(issuer + "/admin/generate_link", headers=admin,
                               json={"type": "magiclink", "email": credentials["email"]})
            link.raise_for_status()
            login = client.post(issuer + "/verify", json={
                "type": "email", "token_hash": link.json()["hashed_token"],
            })
            login.raise_for_status()
            identity = Verifier(settings, client).verify(login.json()["access_token"])
            assert identity == Identity(subject, credentials["email"])
        finally:
            client.delete(f"{issuer}/admin/users/{subject}", headers=admin).raise_for_status()
