import os
from uuid import uuid4

import psycopg
import pytest

from backend.app.core.database import check_login, user_transaction

pytestmark = pytest.mark.skipif(
    os.getenv("GRADELEVE_TEST_LOCAL_DB") != "1", reason="requires local Supabase"
)


def test_owner_is_not_an_api_login(local_admin):
    with pytest.raises(RuntimeError, match="restricted GradeLeve"):
        check_login(local_admin)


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
