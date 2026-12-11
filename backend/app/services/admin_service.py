from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import HTTPException, status
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import ForbiddenError
from app.core.logging import get_logger
from app.db.database import Base
from app.models.profile import UserProfile
from app.models.session import UserSession
from app.models.user import User

try:
    from app.core.security import hash_password as _hash_password
except ImportError:
    from argon2 import PasswordHasher

    _password_hasher = PasswordHasher()

    def _hash_password(password: str) -> str:
        return _password_hasher.hash(password)


logger = get_logger(__name__)

UserFilterStatus = Literal["all", "verified", "unverified", "suspended", "admins"]


def ensure_admin_user(db: Session) -> None:
    """Create or promote the configured ADMIN_EMAIL account at application startup."""
    admin_email = settings.ADMIN_EMAIL.strip().lower()
    admin_password = settings.ADMIN_PASSWORD.strip()

    if not admin_email or not admin_password:
        return

    existing_user = db.scalar(select(User).where(User.email == admin_email))
    now = datetime.now(timezone.utc)

    if existing_user is None:
        admin_user = User(
            email=admin_email,
            password_hash=_hash_password(admin_password),
            is_active=True,
            is_verified=True,
            is_admin=True,
            verified_at=now,
        )
        db.add(admin_user)
        db.commit()
        logger.info("Bootstrapped initial admin account", extra={"email": admin_email})
        return

    updated = False
    if not existing_user.is_admin:
        existing_user.is_admin = True
        updated = True
    if not existing_user.is_verified:
        existing_user.is_verified = True
        existing_user.verified_at = now
        updated = True
    if not existing_user.is_active:
        existing_user.is_active = True
        updated = True

    if updated:
        db.commit()
        logger.info("Synchronized admin privileges", extra={"email": admin_email})


def get_admin_overview(db: Session) -> dict[str, int]:
    total_users = db.scalar(select(func.count(User.id))) or 0
    verified_users = (
        db.scalar(select(func.count(User.id)).where(User.is_verified.is_(True))) or 0
    )
    unverified_users = total_users - verified_users
    active_users = (
        db.scalar(select(func.count(User.id)).where(User.is_active.is_(True))) or 0
    )
    suspended_users = total_users - active_users
    onboarded_users = (
        db.scalar(
            select(func.count(UserProfile.id)).where(
                UserProfile.onboarding_completed.is_(True)
            )
        )
        or 0
    )
    admin_users = (
        db.scalar(select(func.count(User.id)).where(User.is_admin.is_(True))) or 0
    )

    return {
        "total_users": total_users,
        "verified_users": verified_users,
        "unverified_users": unverified_users,
        "active_users": active_users,
        "suspended_users": suspended_users,
        "onboarded_users": onboarded_users,
        "admin_users": admin_users,
    }


def list_users_for_admin(
    db: Session,
    search: str = "",
    status_filter: UserFilterStatus = "all",
    limit: int = 50,
    offset: int = 0,
) -> tuple[int, list[dict]]:
    filters = []

    cleaned_search = search.strip()
    if cleaned_search:
        pattern = f"%{cleaned_search}%"
        filters.append(
            or_(
                User.email.ilike(pattern),
                UserProfile.full_name.ilike(pattern),
                UserProfile.target_career.ilike(pattern),
            )
        )

    if status_filter == "verified":
        filters.append(User.is_verified.is_(True))
    elif status_filter == "unverified":
        filters.append(User.is_verified.is_(False))
    elif status_filter == "suspended":
        filters.append(User.is_active.is_(False))
    elif status_filter == "admins":
        filters.append(User.is_admin.is_(True))

    count_stmt = (
        select(func.count(User.id))
        .select_from(User)
        .outerjoin(UserProfile, UserProfile.user_id == User.id)
    )
    if filters:
        count_stmt = count_stmt.where(*filters)

    total = db.scalar(count_stmt) or 0

    rows_stmt = (
        select(
            User.id,
            User.email,
            User.is_active,
            User.is_verified,
            User.is_admin,
            User.verified_at,
            User.created_at,
            UserProfile.full_name,
            UserProfile.target_career,
            UserProfile.education_level,
            UserProfile.location,
            UserProfile.onboarding_completed,
        )
        .select_from(User)
        .outerjoin(UserProfile, UserProfile.user_id == User.id)
        .order_by(User.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    if filters:
        rows_stmt = rows_stmt.where(*filters)

    results = db.execute(rows_stmt).all()
    users_payload = [
        {
            "id": row.id,
            "email": row.email,
            "full_name": row.full_name
            or (settings.ADMIN_FULL_NAME if row.is_admin else None),
            "target_career": row.target_career,
            "education_level": row.education_level,
            "location": row.location,
            "onboarding_completed": bool(row.onboarding_completed),
            "is_active": row.is_active,
            "is_verified": row.is_verified,
            "is_admin": row.is_admin,
            "verified_at": row.verified_at,
            "created_at": row.created_at,
        }
        for row in results
    ]

    return total, users_payload


def verify_user_manually(db: Session, user_id: int, admin_user: User) -> User:
    target = db.scalar(select(User).where(User.id == user_id))
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    if not target.is_verified:
        target.is_verified = True
        target.verified_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(target)
        logger.info(
            "Admin manually verified user",
            extra={"admin_id": admin_user.id, "target_user_id": target.id},
        )

    return target


def set_user_active_status(
    db: Session,
    user_id: int,
    is_active: bool,
    admin_user: User,
) -> User:
    if user_id == admin_user.id:
        raise ForbiddenError(
            message="You cannot suspend or deactivate your own admin account.",
            code="SELF_SUSPEND_FORBIDDEN",
        )

    target = db.scalar(select(User).where(User.id == user_id))
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    target.is_active = is_active
    if not is_active:
        db.execute(delete(UserSession).where(UserSession.user_id == target.id))

    db.commit()
    db.refresh(target)
    logger.info(
        "Admin updated user active status",
        extra={
            "admin_id": admin_user.id,
            "target_user_id": target.id,
            "is_active": is_active,
        },
    )
    return target


def _delete_user_records_cleanly(db: Session, target: User) -> None:
    """Remove dependent child rows across all user-scoped tables before deleting the user."""
    for table in reversed(Base.metadata.sorted_tables):
        if table.name == "users":
            continue
        if "user_id" in table.c:
            db.execute(delete(table).where(table.c.user_id == target.id))
    db.delete(target)


def delete_user_by_admin(db: Session, user_id: int, admin_user: User) -> str:
    if user_id == admin_user.id:
        raise ForbiddenError(
            message="You cannot delete your own admin account.",
            code="SELF_DELETE_FORBIDDEN",
        )

    target = db.scalar(select(User).where(User.id == user_id))
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    deleted_email = target.email
    _delete_user_records_cleanly(db, target)
    db.commit()
    logger.info(
        "Admin permanently deleted user",
        extra={
            "admin_id": admin_user.id,
            "deleted_user_id": user_id,
            "deleted_email": deleted_email,
        },
    )
    return deleted_email


def purge_stale_unverified_users(db: Session, admin_user: User) -> int:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    stale_users = db.scalars(
        select(User).where(
            User.is_verified.is_(False),
            User.is_admin.is_(False),
            User.created_at < cutoff,
        )
    ).all()

    deleted_count = len(stale_users)
    for user in stale_users:
        _delete_user_records_cleanly(db, user)

    if deleted_count > 0:
        db.commit()
        logger.info(
            "Admin purged stale unverified users",
            extra={"admin_id": admin_user.id, "deleted_count": deleted_count},
        )

    return deleted_count