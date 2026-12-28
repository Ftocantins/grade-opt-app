from contextlib import nullcontext
from time import time
from uuid import UUID, uuid4

import httpx2
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend.app import main
from backend.app.auth import identity

ISSUER = "https://auth.example.org/auth/v1"
SUB = str(uuid4())
EMAIL = "synthetic@example.org"


class Provider:
    def __init__(self):
        self.keys = {"first": ec.generate_private_key(ec.SECP256R1())}
        self.user = dict(id=SUB, email=EMAIL, email_confirmed_at="2026-01-01T00:00:00Z",
                         is_anonymous=False)
        self.key_reads = self.user_reads = 0
        self.key_status = self.user_status = 200

    def token(self, kid="first", **changes):
        claims = dict(iss=ISSUER, aud="authenticated", role="authenticated", sub=SUB,
                      email=EMAIL, exp=int(time()) + 300, is_anonymous=False)
        return jwt.encode(claims | changes, self.keys[kid], algorithm="ES256", headers={"kid": kid})

    def reply(self, request):
        if str(request.url) == ISSUER + "/.well-known/jwks.json":
            self.key_reads += 1
            assert "authorization" not in request.headers
            keys = [jwt.algorithms.ECAlgorithm.to_jwk(key.public_key(), as_dict=True)
                    | {"kid": kid, "alg": "ES256"} for kid, key in self.keys.items()]
            return httpx2.Response(self.key_status, json={"keys": keys})
        assert str(request.url) == ISSUER + "/user"
        assert request.headers["authorization"].startswith("Bearer ")
        self.user_reads += 1
        return httpx2.Response(self.user_status, json=self.user, headers={"Retry-After": "17"})


@pytest.fixture
def api(monkeypatch):
    monkeypatch.setenv("GRADELEVE_DATABASE_URL", "postgresql://api:test@localhost:55322/postgres")
    monkeypatch.setenv("GRADELEVE_ALLOWED_ORIGINS", '["http://localhost:3000"]')
    monkeypatch.setattr(main, "open_pool", lambda settings: nullcontext())
    provider = Provider()
    app = main.create_app()

    @app.get("/protected")
    def protected(user: identity.CurrentUser):
        return user

    @app.get("/error/{status}")
    def error(status: int):
        if status == 500:
            raise RuntimeError("private SQL details")
        raise HTTPException(status, "private SQL details", headers={"Retry-After": "unsafe"})

    with TestClient(app) as client, httpx2.Client(transport=httpx2.MockTransport(provider.reply)) as web:
        app.state.verifier.client = web
        yield provider, client


def send(client, token):
    return client.get("/protected", headers={"Authorization": "Bearer " + token})


def check_error(response, status, code):
    assert response.status_code == status
    body = response.json()
    request_id = body["error"]["request_id"]
    assert UUID(request_id).version == 4
    assert body == {"error": {"code": code, "fields": [], "request_id": request_id}}
    assert response.headers["cache-control"] == "private, no-store"
    if status == 401:
        assert response.headers["www-authenticate"] == "Bearer"
    return request_id


@pytest.mark.parametrize("changes", [
    {"iss": "https://other.example.org/auth/v1"}, {"aud": "other"}, {"exp": 1},
    {"exp": None}, {"sub": "invalid"}, {"role": "anon"}, {"is_anonymous": True},
    {"nbf": int(time()) + 3600},
])
def test_invalid_claims(api, changes):
    provider, client = api
    check_error(send(client, provider.token(**changes)), 401, "unauthenticated")
    assert provider.user_reads == 0


def test_bearer_and_signature(api):
    provider, client = api
    token = provider.token()
    provider.keys["first"] = ec.generate_private_key(ec.SECP256R1())
    for headers in ({}, {"Authorization": "Basic example"},
                    [("Authorization", "Bearer " + token)] * 2):
        check_error(client.get("/protected", headers=headers), 401, "unauthenticated")
    for invalid in ("malformed", token, jwt.encode({}, b"x" * 32, headers={"kid": "first"})):
        check_error(send(client, invalid), 401, "unauthenticated")
    assert provider.user_reads == 0


def test_rotation_cache_and_expiry(api, monkeypatch):
    provider, client = api
    now = 1000
    monkeypatch.setattr(identity, "monotonic", lambda: now)
    original = provider.token()
    for _ in range(2):
        assert send(client, original).json() == {"id": SUB, "email": EMAIL, "full_name": None}
    assert (provider.key_reads, provider.user_reads) == (1, 2)
    provider.keys = {"second": ec.generate_private_key(ec.SECP256R1())}
    assert send(client, provider.token("second")).status_code == 200
    check_error(send(client, original), 401, "unauthenticated")
    assert provider.key_reads == 2
    now += 301
    provider.key_status = 503
    check_error(send(client, provider.token("second")), 503, "unavailable")


@pytest.mark.parametrize("change", [
    {"email_confirmed_at": None, "user_metadata": {"email_verified": True}},
    {"id": str(uuid4())}, {"email": "different@example.org"}, {"is_anonymous": True},
])
def test_reject_unconfirmed_or_mismatched_identity(api, change):
    provider, client = api
    provider.user.update(change)
    check_error(send(client, provider.token()), 401, "unauthenticated")


def test_provider_errors(api):
    provider, client = api
    provider.user_status = 401
    check_error(send(client, provider.token()), 401, "unauthenticated")
    provider.user_status = 503
    check_error(send(client, provider.token()), 503, "unavailable")
    provider.user_status = 429
    response = send(client, provider.token())
    check_error(response, 429, "rate_limited")
    assert response.headers["retry-after"] == "17"


def test_safe_errors(api):
    _, client = api
    request_id = check_error(client.get("/error/500"), 500, "internal_error")
    assert check_error(client.get("/error/403"), 403, "access_denied") != request_id
    assert client.get("/error/429").headers["retry-after"] == "60"
    response = client.get("/error/private-value")
    assert response.status_code == 422
    assert "private-value" not in response.text
    assert response.json()["error"]["code"] == "validation_error"
    check_error(client.get("/", headers={"Origin": "null"}), 403, "access_denied")


def test_internal_error_is_readable_only_by_allowed_origin(api):
    _, client = api
    origin = "http://localhost:3000"
    response = client.get("/error/500", headers={"Origin": origin, "X-Request-ID": "untrusted"})
    check_error(response, 500, "internal_error")
    assert response.headers["access-control-allow-origin"] == origin


def test_unavailable_or_malformed_provider(api):
    provider, client = api
    provider.key_status = 500
    check_error(send(client, provider.token()), 503, "unavailable")
    provider.key_status = 200
    provider.user = {}
    check_error(send(client, provider.token()), 503, "unavailable")


def test_me_requires_verified_bearer_and_no_input(api):
    provider, client = api
    check_error(client.get("/me"), 401, "unauthenticated")
    headers = {"Authorization": "Bearer " + provider.token()}
    check_error(client.get("/me?user_id=other", headers=headers), 400, "bad_request")
    check_error(client.request("GET", "/me", headers=headers, json={"role": "gestor"}),
                400, "bad_request")
    provider.user["email_confirmed_at"] = None
    check_error(client.get("/me", headers=headers), 401, "unauthenticated")
