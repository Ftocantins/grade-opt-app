from uuid import UUID

from fastapi import HTTPException
from psycopg import Error, OperationalError
from psycopg.errors import UndefinedFunction, UndefinedTable
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool
from pydantic import BaseModel

from ..auth.identity import Identity
from ..core.config import Settings
from ..core.database import user_transaction
from ..eligibility.purchases import local_purchases_enabled, require_local_connection
from ..schemas.clinics import ClinicCreate


class CreatedClinic(BaseModel):
    clinic_id: UUID
    creator_user_id: UUID


def create_clinic(
    pool: ConnectionPool, settings: Settings, user: Identity,
    key: UUID, payload: ClinicCreate, request_id: UUID,
) -> tuple[CreatedClinic, bool]:
    if not local_purchases_enabled(settings):
        raise HTTPException(403, detail="subscription_required")
    try:
        with user_transaction(pool, user.id) as conn:
            # Only the function can check capacity after resolving a possible replay.
            require_local_connection(conn)
            rows = conn.execute(
                "SELECT clinic_id, creator_user_id, replay FROM app.create_clinic(%s, %s, %s)",
                (key, Jsonb(payload.model_dump(mode="json")), request_id),
            ).fetchall()
            if len(rows) != 1:
                raise HTTPException(500)
            clinic_id, creator, replay = rows[0]
            if creator != user.id or not isinstance(replay, bool):
                raise HTTPException(500)
            result = CreatedClinic(clinic_id=clinic_id, creator_user_id=creator)
    except (OperationalError, UndefinedFunction, UndefinedTable):
        raise HTTPException(503) from None
    except Error as exc:
        reason = exc.diag.message_primary
        if exc.sqlstate == "42501" and reason in (
            "access_denied", "subscription_required", "clinic_limit_reached",
        ):
            raise HTTPException(403, detail=reason) from None
        if exc.sqlstate == "P0001" and reason == "idempotency_conflict":
            raise HTTPException(409) from None
        raise HTTPException(500) from None

    # Both transaction exit and pool release must succeed before a success response.
    return result, replay
