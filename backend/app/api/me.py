from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request

from ..auth.identity import CurrentUser, Identity
from ..services.me import WorkspaceEntry, load_workspace

router = APIRouter()


async def entry_user(request: Request, user: CurrentUser) -> Identity:
    if request.scope["query_string"]:
        raise HTTPException(400)
    async for chunk in request.stream():
        if chunk:
            raise HTTPException(400)
    return user


@router.get("/me")
def get_me(request: Request, user: Annotated[Identity, Depends(entry_user)]) -> WorkspaceEntry:
    state = request.app.state
    return load_workspace(state.pool, state.settings, user)
