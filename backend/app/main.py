from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from .core.config import Settings
from .core.database import open_pool


def create_app() -> FastAPI:
    settings = Settings()
    origins = [str(origin).rstrip("/") for origin in settings.allowed_origins]

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        with open_pool(settings) as pool:
            app.state.pool = pool
            yield

    app = FastAPI(title="GradeLeve", lifespan=lifespan)

    @app.middleware("http")
    async def restrict_origin(request: Request, call_next) -> Response:
        # CORS alone does not prevent simple cross-origin requests reaching a handler.
        sources = request.headers.getlist("origin")
        if sources and (len(sources) != 1 or sources[0] not in origins):
            return Response(status_code=403, headers={"Cache-Control": "private, no-store"})
        response = await call_next(request)
        response.headers["Cache-Control"] = "private, no-store"
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
        expose_headers=["Retry-After"],
    )
    return app
