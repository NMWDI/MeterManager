from collections import defaultdict
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from starlette import status

from api.auth.dependencies import ScopedUser
from api.models.user import UserSessions, Users
from api.schemas import user_sessions
from api.security import get_current_user, get_session_identifier_from_token, oauth2_scheme
from api.session import get_db
from api.auth.session_tracking import close_user_session, mark_session_signed_out

user_sessions_router = APIRouter(tags=["Login"])

def serialize_session(
    session: UserSessions,
    *,
    current_session_identifier: str | None,
) -> user_sessions.UserSessionSummary:
    return user_sessions.UserSessionSummary(
        session_identifier=session.session_identifier,
        device_label=session.device_label,
        device_type=session.device_type,
        browser=session.browser,
        operating_system=session.operating_system,
        ip_address=session.ip_address,
        signed_in_at=session.signed_in_at,
        last_seen_at=session.last_seen_at,
        signed_out_at=session.signed_out_at,
        is_active=session.is_active,
        sign_out_reason_name=(
            session.sign_out_reason_type.name if session.sign_out_reason_type else None
        ),
        is_current=session.session_identifier == current_session_identifier,
    )


def get_known_device_key(session: UserSessions) -> str:
    if session.fingerprint_hash:
        return f"fingerprint:{session.fingerprint_hash}"

    fallback_parts = [
        session.device_label or "unknown-device",
        session.browser or "unknown-browser",
        session.operating_system or "unknown-os",
        session.device_type or "unknown-type",
    ]
    return f"derived:{'|'.join(fallback_parts)}"


@user_sessions_router.get(
    "/user-sessions/current/status",
    response_model=user_sessions.CurrentSessionStatusResponse,
)
def get_current_session_status(
    _: Users = Depends(get_current_user),
    token: str = Depends(oauth2_scheme),
):
    current_session_identifier = get_session_identifier_from_token(token)
    if not current_session_identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session identifier is missing from token",
        )

    return user_sessions.CurrentSessionStatusResponse(
        session_identifier=current_session_identifier,
        is_active=True,
    )


@user_sessions_router.get(
    "/user-sessions",
    response_model=user_sessions.UserSessionsResponse,
)
def list_user_sessions(
    db: Session = Depends(get_db),
    current_user: Users = Depends(get_current_user),
    token: str = Depends(oauth2_scheme),
):
    current_session_identifier = get_session_identifier_from_token(token)
    sessions = (
        db.query(UserSessions)
        .filter(UserSessions.user_id == current_user.id)
        .order_by(UserSessions.last_seen_at.desc(), UserSessions.signed_in_at.desc())
        .all()
    )

    serialized_sessions = [
        serialize_session(
            session,
            current_session_identifier=current_session_identifier,
        )
        for session in sessions
    ]

    grouped_sessions: dict[str, list[UserSessions]] = defaultdict(list)
    for session in sessions:
        if not session.device_forgotten:
            grouped_sessions[get_known_device_key(session)].append(session)

    known_devices: list[user_sessions.KnownDeviceSummary] = []
    for device_key, device_sessions in grouped_sessions.items():
        ordered_sessions = sorted(
            device_sessions,
            key=lambda session: (session.last_seen_at, session.signed_in_at),
            reverse=True,
        )
        newest_session = ordered_sessions[0]
        known_devices.append(
            user_sessions.KnownDeviceSummary(
                device_key=device_key,
                device_label=newest_session.device_label,
                device_type=newest_session.device_type,
                browser=newest_session.browser,
                operating_system=newest_session.operating_system,
                session_count=len(device_sessions),
                active_session_count=sum(
                    1 for session in device_sessions if session.is_active
                ),
                signed_in_at_first=min(
                    session.signed_in_at for session in device_sessions
                ),
                last_seen_at=max(session.last_seen_at for session in device_sessions),
                is_current_device=any(
                    session.session_identifier == current_session_identifier
                    for session in device_sessions
                ),
            )
        )

    known_devices.sort(
        key=lambda device: (device.is_current_device, device.last_seen_at),
        reverse=True,
    )

    return user_sessions.UserSessionsResponse(
        current_session_identifier=current_session_identifier,
        sessions=serialized_sessions,
        known_devices=known_devices,
    )


@user_sessions_router.delete("/known-devices")
def remove_known_device(
    payload: user_sessions.RemoveKnownDeviceRequest,
    db: Session = Depends(get_db),
    current_user: Users = Depends(get_current_user),
    token: str = Depends(oauth2_scheme),
):
    current_id = get_session_identifier_from_token(token)
    if not current_id:
        raise HTTPException(status_code=400, detail="Missing current session")

    sessions = (
        db.query(UserSessions)
        .filter(
            UserSessions.user_id == current_user.id,
            UserSessions.device_forgotten.is_(False),
        )
        .all()
    )
    matches = [
        session for session in sessions
        if get_known_device_key(session) == payload.device_key
    ]
    if not matches:
        raise HTTPException(status_code=404, detail="Device not found")
    if any(session.session_identifier == current_id for session in matches):
        raise HTTPException(status_code=400, detail="Cannot remove the current device")

    now = datetime.now(UTC).replace(tzinfo=None)
    for session in matches:
        if session.is_active:
            close_user_session(db, session, "forced_logout", now)
        session.device_forgotten = True
    db.commit()
    return {"message": "Device removed"}


@user_sessions_router.get(
    "/user-sessions/admin/active",
    response_model=user_sessions.AdminActiveUserSessionsResponse,
    dependencies=[Depends(ScopedUser.Admin)],
)
def list_admin_active_user_sessions(
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme),
):
    current_session_identifier = get_session_identifier_from_token(token)
    sessions = (
        db.query(UserSessions)
        .join(UserSessions.user)
        .filter(
            UserSessions.is_active.is_(True),
            UserSessions.signed_out_at.is_(None),
            Users.disabled.is_(False),
            Users.is_test_account.is_(False),
            Users.is_service_account.is_(False),
        )
        .order_by(UserSessions.last_seen_at.desc(), UserSessions.signed_in_at.desc())
        .all()
    )

    return user_sessions.AdminActiveUserSessionsResponse(
        active_user_count=len({session.user_id for session in sessions}),
        active_session_count=len(sessions),
        sessions=[
            user_sessions.AdminUserSessionSummary(
                **serialize_session(
                    session,
                    current_session_identifier=current_session_identifier,
                ).model_dump(),
                user_id=session.user_id,
                username=session.user.username,
                full_name=session.user.full_name,
                display_name=session.user.display_name,
                role_name=session.user.user_role.name if session.user.user_role else None,
            )
            for session in sessions
        ],
    )


@user_sessions_router.delete(
    "/user-sessions/admin/{session_identifier}",
    dependencies=[Depends(ScopedUser.Admin)],
)
def revoke_admin_user_session(
    session_identifier: str,
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme),
):
    current_session_identifier = get_session_identifier_from_token(token)
    if session_identifier == current_session_identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The current admin session cannot be closed from this endpoint",
        )

    session = (
        db.query(UserSessions)
        .filter(
            UserSessions.session_identifier == session_identifier,
            UserSessions.is_active.is_(True),
            UserSessions.signed_out_at.is_(None),
        )
        .first()
    )
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active session not found",
        )

    mark_session_signed_out(
        db,
        session_identifier=session_identifier,
        reason_name="forced_logout",
    )
    db.commit()

    return {
        "message": "Session closed",
        "session_identifier": session_identifier,
        "user_id": session.user_id,
    }


@user_sessions_router.delete("/user-sessions/{session_identifier}")
def revoke_user_session(
    session_identifier: str,
    db: Session = Depends(get_db),
    current_user: Users = Depends(get_current_user),
    token: str = Depends(oauth2_scheme),
):
    current_session_identifier = get_session_identifier_from_token(token)
    if session_identifier == current_session_identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The current session cannot be closed from this endpoint",
        )

    session = (
        db.query(UserSessions)
        .filter(
            UserSessions.session_identifier == session_identifier,
            UserSessions.user_id == current_user.id,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    mark_session_signed_out(
        db,
        session_identifier=session_identifier,
        reason_name="forced_logout",
    )
    db.commit()

    return {
        "message": "Session closed",
        "session_identifier": session_identifier,
    }


@user_sessions_router.post("/logout")
def logout_current_session(
    payload: user_sessions.SessionSignOutRequest,
    db: Session = Depends(get_db),
    _: Users = Depends(get_current_user),
    token: str = Depends(oauth2_scheme),
):
    session_identifier = get_session_identifier_from_token(token)
    if not session_identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session identifier is missing from token",
        )

    session = mark_session_signed_out(
        db,
        session_identifier=session_identifier,
        reason_name=payload.sign_out_reason_name,
        fingerprint_hash=payload.fingerprint_hash,
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    db.commit()

    return {"message": "Session signed out", "session_identifier": session.session_identifier}


@user_sessions_router.post("/logout/expired")
def logout_expired_session(
    payload: user_sessions.ExpiredSessionSignOutRequest,
    db: Session = Depends(get_db),
):
    session = mark_session_signed_out(
        db,
        session_identifier=payload.session_identifier,
        reason_name=payload.sign_out_reason_name,
        fingerprint_hash=payload.fingerprint_hash,
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    db.commit()

    return {"message": "Expired session recorded", "session_identifier": session.session_identifier}
