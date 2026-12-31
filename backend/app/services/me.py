from typing import Literal
from uuid import UUID

from fastapi import HTTPException
from psycopg import OperationalError
from psycopg_pool import ConnectionPool
from pydantic import BaseModel, NonNegativeInt

from ..auth.identity import Identity
from ..core.config import Settings
from ..core.database import user_transaction
from ..eligibility.purchases import remaining_clinics


class Membership(BaseModel):
    clinic_id: UUID
    clinic_name: str
    role: Literal["gestor", "gerente"]
    permissions: list[str]


class ClinicCreation(BaseModel):
    allowed: bool
    remaining_clinics: NonNegativeInt


class WorkspaceEntry(BaseModel):
    user: Identity
    memberships: list[Membership]
    clinic_creation: ClinicCreation


def load_workspace(pool: ConnectionPool, settings: Settings, user: Identity) -> WorkspaceEntry:
    try:
        with user_transaction(pool, user.id, read_only=True) as conn:
            profile = conn.execute(
                "SELECT full_name FROM app.profiles WHERE user_id = %s", (user.id,)
            ).fetchone()
            rows = conn.execute("""
                SELECT c.id, c.name, m.role,
                       ARRAY(
                           SELECT p.permission FROM app.membership_permissions p
                           WHERE p.clinic_id = m.clinic_id AND p.user_id = m.user_id
                             AND p.enabled
                           ORDER BY p.permission COLLATE "C"
                       )
                FROM app.clinic_memberships m
                JOIN app.clinics c ON c.id = m.clinic_id
                WHERE m.user_id = %s AND m.status = 'active'
                ORDER BY c.name, c.id
            """, (user.id,)).fetchall()
            remaining = remaining_clinics(conn, settings)
    except OperationalError:
        raise HTTPException(503) from None

    return WorkspaceEntry(
        user=Identity(user.id, user.email, (profile and profile[0]) or user.full_name),
        memberships=[
            Membership(clinic_id=cid, clinic_name=name, role=role, permissions=permissions)
            for cid, name, role, permissions in rows
        ],
        clinic_creation=ClinicCreation(allowed=remaining > 0, remaining_clinics=remaining),
    )
