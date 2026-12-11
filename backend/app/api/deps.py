from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.logging import get_logger
from app.core.security import constant_time_compare
from app.db.database import get_db
from app.models.session import UserSession
from app.models.user import User
from app.services.auth_service import get_active_session_by_token

logger = get_logger(__name__)

CSRF_HEADER_NAME = "X-CSRF-Token"


def get_current_session(
    request: Request,
    db: Session = Depends(get_db),
) -> UserSession:
    """Validate the HTTP-only session cookie against PostgreSQL and return the active session."""
    raw_token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    session = get_active_session_by_token(db, raw_token)

    if session is None:
        raise UnauthorizedError(
            message="Authentication required.",
            code="AUTHENTICATION_REQUIRED",
        )

    return session


def get_current_user(
    session: UserSession = Depends(get_current_session),
) -> User:
    """Return the authenticated User for read-only protected routes (GET)."""
    return session.user


def verify_csrf(
    request: Request,
    session: UserSession = Depends(get_current_session),
) -> UserSession:
    """Verify the X-CSRF-Token header against the active server-side session."""
    provided_token = request.headers.get(CSRF_HEADER_NAME, "").strip()

    if not provided_token or not constant_time_compare(
        provided_token, session.csrf_token
    ):
        logger.warning(
            "CSRF validation failed",
            extra={
                "user_id": session.user_id,
                "session_id": session.id,
                "path": request.url.path,
                "method": request.method,
            },
        )
        raise ForbiddenError(
            message="Invalid or missing CSRF token.",
            code="CSRF_VALIDATION_FAILED",
        )

    return session


def get_current_user_with_csrf(
    session: UserSession = Depends(verify_csrf),
) -> User:
    """Return the authenticated User after verifying both session and CSRF token.

    Use this dependency on all cookie-authenticated POST/PUT/PATCH/DELETE routes.
    """
    return session.user


def get_current_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """Ensure the authenticated user has active administrator privileges (GET routes)."""
    if not current_user.is_active or not current_user.is_admin:
        logger.warning(
            "Unauthorized admin route access attempt",
            extra={"user_id": current_user.id, "email": current_user.email},
        )
        raise ForbiddenError(
            message="Administrator access required.",
            code="ADMIN_ACCESS_REQUIRED",
        )
    return current_user


def get_current_admin_with_csrf(
    current_user: User = Depends(get_current_user_with_csrf),
) -> User:
    """Ensure the authenticated user is an active admin with valid CSRF token (mutations)."""
    if not current_user.is_active or not current_user.is_admin:
        logger.warning(
            "Unauthorized admin mutation attempt",
            extra={"user_id": current_user.id, "email": current_user.email},
        )
        raise ForbiddenError(
            message="Administrator access required.",
            code="ADMIN_ACCESS_REQUIRED",
        )
    return current_user


def verify_resource_ownership(
    resource_owner_id: int,
    current_user: User,
) -> None:
    """Ensure the authenticated user owns the requested resource (prevents IDOR)."""
    if resource_owner_id != current_user.id:
        logger.warning(
            "Unauthorized cross-user resource access attempt",
            extra={
                "user_id": current_user.id,
                "resource_owner_id": resource_owner_id,
            },
        )
        raise ForbiddenError(
            message="You do not have permission to access this resource.",
            code="RESOURCE_OWNERSHIP_REQUIRED",
        )