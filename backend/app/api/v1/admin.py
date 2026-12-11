from datetime import datetime

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin, get_current_admin_with_csrf
from app.db.database import get_db
from app.models.user import User
from app.services.admin_service import (
    UserFilterStatus,
    delete_user_by_admin,
    get_admin_overview,
    list_users_for_admin,
    purge_stale_unverified_users,
    set_user_active_status,
    verify_user_manually,
)

router = APIRouter(prefix="/admin", tags=["Admin"])


def _set_no_store_headers(response: Response) -> None:
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


class AdminOverviewResponse(BaseModel):
    total_users: int
    verified_users: int
    unverified_users: int
    active_users: int
    suspended_users: int
    onboarded_users: int
    admin_users: int


class AdminUserItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str | None = None
    target_career: str | None = None
    education_level: str | None = None
    location: str | None = None
    onboarding_completed: bool
    is_active: bool
    is_verified: bool
    is_admin: bool
    verified_at: datetime | None = None
    created_at: datetime


class AdminUserListResponse(BaseModel):
    total: int
    users: list[AdminUserItem]


class UpdateUserStatusRequest(BaseModel):
    is_active: bool


class AdminActionResponse(BaseModel):
    message: str


@router.get("/overview", response_model=AdminOverviewResponse)
def read_admin_overview(
    response: Response,
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> AdminOverviewResponse:
    _set_no_store_headers(response)
    stats = get_admin_overview(db)
    return AdminOverviewResponse(**stats)


@router.get("/users", response_model=AdminUserListResponse)
def read_admin_users(
    response: Response,
    search: str = Query(default="", max_length=120),
    status: UserFilterStatus = Query(default="all"),
    limit: int = Query(default=500, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    _admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
) -> AdminUserListResponse:
    _set_no_store_headers(response)
    total, users = list_users_for_admin(
        db=db,
        search=search,
        status_filter=status,
        limit=limit,
        offset=offset,
    )
    return AdminUserListResponse(
        total=total,
        users=[AdminUserItem(**item) for item in users],
    )


@router.patch("/users/{user_id}/verify", response_model=AdminActionResponse)
def admin_verify_user(
    user_id: int,
    admin_user: User = Depends(get_current_admin_with_csrf),
    db: Session = Depends(get_db),
) -> AdminActionResponse:
    user = verify_user_manually(db=db, user_id=user_id, admin_user=admin_user)
    return AdminActionResponse(message=f"{user.email} is now marked as verified.")


@router.patch("/users/{user_id}/status", response_model=AdminActionResponse)
def admin_update_user_status(
    user_id: int,
    payload: UpdateUserStatusRequest,
    admin_user: User = Depends(get_current_admin_with_csrf),
    db: Session = Depends(get_db),
) -> AdminActionResponse:
    user = set_user_active_status(
        db=db,
        user_id=user_id,
        is_active=payload.is_active,
        admin_user=admin_user,
    )
    state_label = "activated" if user.is_active else "suspended"
    return AdminActionResponse(message=f"Account {user.email} has been {state_label}.")


@router.delete("/users/cleanup/unverified", response_model=AdminActionResponse)
def admin_cleanup_unverified(
    admin_user: User = Depends(get_current_admin_with_csrf),
    db: Session = Depends(get_db),
) -> AdminActionResponse:
    deleted_count = purge_stale_unverified_users(db=db, admin_user=admin_user)
    return AdminActionResponse(
        message=f"Removed {deleted_count} stale unverified account(s) older than 24 hours."
    )


@router.delete("/users/{user_id}", response_model=AdminActionResponse)
def admin_delete_user(
    user_id: int,
    admin_user: User = Depends(get_current_admin_with_csrf),
    db: Session = Depends(get_db),
) -> AdminActionResponse:
    deleted_email = delete_user_by_admin(
        db=db,
        user_id=user_id,
        admin_user=admin_user,
    )
    return AdminActionResponse(
        message=f"User {deleted_email} has been permanently deleted."
    )