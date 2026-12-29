"""Local-only setup. Run as a module from the project root for development."""

import json
import os
import secrets
import subprocess
import tomllib
from contextlib import contextmanager
from pathlib import Path
from uuid import NAMESPACE_URL, uuid4, uuid5

import httpx2
import psycopg
from psycopg import sql
from psycopg.conninfo import conninfo_to_dict


def local_stack(mode: str):
    if mode not in ("development", "test"):
        raise RuntimeError("Explicit development or test mode is required")
    config = tomllib.loads(Path("supabase/config.toml").read_text())
    if config["project_id"] != "gradeleve-local" or Path("supabase/.temp/project-ref").exists():
        raise RuntimeError("Expected unlinked GradeLeve project")
    status = json.loads(subprocess.check_output(["supabase", "status", "-o", "json"]))
    params = conninfo_to_dict(status["DB_URL"])
    if (params["host"], params["port"], params["dbname"], status["API_URL"]) != (
        "127.0.0.1", "55322", "postgres", "http://127.0.0.1:55321"
    ):
        raise RuntimeError("Expected isolated local Supabase")
    return status, psycopg.connect(
        host="127.0.0.1", hostaddr="127.0.0.1", port=55322, dbname="postgres",
        user="postgres", password=params["password"], autocommit=True,
    )


@contextmanager
def local_api_environment(status, local_admin):
    """Share one restricted, disposable login between API and browser test harnesses."""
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
        yield {
            "GRADELEVE_AUTH_ISSUER": status["API_URL"] + "/auth/v1",
            "GRADELEVE_AUTH_ALGORITHM": "ES256",
            "GRADELEVE_SUPABASE_PUBLISHABLE_KEY": status["PUBLISHABLE_KEY"],
            "GRADELEVE_ENVIRONMENT": "test",
            "GRADELEVE_LOCAL_PURCHASES": "true",
            "GRADELEVE_DATABASE_URL": f"postgresql://{login}:{password}@127.0.0.1:55322/postgres",
            "GRADELEVE_POOL_SIZE": "1",
            "GRADELEVE_ALLOWED_ORIGINS": '["http://127.0.0.1:3000"]',
        }
    finally:
        local_admin.execute(sql.SQL("DROP ROLE {}").format(role))


def clear_test_mail(*addresses):
    mailbox = "http://127.0.0.1:55324/api/v1/messages"
    with httpx2.Client(trust_env=False) as client:
        messages = client.get(mailbox).raise_for_status().json()["messages"]
        ids = [m["ID"] for m in messages if m["To"][0]["Address"] in addresses]
        if ids:
            client.request("DELETE", mailbox, json={"IDs": ids}).raise_for_status()


def seed_purchase(conn, email, plan, *, active=True, custom_limit=None):
    subscription = uuid5(NAMESPACE_URL, f"gradeleve-local/{email}")
    conn.execute("""
        insert into local_purchases.subscriptions (id, email, plan, active, custom_limit)
        values (%s, %s, %s, %s, %s) on conflict (id) do nothing
    """, (subscription, email, plan, active, custom_limit))
    return subscription


if __name__ == "__main__":
    _, admin = local_stack(os.getenv("GRADELEVE_ENVIRONMENT", ""))
    with admin, admin.transaction():
        for tier in ("Essencial", "Professional", "Escala", "Personalizado"):
            seed_purchase(admin, f"{tier.lower()}@example.org", tier,
                          custom_limit=5 if tier == "Personalizado" else None)
