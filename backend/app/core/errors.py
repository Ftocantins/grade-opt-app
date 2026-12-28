from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

CODES = {
    400: "bad_request",
    401: "unauthenticated",
    403: "access_denied",
    404: "not_found",
    405: "method_not_allowed",
    409: "idempotency_conflict",
    422: "validation_error",
    429: "rate_limited",
    500: "internal_error",
    503: "unavailable",
}


def error_response(request: Request, status: int, *, retry_after=None, fields=None):
    headers = {"Cache-Control": "private, no-store"}
    if status == 401:
        headers["WWW-Authenticate"] = "Bearer"
    if status == 429:
        seconds = str(retry_after)
        valid = seconds.isascii() and seconds.isdecimal() and 0 < len(seconds) <= 9
        headers["Retry-After"] = seconds if valid and int(seconds) > 0 else "60"
    return JSONResponse(
        {"error": {
            "code": CODES.get(status, "internal_error" if status >= 500 else "bad_request"),
            "fields": fields or [],
            "request_id": str(request.state.request_id),
        }},
        status_code=status,
        headers=headers,
    )


def install_errors(app: FastAPI) -> None:
    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException):
        return error_response(request, exc.status_code,
                              retry_after=(exc.headers or {}).get("Retry-After"))

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request: Request, exc: RequestValidationError):
        fields = []
        for error in exc.errors():
            # Never echo input values, provider messages or arbitrary submitted keys.
            location = error["loc"]
            path = "body"
            if tuple(location[:2]) == ("header", "idempotency-key"):
                path = "header.idempotency_key"
            code = {"missing": "required", "extra_forbidden": "unexpected_field",
                    "json_invalid": "invalid_format"}.get(error["type"], "invalid_type")
            fields.append({"path": path, "code": code})
        return error_response(request, 422, fields=fields)

    @app.middleware("http")
    async def request_boundary(request: Request, call_next):
        request.state.request_id = uuid4()
        response = await call_next(request)
        if response.status_code == 400 and request.method == "OPTIONS":
            return error_response(request, 400)
        response.headers["Cache-Control"] = "private, no-store"
        return response
