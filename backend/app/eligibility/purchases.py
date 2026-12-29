"""Keep purchase checks on the verified local stack until live eligibility exists."""

from fastapi import HTTPException
from psycopg import Connection, Error

from ..core.config import Settings


def local_purchases_enabled(settings: Settings) -> bool:
    return settings.environment in ("test", "development") and settings.local_purchases


def require_local_connection(conn: Connection) -> None:
    if (conn.info.hostaddr, conn.info.port, conn.info.dbname) != ("127.0.0.1", 55322, "postgres"):
        raise HTTPException(503)


def remaining_clinics(conn: Connection, settings: Settings) -> int:
    if not local_purchases_enabled(settings):
        return 0
    require_local_connection(conn)
    try:
        row = conn.execute("""
            -- RLS restricts both tables to the transaction's verified purchaser.
            select s.clinic_limit - (
                select count(*) from local_purchases.allocations a
                where a.subscription_id = s.id
            )
            from local_purchases.subscriptions s
        """).fetchone()
    except Error:
        raise HTTPException(503) from None
    return max(0, row[0]) if row and row[0] is not None else 0
