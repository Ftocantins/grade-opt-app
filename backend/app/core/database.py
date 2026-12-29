from collections.abc import Iterator
from contextlib import contextmanager
from uuid import UUID

from psycopg import Connection
from psycopg_pool import ConnectionPool

from .config import Settings


def check_login(conn: Connection) -> None:
    # Validate every physical connection, including replacements after startup.
    with conn.transaction():
        safe = conn.execute("""
            select not (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb
                        or rolreplication or rolinherit)
                and pg_has_role(oid, 'gradeleve_api', 'SET')
                and not has_schema_privilege(oid, 'app', 'CREATE')
                and not exists (
                    select from pg_class
                    where relnamespace = 'app'::regnamespace and relowner = r.oid
                )
                and not exists (
                    select from pg_auth_members
                    where member = r.oid and (roleid <> 'gradeleve_api'::regrole
                                              or admin_option or inherit_option)
                )
            from pg_roles r where rolname = session_user
        """).fetchone()
        if safe != (True,):
            raise RuntimeError("Expected a restricted GradeLeve API login")
        conn.execute("SET LOCAL ROLE gradeleve_api")


@contextmanager
def open_pool(settings: Settings) -> Iterator[ConnectionPool]:
    pool = ConnectionPool(
        settings.database_url.get_secret_value(),
        min_size=1,
        max_size=settings.pool_size,
        timeout=5,
        max_waiting=32,
        kwargs={"connect_timeout": 5},
        configure=check_login,
        open=False,
    )
    try:
        pool.open(wait=True, timeout=10)
        yield pool
    finally:
        pool.close()


@contextmanager
def user_transaction(
    pool: ConnectionPool, subject: UUID, *, read_only: bool = False
) -> Iterator[Connection]:
    """Only pass the verified identity's subject, never a request parameter."""
    with pool.connection() as conn, conn.transaction():
        if read_only:
            conn.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
        else:
            # Creation must see the winner's commit after each advisory lock wait.
            conn.execute("SET TRANSACTION ISOLATION LEVEL READ COMMITTED")
        conn.execute("SET LOCAL ROLE gradeleve_api")
        conn.execute("SELECT set_config('app.user_id', %s, true)", (str(subject),))
        yield conn
