from contextlib import asynccontextmanager

import httpx2
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from .api.clinics import router as clinics_router
from .api.me import router as me_router
from .auth.identity import Verifier
from .core.config import Settings
from .core.database import open_pool
from .core.errors import error_response, install_errors


def create_app() -> FastAPI:
    settings = Settings()
    origins = [str(origin).rstrip("/") for origin in settings.allowed_origins]

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        with open_pool(settings) as pool, httpx2.Client(
            headers={"apikey": settings.supabase_publishable_key.get_secret_value()},
            timeout=5, follow_redirects=False, trust_env=False,
        ) as client:
            app.state.pool = pool
            app.state.settings = settings
            app.state.verifier = Verifier(settings, client)
            yield

    app = FastAPI(title="GradeLeve", lifespan=lifespan)
    app.include_router(me_router)
    app.include_router(clinics_router)

    @app.middleware("http")
    async def restrict_origin(request: Request, call_next) -> Response:
        # CORS alone does not prevent simple cross-origin requests reaching a handler.
        sources = request.headers.getlist("origin")
        if sources and (len(sources) != 1 or sources[0] not in origins):
            return error_response(request, 403)
        # Keep unexpected errors inside CORS so allowed clients can read the safe envelope.
        try:
            return await call_next(request)
        except Exception:
            return error_response(request, 500)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
        expose_headers=["Retry-After"],
    )
    install_errors(app)
    return app
