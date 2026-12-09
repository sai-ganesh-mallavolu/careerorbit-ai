import math
from datetime import datetime, timedelta, timezone

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.exceptions import (
    BadRequestError,
    ConflictError,
    ForbiddenError,
    TooManyRequestsError,
    UnauthorizedError,
)
from app.core.logging import get_logger
from app.core.security import (
    constant_time_compare,
    generate_numeric_otp,
    generate_secure_token,
    hash_otp_code,
    hash_password,
    hash_session_token,
    password_needs_rehash,
    verify_dummy_password,
    verify_password,
)
from app.models.otp import AuthOTP
from app.models.session import UserSession
from app.models.user import User
from app.services import email_service

logger = get_logger(__name__)

INVALID_CREDENTIALS_MESSAGE = "Invalid email or password."
LAST_SEEN_UPDATE_INTERVAL = timedelta(minutes=5)

OTP_PURPOSE_EMAIL_VERIFICATION = "email_verification"
OTP_PURPOSE_PASSWORD_RESET = "password_reset"


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _issue_otp(
    db: Session,
    user: User,
    purpose: str,
    *,
    enforce_cooldown: bool = True,
) -> str:
    """Create a fresh hashed 6-digit OTP and invalidate any older active ones."""
    now = datetime.now(timezone.utc)

    if enforce_cooldown:
        latest_otp = db.scalar(
            select(AuthOTP)
            .where(
                AuthOTP.user_id == user.id,
                AuthOTP.purpose == purpose,
            )
            .order_by(AuthOTP.created_at.desc(), AuthOTP.id.desc())
        )
        if latest_otp is not None:
            elapsed = (now - latest_otp.created_at).total_seconds()
            if elapsed < settings.OTP_RESEND_COOLDOWN_SECONDS:
                wait_seconds = math.ceil(
                    settings.OTP_RESEND_COOLDOWN_SECONDS - elapsed
                )
                raise TooManyRequestsError(
                    message=f"Please wait {wait_seconds} seconds before requesting a new code.",
                    code="OTP_RESEND_COOLDOWN",
                )

    # Invalidate any previously issued unconsumed OTPs for the same purpose
    db.execute(
        update(AuthOTP)
        .where(
            AuthOTP.user_id == user.id,
            AuthOTP.purpose == purpose,
            AuthOTP.consumed_at.is_(None),
        )
        .values(consumed_at=now)
    )

    otp_code = generate_numeric_otp(6)
    otp_record = AuthOTP(
        user_id=user.id,
        purpose=purpose,
        code_hash=hash_otp_code(user.id, purpose, otp_code),
        attempts=0,
        max_attempts=settings.OTP_MAX_ATTEMPTS,
        expires_at=now + timedelta(minutes=settings.OTP_EXPIRE_MINUTES),
    )
    db.add(otp_record)
    db.commit()

    return otp_code


def _consume_valid_otp(
    db: Session,
    user: User,
    purpose: str,
    otp_code: str,
) -> None:
    """Validate an OTP with expiry, attempt-limit, and constant-time checks."""
    now = datetime.now(timezone.utc)

    otp_record = db.scalar(
        select(AuthOTP)
        .where(
            AuthOTP.user_id == user.id,
            AuthOTP.purpose == purpose,
            AuthOTP.consumed_at.is_(None),
        )
        .order_by(AuthOTP.created_at.desc(), AuthOTP.id.desc())
    )

    if otp_record is None:
        raise BadRequestError(
            message="Invalid or expired verification code.",
            code="INVALID_OR_EXPIRED_OTP",
        )

    if otp_record.expires_at <= now:
        otp_record.consumed_at = now
        db.commit()
        raise BadRequestError(
            message="This verification code has expired. Please request a new code.",
            code="OTP_EXPIRED",
        )

    if otp_record.attempts >= otp_record.max_attempts:
        otp_record.consumed_at = now
        db.commit()
        raise TooManyRequestsError(
            message="Too many invalid attempts. Please request a new code.",
            code="OTP_MAX_ATTEMPTS_EXCEEDED",
        )

    expected_hash = hash_otp_code(user.id, purpose, otp_code)
    if not constant_time_compare(otp_record.code_hash, expected_hash):
        otp_record.attempts += 1
        remaining = max(otp_record.max_attempts - otp_record.attempts, 0)
        if remaining == 0:
            otp_record.consumed_at = now
        db.commit()

        if remaining == 0:
            raise TooManyRequestsError(
                message="Too many invalid attempts. Please request a new code.",
                code="OTP_MAX_ATTEMPTS_EXCEEDED",
            )

        raise BadRequestError(
            message=f"Invalid verification code. {remaining} attempt{'s' if remaining != 1 else ''} remaining.",
            code="INVALID_OTP",
        )

    otp_record.consumed_at = now


def register_user(db: Session, email: str, password: str) -> User:
    """Create a new unverified user account and email a 6-digit verification OTP."""
    normalized_email = _normalize_email(email)

    existing_user = db.scalar(
        select(User).where(User.email == normalized_email)
    )
    if existing_user is not None:
        raise ConflictError(
            message="An account with this email already exists.",
            code="EMAIL_ALREADY_EXISTS",
        )

    new_user = User(
        email=normalized_email,
        password_hash=hash_password(password),
        is_active=True,
        is_verified=False,
    )
    db.add(new_user)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ConflictError(
            message="An account with this email already exists.",
            code="EMAIL_ALREADY_EXISTS",
        )

    db.refresh(new_user)

    otp_code = _issue_otp(
        db=db,
        user=new_user,
        purpose=OTP_PURPOSE_EMAIL_VERIFICATION,
        enforce_cooldown=False,
    )
    email_service.send_verification_otp_email(
        to_email=new_user.email,
        otp_code=otp_code,
        expire_minutes=settings.OTP_EXPIRE_MINUTES,
    )

    logger.info(
        "New user registered (pending email verification)",
        extra={"user_id": new_user.id},
    )
    return new_user


def verify_email_otp(db: Session, email: str, otp_code: str) -> User:
    """Verify a user's 6-digit email OTP and activate their account."""
    normalized_email = _normalize_email(email)
    user = db.scalar(select(User).where(User.email == normalized_email))

    if user is None or not user.is_active:
        raise BadRequestError(
            message="Invalid or expired verification code.",
            code="INVALID_OR_EXPIRED_OTP",
        )

    if user.is_verified:
        raise BadRequestError(
            message="This email address is already verified. Please sign in.",
            code="EMAIL_ALREADY_VERIFIED",
        )

    _consume_valid_otp(
        db=db,
        user=user,
        purpose=OTP_PURPOSE_EMAIL_VERIFICATION,
        otp_code=otp_code,
    )

    user.is_verified = True
    user.verified_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user)

    logger.info(
        "User email verified",
        extra={"user_id": user.id},
    )
    return user


def resend_verification_otp(db: Session, email: str) -> None:
    """Resend a fresh verification OTP without leaking whether the email exists."""
    normalized_email = _normalize_email(email)
    user = db.scalar(select(User).where(User.email == normalized_email))

    if user is None or not user.is_active or user.is_verified:
        return

    otp_code = _issue_otp(
        db=db,
        user=user,
        purpose=OTP_PURPOSE_EMAIL_VERIFICATION,
        enforce_cooldown=True,
    )
    email_service.send_verification_otp_email(
        to_email=user.email,
        otp_code=otp_code,
        expire_minutes=settings.OTP_EXPIRE_MINUTES,
    )
    logger.info(
        "Verification OTP resent",
        extra={"user_id": user.id},
    )


def request_password_reset(db: Session, email: str) -> None:
    """Send a 6-digit password reset OTP without leaking whether the email exists."""
    normalized_email = _normalize_email(email)
    user = db.scalar(select(User).where(User.email == normalized_email))

    if user is None or not user.is_active:
        return

    otp_code = _issue_otp(
        db=db,
        user=user,
        purpose=OTP_PURPOSE_PASSWORD_RESET,
        enforce_cooldown=True,
    )
    email_service.send_password_reset_otp_email(
        to_email=user.email,
        otp_code=otp_code,
        expire_minutes=settings.OTP_EXPIRE_MINUTES,
    )
    logger.info(
        "Password reset OTP issued",
        extra={"user_id": user.id},
    )


def reset_password_with_otp(
    db: Session,
    email: str,
    otp_code: str,
    new_password: str,
) -> None:
    """Verify a password-reset OTP, update the password, and revoke all active sessions."""
    normalized_email = _normalize_email(email)
    user = db.scalar(select(User).where(User.email == normalized_email))

    if user is None or not user.is_active:
        raise BadRequestError(
            message="Invalid or expired reset code.",
            code="INVALID_OR_EXPIRED_OTP",
        )

    _consume_valid_otp(
        db=db,
        user=user,
        purpose=OTP_PURPOSE_PASSWORD_RESET,
        otp_code=otp_code,
    )

    user.password_hash = hash_password(new_password)
    if not user.is_verified:
        user.is_verified = True
        user.verified_at = datetime.now(timezone.utc)

    db.commit()
    revoke_all_user_sessions(db=db, user_id=user.id)

    logger.info(
        "User password reset completed",
        extra={"user_id": user.id},
    )


def authenticate_user(db: Session, email: str, password: str) -> User:
    """Verify credentials safely without leaking whether an email exists."""
    normalized_email = _normalize_email(email)

    user = db.scalar(
        select(User).where(User.email == normalized_email)
    )

    if user is None:
        verify_dummy_password(password)
        raise UnauthorizedError(
            message=INVALID_CREDENTIALS_MESSAGE,
            code="INVALID_CREDENTIALS",
        )

    if not verify_password(password, user.password_hash):
        logger.warning(
            "Failed login attempt",
            extra={"user_id": user.id},
        )
        raise UnauthorizedError(
            message=INVALID_CREDENTIALS_MESSAGE,
            code="INVALID_CREDENTIALS",
        )

    if not user.is_active:
        logger.warning(
            "Inactive account login attempt",
            extra={"user_id": user.id},
        )
        raise UnauthorizedError(
            message=INVALID_CREDENTIALS_MESSAGE,
            code="INVALID_CREDENTIALS",
        )

    if not user.is_verified:
        logger.info(
            "Unverified account login blocked",
            extra={"user_id": user.id},
        )
        raise ForbiddenError(
            message="Please verify your email address with the 6-digit code before signing in.",
            code="EMAIL_NOT_VERIFIED",
        )

    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)
        db.commit()
        db.refresh(user)

    return user


def create_user_session(
    db: Session,
    user: User,
    user_agent: str | None = None,
    ip_address: str | None = None,
) -> tuple[UserSession, str]:
    """Create a database-backed session and return (session, raw_cookie_token)."""
    raw_token = generate_secure_token(32)
    token_hash = hash_session_token(raw_token)
    csrf_token = generate_secure_token(32)

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=settings.SESSION_EXPIRE_DAYS)

    clean_user_agent = user_agent.strip()[:512] if user_agent else None
    clean_ip = ip_address.strip()[:45] if ip_address else None

    session = UserSession(
        user_id=user.id,
        token_hash=token_hash,
        csrf_token=csrf_token,
        expires_at=expires_at,
        user_agent=clean_user_agent,
        ip_address=clean_ip,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    logger.info(
        "User session created",
        extra={"user_id": user.id, "session_id": session.id},
    )
    return session, raw_token


def get_active_session_by_token(
    db: Session,
    raw_token: str | None,
) -> UserSession | None:
    """Validate a raw session cookie token against PostgreSQL."""
    if not raw_token or not raw_token.strip():
        return None

    token_hash = hash_session_token(raw_token.strip())

    session = db.scalars(
        select(UserSession)
        .options(joinedload(UserSession.user))
        .where(UserSession.token_hash == token_hash)
    ).first()

    if session is None:
        return None

    now = datetime.now(timezone.utc)

    if session.revoked_at is not None or session.expires_at <= now:
        return None

    if session.user is None or not session.user.is_active or not session.user.is_verified:
        return None

    if (now - session.last_seen_at) >= LAST_SEEN_UPDATE_INTERVAL:
        session.last_seen_at = now
        db.commit()

    return session


def revoke_session(db: Session, session: UserSession) -> None:
    """Immediately revoke a single session (used on logout)."""
    if session.revoked_at is None:
        session.revoked_at = datetime.now(timezone.utc)
        db.commit()
        logger.info(
            "User session revoked",
            extra={"user_id": session.user_id, "session_id": session.id},
        )


def revoke_all_user_sessions(db: Session, user_id: int) -> int:
    """Revoke all active sessions for a user (used on password reset)."""
    now = datetime.now(timezone.utc)
    result = db.execute(
        update(UserSession)
        .where(
            UserSession.user_id == user_id,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )
    db.commit()
    revoked_count = result.rowcount or 0
    logger.info(
        "All active sessions revoked for user",
        extra={"user_id": user_id, "revoked_count": revoked_count},
    )
    return revoked_count