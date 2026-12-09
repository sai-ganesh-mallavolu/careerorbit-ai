from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.rate_limit import auth_rate_limiter
from app.models.otp import AuthOTP
from app.models.session import UserSession
from app.models.user import User
from app.services import email_service
from tests.helpers import STRONG_PASSWORD, register_and_verify_user


def test_register_creates_unverified_user_and_sends_otp_without_cookie(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    sent_emails: list[tuple[str, str, int]] = []
    monkeypatch.setattr(
        email_service,
        "send_verification_otp_email",
        lambda to_email, otp_code, expire_minutes: sent_emails.append(
            (to_email, otp_code, expire_minutes)
        ),
    )

    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "  Student.One@Example.COM  ",
            "password": STRONG_PASSWORD,
        },
    )

    assert response.status_code == 201
    assert response.headers.get("cache-control") == "no-store"

    body = response.json()
    assert body["email"] == "student.one@example.com"
    assert body["verification_required"] is True
    assert body["otp_expires_in_minutes"] == settings.OTP_EXPIRE_MINUTES
    assert body["resend_cooldown_seconds"] == settings.OTP_RESEND_COOLDOWN_SECONDS

    # Must NOT set a session cookie before email verification completes
    assert client.cookies.get(settings.SESSION_COOKIE_NAME) is None

    # Verify email sender received a 6-digit OTP
    assert len(sent_emails) == 1
    assert sent_emails[0][0] == "student.one@example.com"
    assert len(sent_emails[0][1]) == 6
    assert sent_emails[0][1].isdigit()

    # Verify PostgreSQL stores Argon2id password hash & unverified status
    db_user = db_session.scalar(
        select(User).where(User.email == "student.one@example.com")
    )
    assert db_user is not None
    assert db_user.is_verified is False
    assert db_user.verified_at is None
    assert db_user.password_hash.startswith("$argon2id$")
    assert db_user.password_hash != STRONG_PASSWORD

    # Verify PostgreSQL stores hashed OTP (never plaintext 6-digit code)
    db_otp = db_session.scalar(
        select(AuthOTP).where(AuthOTP.user_id == db_user.id)
    )
    assert db_otp is not None
    assert db_otp.purpose == "email_verification"
    assert len(db_otp.code_hash) == 64
    assert db_otp.code_hash != sent_emails[0][1]


def test_verify_email_otp_activates_account_and_sets_httponly_cookie(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    captured: dict[str, str] = {}
    monkeypatch.setattr(
        email_service,
        "send_verification_otp_email",
        lambda to_email, otp_code, expire_minutes: captured.update({"otp": otp_code}),
    )

    reg_res = client.post(
        "/api/v1/auth/register",
        json={"email": "verifyme@example.com", "password": STRONG_PASSWORD},
    )
    assert reg_res.status_code == 201

    verify_res = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "  VERIFYME@EXAMPLE.COM ", "otp_code": captured["otp"]},
    )
    assert verify_res.status_code == 200
    assert verify_res.headers.get("cache-control") == "no-store"

    body = verify_res.json()
    assert body["user"]["email"] == "verifyme@example.com"
    assert body["user"]["is_verified"] is True
    assert "password_hash" not in body["user"]
    assert len(body["csrf_token"]) > 20

    set_cookie_header = verify_res.headers.get("set-cookie", "")
    assert settings.SESSION_COOKIE_NAME in set_cookie_header
    assert "httponly" in set_cookie_header.lower()
    assert "samesite=lax" in set_cookie_header.lower()

    raw_cookie = verify_res.cookies.get(settings.SESSION_COOKIE_NAME)
    assert raw_cookie is not None

    db_user = db_session.scalar(
        select(User).where(User.email == "verifyme@example.com")
    )
    assert db_user is not None
    assert db_user.is_verified is True
    assert db_user.verified_at is not None

    db_session_record = db_session.scalar(
        select(UserSession).where(UserSession.user_id == db_user.id)
    )
    assert db_session_record is not None
    assert db_session_record.token_hash != raw_cookie
    assert db_session_record.csrf_token == body["csrf_token"]


def test_verify_email_rejects_wrong_otp_and_locks_after_max_attempts(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(settings, "OTP_MAX_ATTEMPTS", 2)
    captured: dict[str, str] = {}
    monkeypatch.setattr(
        email_service,
        "send_verification_otp_email",
        lambda to_email, otp_code, expire_minutes: captured.update({"otp": otp_code}),
    )

    client.post(
        "/api/v1/auth/register",
        json={"email": "bruteforce@example.com", "password": STRONG_PASSWORD},
    )
    wrong_otp = "000000" if captured["otp"] != "000000" else "999999"

    first_bad = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "bruteforce@example.com", "otp_code": wrong_otp},
    )
    assert first_bad.status_code == 400
    assert first_bad.json()["error"]["code"] == "INVALID_OTP"

    second_bad = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "bruteforce@example.com", "otp_code": wrong_otp},
    )
    assert second_bad.status_code == 429
    assert second_bad.json()["error"]["code"] == "OTP_MAX_ATTEMPTS_EXCEEDED"

    # Even the original OTP must now be invalidated
    after_lock = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "bruteforce@example.com", "otp_code": captured["otp"]},
    )
    assert after_lock.status_code == 400
    assert after_lock.json()["error"]["code"] == "INVALID_OR_EXPIRED_OTP"


def test_verify_email_rejects_expired_otp(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    captured: dict[str, str] = {}
    monkeypatch.setattr(
        email_service,
        "send_verification_otp_email",
        lambda to_email, otp_code, expire_minutes: captured.update({"otp": otp_code}),
    )

    client.post(
        "/api/v1/auth/register",
        json={"email": "expiredotp@example.com", "password": STRONG_PASSWORD},
    )

    db_user = db_session.scalar(
        select(User).where(User.email == "expiredotp@example.com")
    )
    assert db_user is not None
    db_otp = db_session.scalar(
        select(AuthOTP).where(AuthOTP.user_id == db_user.id)
    )
    assert db_otp is not None
    db_otp.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db_session.commit()

    res = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "expiredotp@example.com", "otp_code": captured["otp"]},
    )
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "OTP_EXPIRED"


def test_resend_verification_enforces_cooldown_and_issues_fresh_otp(
    client: TestClient,
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    sent_codes: list[str] = []
    monkeypatch.setattr(
        email_service,
        "send_verification_otp_email",
        lambda to_email, otp_code, expire_minutes: sent_codes.append(otp_code),
    )

    client.post(
        "/api/v1/auth/register",
        json={"email": "resend@example.com", "password": STRONG_PASSWORD},
    )
    assert len(sent_codes) == 1

    # Immediate resend before cooldown expires -> 429
    too_soon = client.post(
        "/api/v1/auth/resend-verification",
        json={"email": "resend@example.com"},
    )
    assert too_soon.status_code == 429
    assert too_soon.json()["error"]["code"] == "OTP_RESEND_COOLDOWN"

    # Simulate cooldown window passing
    db_user = db_session.scalar(
        select(User).where(User.email == "resend@example.com")
    )
    assert db_user is not None
    db_otp = db_session.scalar(
        select(AuthOTP).where(AuthOTP.user_id == db_user.id)
    )
    assert db_otp is not None
    db_otp.created_at = datetime.now(timezone.utc) - timedelta(
        seconds=settings.OTP_RESEND_COOLDOWN_SECONDS + 5
    )
    db_session.commit()

    resend_ok = client.post(
        "/api/v1/auth/resend-verification",
        json={"email": "resend@example.com"},
    )
    assert resend_ok.status_code == 200
    assert len(sent_codes) == 2

    # Old OTP must no longer work; new OTP must succeed
    old_otp_res = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "resend@example.com", "otp_code": sent_codes[0]},
    )
    assert old_otp_res.status_code == 400

    new_otp_res = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "resend@example.com", "otp_code": sent_codes[1]},
    )
    assert new_otp_res.status_code == 200


def test_unverified_user_cannot_login_returns_403(client: TestClient) -> None:
    client.post(
        "/api/v1/auth/register",
        json={"email": "unverified@example.com", "password": STRONG_PASSWORD},
    )

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "unverified@example.com", "password": STRONG_PASSWORD},
    )
    assert login_res.status_code == 403
    assert login_res.json()["error"]["code"] == "EMAIL_NOT_VERIFIED"


def test_forgot_and_reset_password_updates_hash_and_revokes_all_sessions(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    register_and_verify_user(client, "resetme@example.com", STRONG_PASSWORD)
    old_cookie = client.cookies.get(settings.SESSION_COOKIE_NAME)
    assert old_cookie is not None

    reset_codes: list[str] = []
    monkeypatch.setattr(
        email_service,
        "send_password_reset_otp_email",
        lambda to_email, otp_code, expire_minutes: reset_codes.append(otp_code),
    )

    forgot_res = client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "RESETME@example.com"},
    )
    assert forgot_res.status_code == 200
    assert len(reset_codes) == 1

    new_password = "NewCareerOrbit#2027"
    reset_res = client.post(
        "/api/v1/auth/reset-password",
        json={
            "email": "resetme@example.com",
            "otp_code": reset_codes[0],
            "new_password": new_password,
        },
    )
    assert reset_res.status_code == 200

    # Previous active session must be revoked immediately upon password reset
    client.cookies.set(settings.SESSION_COOKIE_NAME, old_cookie)
    me_after_reset = client.get("/api/v1/auth/me")
    assert me_after_reset.status_code == 401

    # Old password must fail; new password must succeed
    client.cookies.clear()
    old_pw_login = client.post(
        "/api/v1/auth/login",
        json={"email": "resetme@example.com", "password": STRONG_PASSWORD},
    )
    assert old_pw_login.status_code == 401

    new_pw_login = client.post(
        "/api/v1/auth/login",
        json={"email": "resetme@example.com", "password": new_password},
    )
    assert new_pw_login.status_code == 200


def test_register_duplicate_email_case_insensitive_returns_409(
    client: TestClient,
) -> None:
    first = client.post(
        "/api/v1/auth/register",
        json={"email": "duplicate@example.com", "password": STRONG_PASSWORD},
    )
    assert first.status_code == 201

    second = client.post(
        "/api/v1/auth/register",
        json={"email": "  DUPLICATE@EXAMPLE.COM ", "password": STRONG_PASSWORD},
    )
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "EMAIL_ALREADY_EXISTS"


def test_register_weak_password_rejected_without_echoing_input(
    client: TestClient,
) -> None:
    weak_secret = "weakpass"
    response = client.post(
        "/api/v1/auth/register",
        json={"email": "weak@example.com", "password": weak_secret},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
    assert weak_secret not in response.text


def test_login_and_get_me_flow(client: TestClient) -> None:
    register_and_verify_user(client, "loginuser@example.com", STRONG_PASSWORD)

    client.cookies.clear()

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "LOGINUSER@example.com", "password": STRONG_PASSWORD},
    )
    assert login_res.status_code == 200
    assert login_res.headers.get("cache-control") == "no-store"
    login_body = login_res.json()
    assert login_body["user"]["email"] == "loginuser@example.com"
    assert len(login_body["csrf_token"]) > 20

    me_res = client.get("/api/v1/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["user"]["email"] == "loginuser@example.com"
    assert me_res.json()["csrf_token"] == login_body["csrf_token"]


def test_login_generic_error_prevents_email_enumeration(
    client: TestClient,
) -> None:
    register_and_verify_user(client, "exists@example.com", STRONG_PASSWORD)
    client.cookies.clear()

    wrong_password_res = client.post(
        "/api/v1/auth/login",
        json={"email": "exists@example.com", "password": "WrongPassword99"},
    )
    nonexistent_email_res = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "WrongPassword99"},
    )

    assert wrong_password_res.status_code == 401
    assert nonexistent_email_res.status_code == 401
    assert wrong_password_res.json() == nonexistent_email_res.json()
    assert wrong_password_res.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_inactive_user_cannot_login(
    client: TestClient,
    db_session: Session,
) -> None:
    register_and_verify_user(client, "inactive@example.com", STRONG_PASSWORD)
    client.cookies.clear()

    db_user = db_session.scalar(
        select(User).where(User.email == "inactive@example.com")
    )
    assert db_user is not None
    db_user.is_active = False
    db_session.commit()

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "inactive@example.com", "password": STRONG_PASSWORD},
    )
    assert login_res.status_code == 401
    assert login_res.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_me_requires_valid_session_cookie(client: TestClient) -> None:
    no_cookie_res = client.get("/api/v1/auth/me")
    assert no_cookie_res.status_code == 401
    assert no_cookie_res.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"

    client.cookies.set(settings.SESSION_COOKIE_NAME, "forged-invalid-token-value")
    forged_res = client.get("/api/v1/auth/me")
    assert forged_res.status_code == 401
    assert forged_res.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_logout_enforces_csrf_and_blocks_cookie_replay(
    client: TestClient,
    db_session: Session,
) -> None:
    _, csrf_token = register_and_verify_user(
        client, "logoutuser@example.com", STRONG_PASSWORD
    )
    raw_cookie = client.cookies.get(settings.SESSION_COOKIE_NAME)
    assert raw_cookie is not None

    missing_csrf_res = client.post("/api/v1/auth/logout")
    assert missing_csrf_res.status_code == 403
    assert missing_csrf_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    wrong_csrf_res = client.post(
        "/api/v1/auth/logout",
        headers={"X-CSRF-Token": "invalid-csrf-token"},
    )
    assert wrong_csrf_res.status_code == 403
    assert wrong_csrf_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    logout_res = client.post(
        "/api/v1/auth/logout",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert logout_res.status_code == 200
    assert logout_res.json()["message"] == "Signed out successfully."

    client.cookies.set(settings.SESSION_COOKIE_NAME, raw_cookie)
    replay_res = client.get("/api/v1/auth/me")
    assert replay_res.status_code == 401

    db_user = db_session.scalar(
        select(User).where(User.email == "logoutuser@example.com")
    )
    assert db_user is not None
    db_session_record = db_session.scalar(
        select(UserSession).where(UserSession.user_id == db_user.id)
    )
    assert db_session_record is not None
    assert db_session_record.revoked_at is not None


def test_expired_session_is_rejected(
    client: TestClient,
    db_session: Session,
) -> None:
    register_and_verify_user(client, "expired@example.com", STRONG_PASSWORD)

    db_user = db_session.scalar(
        select(User).where(User.email == "expired@example.com")
    )
    assert db_user is not None
    db_session_record = db_session.scalar(
        select(UserSession).where(UserSession.user_id == db_user.id)
    )
    assert db_session_record is not None

    db_session_record.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
    db_session.commit()

    me_res = client.get("/api/v1/auth/me")
    assert me_res.status_code == 401
    assert me_res.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_login_rate_limiting_blocks_excessive_attempts(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(auth_rate_limiter, "max_attempts", 3)

    for _ in range(3):
        res = client.post(
            "/api/v1/auth/login",
            json={"email": "ratelimit@example.com", "password": "WrongPassword1"},
        )
        assert res.status_code == 401

    blocked_res = client.post(
        "/api/v1/auth/login",
        json={"email": "ratelimit@example.com", "password": "WrongPassword1"},
    )
    assert blocked_res.status_code == 429
    assert blocked_res.json()["error"]["code"] == "TOO_MANY_REQUESTS"