from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from api.models.user import SignOutReasonTypeLU, UserSessions
from api.routes import user_sessions as routes
from api.schemas.user_sessions import RemoveKnownDeviceRequest


@pytest.fixture
def db(monkeypatch):
    engine = create_engine("sqlite://")
    SignOutReasonTypeLU.__table__.create(engine)
    UserSessions.__table__.create(engine)
    monkeypatch.setattr(
        routes, "get_session_identifier_from_token", lambda _: "current"
    )
    with Session(engine) as session:
        session.add(SignOutReasonTypeLU(name="forced_logout"))
        for identifier, fingerprint, owner in [
            ("current", "here", 1),
            ("same", "here", 1),
            ("remote", "away", 1),
            ("another", "away", 1),
            ("other", "away", 2),
            ("private", "private", 2),
            ("fallback", None, 1),
        ]:
            session.add(
                UserSessions(
                    user_id=owner,
                    session_identifier=identifier,
                    fingerprint_hash=fingerprint,
                )
            )
        session.commit()
        yield session


def remove(db, key):
    routes.remove_known_device(
        RemoveKnownDeviceRequest(device_key=key), db, SimpleNamespace(id=1), "token"
    )


def test_remove_device(db):
    remove(db, "fingerprint:away")
    result = routes.list_user_sessions(db, SimpleNamespace(id=1), "token")
    assert len(result.sessions) == 5
    assert len(result.known_devices) == 2
    for row in db.query(UserSessions):
        removed = row.session_identifier in ("remote", "another")
        assert row.device_forgotten == removed
        assert row.is_active != removed
        if removed:
            assert row.sign_out_reason_type.name == "forced_logout"
    fallback = db.query(UserSessions).filter_by(session_identifier="fallback").one()
    remove(db, routes.get_known_device_key(fallback))
    assert fallback.device_forgotten
    db.add(
        UserSessions(user_id=1, session_identifier="return", fingerprint_hash="away")
    )
    db.commit()
    result = routes.list_user_sessions(db, SimpleNamespace(id=1), "token")
    assert (
        next(
            d for d in result.known_devices if d.device_key == "fingerprint:away"
        ).session_count
        == 1
    )


@pytest.mark.parametrize(
    "key,status", [("fingerprint:here", 400), ("fingerprint:private", 404)]
)
def test_reject_protected_devices(db, key, status):
    with pytest.raises(HTTPException) as error:
        remove(db, key)
    assert error.value.status_code == status
    assert all(
        row.is_active and not row.device_forgotten for row in db.query(UserSessions)
    )
