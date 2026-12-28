import pytest


@pytest.fixture(autouse=True)
def auth_environment(monkeypatch):
    monkeypatch.setenv("GRADELEVE_AUTH_ISSUER", "https://auth.example.org/auth/v1")
    monkeypatch.setenv("GRADELEVE_AUTH_ALGORITHM", "ES256")
    monkeypatch.setenv("GRADELEVE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
