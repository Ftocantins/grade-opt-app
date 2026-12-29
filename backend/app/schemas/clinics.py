"""PRD-02 input. The JSON-mode model dump is the normalized receipt payload."""

import re
from typing import Annotated
from zoneinfo import available_timezones

from email_validator import EmailNotValidError, validate_email
from pydantic import (
    UUID4, BaseModel, BeforeValidator, ConfigDict, Field, ValidationError, ValidationInfo, field_validator,
)
from pydantic_core import InitErrorDetails, PydanticCustomError


def _canonical_uuid(value: str) -> str:
    if not isinstance(value, str) or not re.fullmatch(
        r"[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}", value
    ):
        raise PydanticCustomError("invalid_format", "Expected a hyphenated UUID")
    return value


IdempotencyKey = Annotated[UUID4, BeforeValidator(_canonical_uuid)]
# Use installed IANA names, never machine-local paths or numeric offset zones.
_ZONES = {zone for zone in available_timezones()
          if "/" in zone and not zone.startswith("Etc/")} | {"UTC", "Etc/UTC"}


class OperatingInterval(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", hide_input_in_errors=True)

    weekday: int = Field(ge=1, le=7)
    start: str
    end: str

    @field_validator("start", "end")
    @classmethod
    def whole_hour(cls, value: str, info: ValidationInfo) -> str:
        if not re.fullmatch(r"[0-9]{2}:00", value):
            raise PydanticCustomError("invalid_format", "Expected HH:00")
        if not "07:00" <= value <= "20:00":
            raise PydanticCustomError("out_of_range", "Outside operating hours")
        if info.field_name == "end" and "start" in info.data and value <= info.data["start"]:
            raise PydanticCustomError("invalid_order", "End must follow start")
        return value


class ClinicCreate(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid", hide_input_in_errors=True)

    name: str = Field(min_length=1, max_length=120)
    address: str | None = Field(max_length=300)
    contact_email: str = Field(max_length=254)
    institutional_email: str | None = Field(max_length=254)
    professional_count_estimate: int | None = Field(ge=0, le=200)
    timezone: str
    operating_hours: list[OperatingInterval] = Field(min_length=1, max_length=91)

    @field_validator("name", "address", "contact_email", "institutional_email", mode="before")
    @classmethod
    def trim(cls, value: object, info: ValidationInfo) -> object:
        if not isinstance(value, str):
            return value
        if "\x00" in value:
            raise PydanticCustomError("invalid_format", "Invalid text")
        value = value.strip()
        return None if info.field_name == "address" and not value else value

    @field_validator("contact_email", "institutional_email")
    @classmethod
    def email(cls, value: str | None) -> str | None:
        if value is None:
            return None
        try:
            validate_email(value, check_deliverability=False)
        except EmailNotValidError:
            raise PydanticCustomError("invalid_format", "Invalid email") from None
        local, domain = value.rsplit("@", 1)
        return local + "@" + domain.lower()

    @field_validator("timezone")
    @classmethod
    def supported_zone(cls, value: str) -> str:
        if value not in _ZONES:
            raise PydanticCustomError("unsupported_value", "Unsupported time zone")
        return value

    @field_validator("operating_hours")
    @classmethod
    def normalize_hours(cls, intervals: list[OperatingInterval]) -> list[OperatingInterval]:
        # Check in submission order so the later conflicting input gets the error.
        seen = set()
        occupied = set()
        errors: list[InitErrorDetails] = []
        for index, item in enumerate(intervals):
            key = (item.weekday, item.start, item.end)
            slots = {(item.weekday, hour) for hour in range(int(item.start[:2]), int(item.end[:2]))}
            if occupied & slots:
                code = "duplicate" if key in seen else "overlap"
                errors.append(InitErrorDetails(
                    type=PydanticCustomError(code, "Conflicting operating hours"),
                    loc=(index, "start"), input=item.start,
                ))
            seen.add(key)
            occupied.update(slots)
        if errors:
            raise ValidationError.from_exception_data("Operating hours", errors, hide_input=True)

        merged: list[OperatingInterval] = []
        for item in sorted(intervals, key=lambda row: (row.weekday, row.start)):
            if merged and merged[-1].weekday == item.weekday and merged[-1].end == item.start:
                merged[-1] = merged[-1].model_copy(update={"end": item.end})
            else:
                merged.append(item)
        return merged
