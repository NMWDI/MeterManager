import os
from datetime import datetime, timedelta
from types import SimpleNamespace as Record
from unittest.mock import Mock

os.environ.setdefault("APPDB_ENV", ".env_test")
os.environ.setdefault("JWT_SECRET_KEY", "ose-tests-only")

import pytest
from fastapi import HTTPException

from api.routes.OSE import ose_router
from api.services.ose import get_maintenance_by_request_ids, get_shared_history

start = datetime(2026, 1, 1)
end = start + timedelta(hours=1)


def reading(identifier, meter_id, timestamp):
    return Record(
        id=identifier,
        meter_id=meter_id,
        timestamp=timestamp,
        ose_share=False,
        meter=Record(serial_number=str(meter_id)),
        value=identifier,
        observed_property=Record(name="Flow"),
        unit=Record(name_short="gpm"),
    )


def history_db():
    activity = Record(
        id=1,
        meter_id=1,
        timestamp_start=start,
        timestamp_end=end,
        ose_share=False,
        meter=Record(serial_number="1", meter_owner=None, well=None),
        work_order=Record(ose_request_id=42),
        activity_type=Record(name="Repair"),
        description=None,
        well=None,
        location=None,
        notes=[],
        photos=[],
        parts_used_links=[],
        services_performed=[],
    )
    rows = [reading(1, 1, start), reading(2, 1, end), reading(3, 2, start)]
    db = Mock()

    def scalars(query):
        assert "ose_share" not in str(query.whereclause)
        result = Mock()
        result.unique.return_value.all.return_value = (
            [activity] if db.scalars.call_count == 1 else rows
        )
        return result

    db.scalars.side_effect = scalars
    return db


def test_all_history_includes_reading_only_meters():
    (day,) = get_shared_history(history_db(), start, end)
    first, second = day.meters
    assert [r.measurement for r in first.activities[0].observations] == [1, 2]
    assert not first.standalone_observations
    assert not second.activities
    assert [r.measurement for r in second.standalone_observations] == [3]


def test_request_history_excludes_unrelated_readings():
    db = history_db()
    (day,) = get_maintenance_by_request_ids(db, [42])
    assert "ose_request_id" in str(db.scalars.call_args_list[0].args[0].whereclause)
    (meter,) = day.meters
    assert not meter.standalone_observations
    assert len(meter.activities[0].observations) == 2


def test_history_requires_ose_scope():
    check_scope = ose_router.dependencies[0].dependency
    user = Record(user_role=Record(security_scopes=[]))
    with pytest.raises(HTTPException):
        check_scope(user)
    user.user_role.security_scopes.append(Record(scope_string="ose"))
    assert check_scope(user) is user
