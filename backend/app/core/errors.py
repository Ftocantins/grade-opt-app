from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from ..schemas.clinics import ClinicCreate, OperatingInterval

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


def error_response(request: Request, status: int, *, retry_after=None, fields=None, detail=None):
    code = CODES.get(status, "internal_error" if status >= 500 else "bad_request")
    if status == 403 and detail in ("subscription_required", "clinic_limit_reached"):
        code = detail
    headers = {"Cache-Control": "private, no-store"}
    if status == 401:
        headers["WWW-Authenticate"] = "Bearer"
    if status == 429:
        seconds = str(retry_after)
        valid = seconds.isascii() and seconds.isdecimal() and 0 < len(seconds) <= 9
        headers["Retry-After"] = seconds if valid and int(seconds) > 0 else "60"
    return JSONResponse(
        {"error": {
            "code": code,
            "fields": fields or [],
            "request_id": str(request.state.request_id),
        }},
        status_code=status,
        headers=headers,
    )


_FIELD_CODES = {
    "missing": "required", "string_too_short": "required",
    "extra_forbidden": "unexpected_field", "json_invalid": "invalid_format",
    "uuid_parsing": "invalid_format", "uuid_version": "invalid_format",
    "string_too_long": "too_long", "too_long": "too_long", "too_short": "out_of_range",
    "greater_than_equal": "out_of_range", "less_than_equal": "out_of_range",
    **{code: code for code in (
        "invalid_format", "out_of_range", "invalid_order", "duplicate", "overlap", "unsupported_value",
    )},
}


def _field_path(location) -> str:
    # Unknown keys may contain sensitive data. Return only their known parent.
    if len(location) == 2 and location[0] == "header" and str(location[1]).lower() == "idempotency-key":
        return "header.idempotency_key"
    if len(location) < 2 or location[0] != "body" or location[1] not in ClinicCreate.model_fields:
        return "body"
    field = location[1]
    if field == "operating_hours" and len(location) >= 3 and isinstance(location[2], int):
        field += f".{location[2]}"
        if len(location) == 4 and location[3] in OperatingInterval.model_fields:
            field += "." + location[3]
    return field


def install_errors(app: FastAPI) -> None:
    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException):
        return error_response(request, exc.status_code, detail=exc.detail,
                              retry_after=(exc.headers or {}).get("Retry-After"))

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request: Request, exc: RequestValidationError):
        fields = [
            {"path": _field_path(error["loc"]), "code": _FIELD_CODES.get(error["type"], "invalid_type")}
            for error in exc.errors()
        ]
        return error_response(request, 422, fields=fields)

    @app.middleware("http")
    async def request_boundary(request: Request, call_next):
        request.state.request_id = uuid4()
        response = await call_next(request)
        if response.status_code == 400 and request.method == "OPTIONS":
            return error_response(request, 400)
        response.headers["Cache-Control"] = "private, no-store"
        return response
