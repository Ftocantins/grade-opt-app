"""Read purchase capacity inside the verified user's existing transaction."""

from fastapi import HTTPException
from psycopg import Connection, Error

from ..core.config import Settings


def remaining_clinics(conn: Connection, settings: Settings) -> int:
    # No live entitlement source exists before PRD-14.
    if settings.environment == "production" or not settings.local_purchases:
        return 0
    if (conn.info.hostaddr, conn.info.port, conn.info.dbname) != ("127.0.0.1", 55322, "postgres"):
        raise HTTPException(503)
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
