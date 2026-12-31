from typing import Literal

from psycopg import ProgrammingError
from psycopg.conninfo import conninfo_to_dict
from pydantic import AnyHttpUrl, Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

LOOPBACK = {"localhost", "127.0.0.1", "::1"}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="GRADELEVE_", hide_input_in_errors=True)

    database_url: SecretStr
    allowed_origins: list[AnyHttpUrl] = Field(min_length=1)
    pool_size: int = Field(default=4, ge=1, le=16)
    auth_issuer: AnyHttpUrl
    auth_algorithm: Literal["ES256", "RS256"] = "ES256"
    supabase_publishable_key: SecretStr
    environment: Literal["production", "development", "test"] = "production"
    local_purchases: bool = False

    @model_validator(mode="after")
    def restrict_local_purchases(self):
        if self.local_purchases:
            params = conninfo_to_dict(self.database_url.get_secret_value())
            if (self.environment not in ("development", "test")
                    or str(self.auth_issuer) != "http://127.0.0.1:55321/auth/v1"
                    or params["host"] != "127.0.0.1" or params.get("port") != "55322"
                    or params["dbname"] != "postgres"):
                raise ValueError("Synthetic purchases require the isolated local GradeLeve stack")
        return self

    @field_validator("auth_issuer")
    @classmethod
    def validate_issuer(cls, issuer: AnyHttpUrl) -> AnyHttpUrl:
        if (issuer.path != "/auth/v1" or issuer.username or issuer.password
                or issuer.query is not None or issuer.fragment is not None
                or "*" in str(issuer)
                or (issuer.scheme != "https" and issuer.host not in LOOPBACK | {"[::1]"})):
            raise ValueError("Expected the project's HTTPS Auth issuer or local Supabase")
        return issuer

    @field_validator("supabase_publishable_key")
    @classmethod
    def validate_key(cls, key: SecretStr) -> SecretStr:
        value = key.get_secret_value()
        if not value.startswith("sb_publishable_") or not value.isascii() or not value.isprintable():
            raise ValueError("Expected a Supabase publishable key")
        return key

    @field_validator("database_url")
    @classmethod
    def validate_database(cls, value: SecretStr) -> SecretStr:
        url = value.get_secret_value()
        if not url.startswith(("postgresql://", "postgres://")):
            raise ValueError("Expected a PostgreSQL URL")
        try:
            params = conninfo_to_dict(url)
        except ProgrammingError:
            raise ValueError("Invalid PostgreSQL URL") from None
        host = params.get("host", "")
        if not all(params.get(k) for k in ("host", "user", "password", "dbname")):
            raise ValueError("Database host, login, password and database are required")
        if set(params) - {"host", "port", "user", "password", "dbname", "sslmode", "sslrootcert"}:
            raise ValueError("Unsupported database connection options")
        if "," in host or "/" in host or params["password"] == "REPLACE_ME":
            raise ValueError("Configure one database host and a real login")
        if host not in LOOPBACK and params.get("sslmode") != "verify-full":
            raise ValueError("Remote databases require sslmode=verify-full")
        return value

    @field_validator("allowed_origins")
    @classmethod
    def validate_origins(cls, origins: list[AnyHttpUrl]) -> list[AnyHttpUrl]:
        for origin in origins:
            if (origin.username or origin.password or origin.path != "/"
                    or origin.query is not None or origin.fragment is not None
                    or "*" in str(origin)):
                raise ValueError("Specify exact origins without credentials, paths or wildcards")
            if origin.scheme != "https" and origin.host not in LOOPBACK | {"[::1]"}:
                raise ValueError("HTTP is permitted only on loopback")
        return origins
