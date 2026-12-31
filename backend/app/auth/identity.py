from dataclasses import dataclass
from threading import Lock
from time import monotonic
from typing import Annotated
from uuid import UUID

import httpx2
import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import AwareDatetime, BaseModel, StrictBool, ValidationError

from ..core.config import Settings


@dataclass(frozen=True)
class Identity:
    id: UUID
    email: str
    full_name: str | None = None


class ProviderUser(BaseModel):
    id: UUID
    email: str
    email_confirmed_at: AwareDatetime | None = None
    is_anonymous: StrictBool
    user_metadata: object = None


class Verifier:
    """One bounded-lifetime public key set per application process."""

    def __init__(self, settings: Settings, client: httpx2.Client):
        self.issuer = str(settings.auth_issuer)
        self.algorithm = settings.auth_algorithm
        self.client = client
        self._lock = Lock()
        self._keys: dict[str, jwt.PyJWK] = {}
        self._expires = self._refresh_after = 0.0

    def _get(self, path: str, token: str | None = None) -> dict:
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        try:
            response = self.client.get(self.issuer + path, headers=headers)
            if token and response.status_code in (401, 403):
                raise HTTPException(401)
            if response.status_code == 429:
                raise HTTPException(429, headers={"Retry-After": response.headers.get("Retry-After", "60")})
            response.raise_for_status()
            data = response.json()
        except (httpx2.HTTPError, ValueError):
            raise HTTPException(503) from None
        if not isinstance(data, dict):
            raise HTTPException(503)
        return data

    def _load_keys(self) -> dict[str, jwt.PyJWK]:
        entries = self._get("/.well-known/jwks.json").get("keys")
        if not isinstance(entries, list):
            raise HTTPException(503)
        keys = {}
        for entry in entries:
            if not isinstance(entry, dict):
                raise HTTPException(503)
            if entry.get("use", "sig") != "sig" or entry.get("alg") != self.algorithm:
                continue
            kid = entry.get("kid")
            if not isinstance(kid, str) or not kid or kid in keys:
                raise HTTPException(503)
            try:
                keys[kid] = jwt.PyJWK.from_dict(entry)
            except (jwt.PyJWTError, ValueError, TypeError, KeyError):
                raise HTTPException(503) from None
        if not keys:
            raise HTTPException(503)
        return keys

    def _key(self, kid: str) -> jwt.PyJWK:
        with self._lock:
            now = monotonic()
            expired = now >= self._expires
            if expired or (kid not in self._keys and now >= self._refresh_after):
                self._keys = self._load_keys()
                self._expires = now + 300
                # Allow rotation immediately after initial load, bound repeated misses.
                if not expired:
                    self._refresh_after = now + 5
            if kid not in self._keys:
                raise HTTPException(401)
            return self._keys[kid]

    def verify(self, token: str) -> Identity:
        try:
            header = jwt.get_unverified_header(token)
            kid = header.get("kid")
            if not isinstance(kid, str) or not kid or header.get("alg") != self.algorithm:
                raise HTTPException(401)
            claims = jwt.decode(
                token, self._key(kid), algorithms=[self.algorithm],
                issuer=self.issuer, audience="authenticated",
                options={"require": ["exp", "sub", "iss", "aud", "role"]},
            )
            subject = UUID(claims["sub"])
        except (jwt.PyJWTError, ValueError, TypeError, OverflowError):
            raise HTTPException(401) from None
        if (claims["role"] != "authenticated" or claims.get("is_anonymous", False) is not False
                or type(claims["exp"]) is not int):
            raise HTTPException(401)

        # User metadata is editable. Confirm against Auth on each protected request.
        try:
            user = ProviderUser.model_validate(self._get("/user", token))
        except ValidationError:
            raise HTTPException(503) from None
        if (user.id != subject or user.is_anonymous or not user.email_confirmed_at
                or not user.email or user.email != claims.get("email")):
            raise HTTPException(401)
        # Editable metadata supplies display text only, never account authority.
        metadata = user.user_metadata
        name = metadata.get("full_name") if isinstance(metadata, dict) else None
        display = name.strip() if isinstance(name, str) else ""
        return Identity(subject, user.email, display if 1 <= len(display) <= 120 else None)


def current_user(
    request: Request,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(HTTPBearer(auto_error=False))],
) -> Identity:
    if credentials is None or len(request.headers.getlist("authorization")) != 1:
        raise HTTPException(401)
    return request.app.state.verifier.verify(credentials.credentials)


CurrentUser = Annotated[Identity, Depends(current_user)]
