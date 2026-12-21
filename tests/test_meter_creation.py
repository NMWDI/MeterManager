import os
from types import SimpleNamespace

os.environ.setdefault("APPDB_ENV", ".env_test")
os.environ.setdefault("JWT_SECRET_KEY", "inventory-tests-only")

import pytest
from fastapi import HTTPException
from sqlalchemy import Column, MetaData, Table, create_engine, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from api.models.meter import (
    ActivityTypeLU,
    MeterActivities,
    MeterContacts,
    Meters,
    MeterStatusLU,
    MeterTypeLU,
)
from api.routes.meters import create_meter
from api.schemas.meter import SubmitNewMeter
from api.services.activities import _align_storage_exit
from api.services.meters import get_stored_meters_report


@pytest.fixture
def db():
    engine = create_engine("sqlite://")
    metadata = MetaData()
    # Minimal isolated tables, allowing the optional warehouse fields to be null.
    for model in (
        ActivityTypeLU,
        MeterActivities,
        MeterContacts,
        Meters,
        MeterStatusLU,
        MeterTypeLU,
    ):
        Table(
            model.__tablename__,
            metadata,
            *(
                Column(
                    c.name,
                    c.type,
                    primary_key=c.primary_key,
                    unique=c.name == "serial_number",
                )
                for c in model.__table__.columns
            ),
        )
    metadata.create_all(engine)
    with Session(engine) as session:
        session.execute(
            text('CREATE TABLE "Locations" (id INTEGER PRIMARY KEY, name TEXT)')
        )
        session.execute(text("INSERT INTO Locations VALUES (5, 'headquarters')"))
        session.add_all(
            [
                MeterStatusLU(id=7, status_name="Warehouse"),
                MeterTypeLU(id=4, model="Test", in_use=True),
                ActivityTypeLU(id=8, name="Store Meter"),
            ]
        )
        session.commit()
        yield session


def receive(db, well=None):
    submission = SubmitNewMeter(
        serial_number="SN123",
        meter_type=dict(id=4, model="Test", in_use=True),
        contact_name="Test User",
        price=150,
    )
    submission.well = well
    return create_meter(submission, current_admin=SimpleNamespace(id=12), db=db)


@pytest.mark.parametrize("exit_type", ["Install", "Sell"])
def test_inventory_lifecycle(db, exit_type):
    meter = receive(db)
    event = db.scalars(select(MeterActivities)).one()
    assert meter.status_id == 7 and meter.well_id is None
    assert meter.location_id == event.location_id == 5
    assert event.meter_id == meter.id and event.activity_type_id == 8
    assert event.submitting_user_id == 12 and event.ose_share
    assert event.description == "New meter added to warehouse."
    assert event.timestamp_start == event.timestamp_end
    day = event.timestamp_start.date()
    assert get_stored_meters_report(db, day, day)["summary"]["quantity"] == 1

    minute = event.timestamp_start.replace(second=0, microsecond=0)
    start, end = _align_storage_exit(event, exit_type, minute, minute)
    assert start == end == event.timestamp_start
    db.add(ActivityTypeLU(id=9, name=exit_type))
    db.add(
        MeterActivities(
            meter_id=meter.id,
            activity_type_id=9,
            timestamp_start=start,
            timestamp_end=end,
        )
    )
    db.commit()
    report = get_stored_meters_report(db, day, day)
    assert report["summary"]["quantity"] == 0
    assert report["timeline"][0]["out_of_storage_activity_type"] == exit_type


def test_duplicate_does_not_add_activity(db):
    receive(db)
    with pytest.raises(HTTPException) as error:
        receive(db)
    assert error.value.status_code == 409
    assert db.query(MeterActivities).count() == 1


def test_reject_well(db):
    with pytest.raises(HTTPException) as error:
        receive(db, SimpleNamespace(id=1))
    assert error.value.status_code == 422
    assert db.query(Meters).count() == db.query(MeterActivities).count() == 0


def test_failed_event_rolls_back_meter_and_contacts(db):
    db.execute(
        text("""CREATE TRIGGER reject_event BEFORE INSERT ON MeterActivities
                       BEGIN SELECT RAISE(ABORT, 'failed activity'); END""")
    )
    with pytest.raises(IntegrityError):
        receive(db)
    assert db.query(Meters).count() == db.query(MeterContacts).count() == 0
