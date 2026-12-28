import os
import secrets
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from psycopg import sql

from backend.app.main import create_app
from backend.tests.local_purchases import local_stack


@pytest.fixture(autouse=True)
def auth_environment(monkeypatch):
    monkeypatch.setenv("GRADELEVE_AUTH_ISSUER", "https://auth.example.org/auth/v1")
    monkeypatch.setenv("GRADELEVE_AUTH_ALGORITHM", "ES256")
    monkeypatch.setenv("GRADELEVE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")


@pytest.fixture(scope="module")
def local_resources():
    if os.getenv("GRADELEVE_TEST_LOCAL_DB") != "1":
        pytest.skip("requires local Supabase")
    status, admin = local_stack("test")
    with admin:
        yield status, admin


@pytest.fixture
def local_admin(local_resources):
    return local_resources[1]


@pytest.fixture
def local_client(local_resources, local_admin, monkeypatch):
    status, _ = local_resources
    monkeypatch.setenv("GRADELEVE_AUTH_ISSUER", status["API_URL"] + "/auth/v1")
    monkeypatch.setenv("GRADELEVE_SUPABASE_PUBLISHABLE_KEY", status["PUBLISHABLE_KEY"])
    monkeypatch.setenv("GRADELEVE_ENVIRONMENT", "test")
    monkeypatch.setenv("GRADELEVE_LOCAL_PURCHASES", "true")
    login = f"gradeleve_test_{uuid4().hex}"
    role = sql.Identifier(login)
    password = secrets.token_urlsafe(32)
    verifier = local_admin.pgconn.encrypt_password(password.encode(), login.encode()).decode()
    local_admin.execute(sql.SQL("CREATE ROLE {} LOGIN NOINHERIT PASSWORD {}").format(
        role, sql.Literal(verifier)
    ))
    try:
        local_admin.execute(sql.SQL(
            "GRANT gradeleve_api TO {} WITH SET TRUE, INHERIT FALSE"
        ).format(role))
        monkeypatch.setenv("GRADELEVE_DATABASE_URL",
                           f"postgresql://{login}:{password}@127.0.0.1:55322/postgres")
        monkeypatch.setenv("GRADELEVE_POOL_SIZE", "1")
        monkeypatch.setenv("GRADELEVE_ALLOWED_ORIGINS", '["http://127.0.0.1:3000"]')
        app = create_app()
        with TestClient(app) as client:
            yield client
        assert app.state.pool.closed
    finally:
        local_admin.execute(sql.SQL("DROP ROLE {}").format(role))


@pytest.fixture
def local_app(local_client):
    return local_client.app
