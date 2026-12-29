import os

import pytest
from fastapi.testclient import TestClient

from backend.app.main import create_app
from backend.tests.local_purchases import local_api_environment, local_stack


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
    with local_api_environment(status, local_admin) as environment:
        for key, value in environment.items():
            monkeypatch.setenv(key, value)
        app = create_app()
        with TestClient(app) as client:
            yield client
        assert app.state.pool.closed


@pytest.fixture
def local_app(local_client):
    return local_client.app
