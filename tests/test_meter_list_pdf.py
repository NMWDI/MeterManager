import os
from types import SimpleNamespace

os.environ.setdefault("APPDB_ENV", ".env_test")
os.environ.setdefault("JWT_SECRET_KEY", "inventory-tests-only")

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session

from api.routes.meters import download_meter_list_pdf
from api.services.meters import build_meter_list_pdf


@pytest.fixture
def db():
    with Session(create_engine("sqlite://")) as session:
        for sql in (
            "CREATE TABLE Locations(id, trss)",
            "CREATE TABLE Wells(id, ra_number)",
            "CREATE TABLE MeterTypeLU(id, size)",
            "CREATE TABLE MeterStatusLU(id, status_name)",
            "CREATE TABLE Meters(serial_number, location_id, status_id, "
            "meter_type_id, well_id, water_users)",
            "INSERT INTO Locations VALUES (1,'11.1.2.3'),(2,'10.2.3.4'),"
            "(3,'100.1.2.3'),(4,'bad'),(5,NULL)",
            "INSERT INTO Wells VALUES (1,'RA-123')",
            "INSERT INTO MeterTypeLU VALUES (1,6.0)",
            "INSERT INTO MeterStatusLU VALUES (1,'Installed'),(2,'Sold')",
            "INSERT INTO Meters VALUES ('upper',1,1,1,1,'A & B'),"
            "('lower',2,1,NULL,NULL,NULL),('outside',3,1,1,1,NULL),"
            "('sold',2,2,1,1,NULL),('invalid',4,1,1,1,NULL),('missing',5,1,1,1,NULL)",
        ):
            session.execute(text(sql))
        yield session


def test_report_rows(db, monkeypatch):
    monkeypatch.setattr("api.services.meters.HTML.write_pdf", lambda self: b"pdf")
    from api.services.meters import templates

    template = templates.get_template("meter_list.html")
    render = template.render
    captured = []

    def capture(**kwargs):
        captured.extend(row.serial_number for row in kwargs["rows"])
        return render(**kwargs)

    monkeypatch.setattr(template, "render", capture)
    build_meter_list_pdf(db, 10, 11)
    assert captured == ["lower", "upper"]
    captured.clear()
    build_meter_list_pdf(db, 10, 10)
    assert captured == ["lower"]


@pytest.mark.parametrize("role", ["Admin", "Technician", "Tech", "admin"])
def test_download(db, role):
    user = SimpleNamespace(user_role=SimpleNamespace(name=role))
    response = download_meter_list_pdf(10, 11, db, user)
    assert response.media_type == "application/pdf"
    assert "installed_meters_10_to_11.pdf" in response.headers["Content-Disposition"]


@pytest.mark.parametrize("role,start,end,status", [
    ("OSE", 10, 11, 403), ("Admin", 11, 10, 422), ("Technician", 12, 12, 404)
])
def test_errors(db, role, start, end, status):
    user = SimpleNamespace(user_role=SimpleNamespace(name=role))
    with pytest.raises(HTTPException) as exc:
        download_meter_list_pdf(start, end, db, user)
    assert exc.value.status_code == status
