from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError

from ..auth.identity import CurrentUser, Identity
from ..schemas.clinics import ClinicCreate, IdempotencyKey
from ..services.clinics import CreatedClinic, create_clinic

router = APIRouter()


async def creation_user(request: Request, user: CurrentUser) -> Identity:
    types = request.headers.getlist("content-type")
    if (request.scope["query_string"] or len(types) != 1
            or types[0].partition(";")[0].strip().lower() != "application/json"):
        raise HTTPException(400)
    if len(request.headers.getlist("idempotency-key")) > 1:
        raise RequestValidationError([{"loc": ("header", "idempotency-key"), "type": "duplicate"}])
    return user


@router.post("/clinics", status_code=201, responses={200: {"model": CreatedClinic}})
def post_clinic(
    request: Request, response: Response, user: Annotated[Identity, Depends(creation_user)],
    idempotency_key: Annotated[IdempotencyKey, Header()], payload: ClinicCreate,
) -> CreatedClinic:
    state = request.app.state
    result, replay = create_clinic(
        state.pool, state.settings, user, idempotency_key, payload, request.state.request_id,
    )
    if replay:
        response.status_code = 200
    return result
