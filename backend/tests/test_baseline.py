from contextlib import contextmanager

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.app import main
from backend.app.core.config import Settings

ORIGIN = "https://frontend.example.org"


@pytest.fixture(autouse=True)
def environment(monkeypatch):
    monkeypatch.setenv("GRADELEVE_DATABASE_URL", "postgresql://api:example@127.0.0.1:55322/postgres")
    monkeypatch.setenv("GRADELEVE_ALLOWED_ORIGINS", f'["{ORIGIN}"]')
    monkeypatch.setenv("GRADELEVE_POOL_SIZE", "2")


@pytest.mark.parametrize("key", ["DATABASE_URL", "ALLOWED_ORIGINS"])
def test_required_configuration(monkeypatch, key):
    monkeypatch.delenv(f"GRADELEVE_{key}")
    with pytest.raises(ValidationError):
        main.create_app()


@pytest.mark.parametrize("value", ["0", "17", "invalid"])
def test_bounded_pool(monkeypatch, value):
    monkeypatch.setenv("GRADELEVE_POOL_SIZE", value)
    with pytest.raises(ValidationError):
        main.create_app()


@pytest.mark.parametrize("url", [
    "https://api:secret@example.org",
    "postgresql://api:secret@db.example.org/postgres",
    "postgresql://api:secret@localhost/",
    "postgresql://api:secret@localhost/postgres?hostaddr=192.0.2.1",
    "postgresql://api:secret@localhost:bad/postgres?unknown=bad",
])
def test_invalid_database_settings_are_redacted(monkeypatch, url):
    monkeypatch.setenv("GRADELEVE_DATABASE_URL", url)
    with pytest.raises(ValidationError) as error:
        main.create_app()
    assert "secret" not in str(error.value)


@pytest.mark.parametrize("origins", [
    '[]', '["*"]', '["https://*.example.org"]', '["http://example.org"]',
    '["https://example.org/app"]', '["https://user@example.org"]',
])
def test_invalid_origins(monkeypatch, origins):
    monkeypatch.setenv("GRADELEVE_ALLOWED_ORIGINS", origins)
    with pytest.raises(ValidationError):
        main.create_app()


def test_startup_and_shutdown(monkeypatch):
    events = []

    @contextmanager
    def fake_pool(settings: Settings):
        events.append(settings.pool_size)
        yield "pool"
        events.append("closed")

    monkeypatch.setattr(main, "open_pool", fake_pool)
    app = main.create_app()
    with TestClient(app):
        assert app.state.pool == "pool"
        assert events == [2]
    assert events == [2, "closed"]


def test_startup_rejects_unavailable_pool(monkeypatch):
    def unavailable(settings):
        raise RuntimeError("pool unavailable")

    monkeypatch.setattr(main, "open_pool", unavailable)
    with pytest.raises(RuntimeError, match="pool unavailable"):
        with TestClient(main.create_app()):
            pytest.fail("Startup should have failed")


def test_origin_allowlist():
    # Without a lifespan context, these middleware checks never open a database.
    client = TestClient(main.create_app())
    headers = {
        "Origin": ORIGIN,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Authorization, Content-Type, Idempotency-Key",
    }
    response = client.options("/", headers=headers)
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == ORIGIN
    assert "access-control-allow-credentials" not in response.headers
    invalid_method = headers | {"Access-Control-Request-Method": "DELETE"}
    assert client.options("/", headers=invalid_method).status_code == 400
    assert client.get("/openapi.json").status_code == 200
    allowed = client.get("/openapi.json", headers={"Origin": ORIGIN})
    assert allowed.status_code == 200
    assert allowed.headers["access-control-allow-origin"] == ORIGIN
    assert allowed.headers["cache-control"] == "private, no-store"
    for origin in ("null", ORIGIN + ".invalid", "http://localhost:3000"):
        denied = client.options("/", headers=headers | {"Origin": origin})
        assert denied.status_code == 400
        assert "access-control-allow-origin" not in denied.headers
        assert client.get("/openapi.json", headers={"Origin": origin}).status_code == 403


@pytest.mark.parametrize(("key", "value"), [
    ("AUTH_ISSUER", "http://other.example.org/auth/v1"),
    ("AUTH_ISSUER", "https://example.org/auth/v1?target=elsewhere"),
    ("AUTH_ALGORITHM", "HS256"),
    ("SUPABASE_PUBLISHABLE_KEY", "sb_secret_example"),
])
def test_reject_invalid_auth_configuration(monkeypatch, key, value):
    monkeypatch.setenv(f"GRADELEVE_{key}", value)
    with pytest.raises(ValidationError):
        main.create_app()
