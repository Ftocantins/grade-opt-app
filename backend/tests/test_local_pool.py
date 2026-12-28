"""Run with GRADELEVE_TEST_LOCAL_DB=1 after starting the isolated Supabase stack."""

import json
import os
import secrets
import subprocess
from uuid import uuid4

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import conninfo_to_dict

from backend.app.core.database import check_login, user_transaction
from backend.app.main import create_app

pytestmark = pytest.mark.skipif(
    os.getenv("GRADELEVE_TEST_LOCAL_DB") != "1", reason="requires local Supabase"
)


@pytest.fixture(scope="module")
def local_admin():
    status = subprocess.check_output(["supabase", "status", "-o", "json"])
    params = conninfo_to_dict(json.loads(status)["DB_URL"])
    if (params["host"], params["port"], params["dbname"]) != ("127.0.0.1", "55322", "postgres"):
        pytest.fail("Expected the isolated GradeLeve database")
    with psycopg.connect(
        host="127.0.0.1", hostaddr="127.0.0.1", port=55322, dbname="postgres",
        user="postgres", password=params["password"], autocommit=True,
    ) as admin:
        yield admin


def test_owner_is_not_an_api_login(local_admin):
    with pytest.raises(RuntimeError, match="restricted GradeLeve"):
        check_login(local_admin)


@pytest.fixture
def local_app(local_admin, monkeypatch):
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
        with TestClient(app):
            yield app
        assert app.state.pool.closed
    finally:
        local_admin.execute(sql.SQL("DROP ROLE {}").format(role))


def test_one_connection_clears_role_and_subject(local_app):
    pool = local_app.state.pool
    first, second = uuid4(), uuid4()
    with user_transaction(pool, first) as conn:
        pid = conn.info.backend_pid
        assert conn.execute("select current_user, app.current_user_id()").fetchone() == (
            "gradeleve_api", first
        )

    def assert_clean():
        with pool.connection() as conn:
            assert conn.info.backend_pid == pid
            assert conn.execute("""
                select current_user = session_user,
                       nullif(current_setting('app.user_id', true), '') is null
            """).fetchone() == (True, True)

    assert_clean()
    with pytest.raises(psycopg.errors.InsufficientPrivilege):
        with user_transaction(pool, second) as conn:
            assert conn.info.backend_pid == pid
            assert conn.execute("select app.current_user_id()").fetchone() == (second,)
            conn.execute("delete from app.profiles where false")
    assert_clean()
