from psycopg import ProgrammingError
from psycopg.conninfo import conninfo_to_dict
from pydantic import AnyHttpUrl, Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

LOOPBACK = {"localhost", "127.0.0.1", "::1"}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="GRADELEVE_", hide_input_in_errors=True)

    database_url: SecretStr
    allowed_origins: list[AnyHttpUrl] = Field(min_length=1)
    pool_size: int = Field(default=4, ge=1, le=16)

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
