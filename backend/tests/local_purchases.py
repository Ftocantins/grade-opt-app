"""Local-only setup. Run as a module from the project root for development."""

import json
import os
import subprocess
import tomllib
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

import psycopg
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
