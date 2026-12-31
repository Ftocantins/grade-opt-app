"""Test the wire schema and shared error handler without registering POST /clinics."""

from typing import Annotated
from uuid import UUID, uuid4

import pytest
from fastapi import FastAPI, Header
from fastapi.testclient import TestClient

from backend.app.core.errors import install_errors
from backend.app.schemas.clinics import ClinicCreate, IdempotencyKey

GOLDEN = {
    "name": "Clínica Horizonte", "address": None, "contact_email": "contato@example.org",
    "institutional_email": None, "professional_count_estimate": 12, "timezone": "America/Sao_Paulo",
    "operating_hours": [
        {"weekday": 1, "start": "08:00", "end": "12:00"},
        {"weekday": 1, "start": "13:00", "end": "18:00"},
        {"weekday": 2, "start": "07:00", "end": "14:00"},
    ],
}
HEADERS = {"Idempotency-Key": str(uuid4())}


@pytest.fixture(scope="module")
def client():
    app = FastAPI()
    install_errors(app)

    @app.post("/validate")
    def validate(payload: ClinicCreate, idempotency_key: Annotated[IdempotencyKey, Header()]):
        assert idempotency_key.version == 4
        return payload.model_dump(mode="json")

    with TestClient(app) as test_client:
        yield test_client


def fields(response):
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert UUID(error["request_id"]).version == 4
    assert response.headers["cache-control"] == "private, no-store"
    assert "private" not in response.text
    assert set(error) == {"code", "request_id", "fields"}
    return error["fields"]


def reject(client, changes, path, code):
    response = client.post("/validate", json=GOLDEN | changes, headers=HEADERS)
    assert fields(response) == [{"path": path, "code": code}]


def test_golden_and_equivalent_payloads(client):
    response = client.post("/validate", json=GOLDEN, headers=HEADERS)
    assert response.status_code == 200
    assert response.json() == GOLDEN
    split = [
        {"weekday": 2, "start": "12:00", "end": "13:00"},
        GOLDEN["operating_hours"][1],
        {"weekday": 2, "start": "13:00", "end": "14:00"},
        GOLDEN["operating_hours"][0],
        {"weekday": 2, "start": "07:00", "end": "12:00"},
    ]
    raw = GOLDEN | {"address": "  ", "name": "  Clínica Horizonte  ",
                    "contact_email": " contato@EXAMPLE.ORG ", "operating_hours": split}
    assert ClinicCreate.model_validate(raw).model_dump(mode="json") == GOLDEN
    assert split[-1]["end"] == "12:00"


@pytest.mark.parametrize("estimate", [None, 0, 200])
def test_nullable_and_trimmed_fields(estimate):
    raw = GOLDEN | {"name": " " + "Á" * 120, "address": "x" * 300 + " ",
                    "contact_email": " Ana@Example.ORG ", "institutional_email": "Ana@example.org",
                    "professional_count_estimate": estimate, "timezone": "America/Manaus"}
    clinic = ClinicCreate.model_validate(raw)
    assert clinic.name == "Á" * 120 and clinic.address == "x" * 300
    assert clinic.contact_email == clinic.institutional_email == "Ana@example.org"
    assert clinic.professional_count_estimate == estimate


def test_full_week():
    grid = [{"weekday": day, "start": f"{hour:02}:00", "end": f"{hour+1:02}:00"}
            for day in range(7, 0, -1) for hour in range(19, 6, -1)]
    clinic = ClinicCreate.model_validate(GOLDEN | {"operating_hours": grid})
    assert clinic.model_dump()["operating_hours"] == [
        {"weekday": day, "start": "07:00", "end": "20:00"} for day in range(1, 8)
    ]


@pytest.mark.parametrize("field", GOLDEN)
def test_all_keys_required(client, field):
    raw = GOLDEN.copy()
    del raw[field]
    assert fields(client.post("/validate", json=raw, headers=HEADERS)) == [
        {"path": field, "code": "required"}
    ]


@pytest.mark.parametrize("field,value,code", [
    ("name", " ", "required"), ("name", None, "invalid_type"), ("name", "a"*121, "too_long"),
    ("address", 123, "invalid_type"), ("address", "a"*301, "too_long"),
    ("address", "private\x00", "invalid_format"),
    ("contact_email", "private", "invalid_format"), ("contact_email", None, "invalid_type"),
    ("institutional_email", "private@bad..org", "invalid_format"),
    ("institutional_email", "a"*255, "too_long"),
    ("professional_count_estimate", True, "invalid_type"),
    ("professional_count_estimate", 4.0, "invalid_type"),
    ("professional_count_estimate", 4.5, "invalid_type"),
    ("professional_count_estimate", "9", "invalid_type"),
    ("professional_count_estimate", -1, "out_of_range"),
    ("professional_count_estimate", 201, "out_of_range"),
    ("timezone", "+03:00", "unsupported_value"), ("timezone", "Etc/GMT+3", "unsupported_value"),
    ("timezone", "America/Unknown", "unsupported_value"), ("timezone", None, "invalid_type"),
    ("operating_hours", [], "out_of_range"), ("operating_hours", {}, "invalid_type"),
    ("operating_hours", GOLDEN["operating_hours"] * 31, "too_long"),
])
def test_invalid_fields(client, field, value, code):
    reject(client, {field: value}, field, code)


@pytest.mark.parametrize("key", ["user_id", "role", "permissions", "clinic_id", "membership", "private"])
def test_unexpected_keys(client, key):
    reject(client, {key: "private"}, "body", "unexpected_field")
    item = GOLDEN["operating_hours"][0] | {key: "private"}
    reject(client, {"operating_hours": [item]}, "operating_hours.0", "unexpected_field")


@pytest.mark.parametrize("field,value,code", [
    ("weekday", False, "invalid_type"), ("weekday", "2", "invalid_type"),
    ("weekday", 0, "out_of_range"), ("weekday", 8, "out_of_range"),
    ("start", 8, "invalid_type"), ("start", "8:00", "invalid_format"),
    ("start", "06:00", "out_of_range"), ("end", "21:00", "out_of_range"),
    ("end", "12:30", "invalid_format"), ("end", "12:00:00", "invalid_format"),
    ("end", "08:00", "invalid_order"), ("end", "07:00", "invalid_order"),
])
def test_interval_field_paths(client, field, value, code):
    item = GOLDEN["operating_hours"][0] | {field: value}
    reject(client, {"operating_hours": [GOLDEN["operating_hours"][2], item]},
           f"operating_hours.1.{field}", code)


def test_conflicts_use_original_indexes(client):
    morning, afternoon, tuesday = GOLDEN["operating_hours"]
    raw = GOLDEN | {"operating_hours": [
        tuesday, afternoon, morning | {"end": "14:00"}, tuesday,
    ]}
    assert fields(client.post("/validate", json=raw, headers=HEADERS)) == [
        {"path": "operating_hours.2.start", "code": "overlap"},
        {"path": "operating_hours.3.start", "code": "duplicate"},
    ]


def test_malformed_json_and_idempotency_key(client):
    response = client.post("/validate", content=b'{"private":', headers=HEADERS | {"Content-Type": "application/json"})
    assert fields(response) == [{"path": "body", "code": "invalid_format"}]
    assert fields(client.post("/validate", json=GOLDEN)) == [
        {"path": "header.idempotency_key", "code": "required"}
    ]
    for key in ["private", str(uuid4()).replace("-", ""), "11111111-1111-1111-8111-111111111111"]:
        response = client.post("/validate", json=GOLDEN, headers={"Idempotency-Key": key})
        assert fields(response) == [{"path": "header.idempotency_key", "code": "invalid_format"}]


def test_missing_interval_fields_and_wrong_item_type(client):
    raw = GOLDEN | {"operating_hours": [{"weekday": 3}, "private"]}
    assert fields(client.post("/validate", json=raw, headers=HEADERS)) == [
        {"path": "operating_hours.0.start", "code": "required"},
        {"path": "operating_hours.0.end", "code": "required"},
        {"path": "operating_hours.1", "code": "invalid_type"},
    ]
