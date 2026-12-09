from fastapi import APIRouter, Depends, Path, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_current_user_with_csrf
from app.db.database import get_db
from app.models.user import User
from app.schemas.profile import (
    AddUserSkillRequest,
    ProfileResponse,
    ProfileUpdateRequest,
    ProfileUpdateResponse,
    SkillCatalogResponse,
    UpdateUserSkillRequest,
    UserSkillActionResponse,
    UserSkillDeleteResponse,
)
from app.services import profile_service

router = APIRouter(prefix="/profile", tags=["Profile"])
skills_router = APIRouter(prefix="/skills", tags=["Skills"])


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching private user profile data."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=ProfileResponse,
    status_code=status.HTTP_200_OK,
    summary="Get the authenticated user's full profile and skills",
)
def get_profile(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    _set_no_store_headers(response)
    return profile_service.get_user_profile(db=db, user=current_user)


@router.patch(
    "",
    response_model=ProfileUpdateResponse,
    status_code=status.HTTP_200_OK,
    summary="Partially update the authenticated user's profile",
)
def update_profile(
    payload: ProfileUpdateRequest,
    response: Response,
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> ProfileUpdateResponse:
    profile = profile_service.update_user_profile(
        db=db,
        user=current_user,
        payload=payload,
    )
    _set_no_store_headers(response)
    return ProfileUpdateResponse(
        message="Profile updated successfully.",
        profile=profile,
    )


@router.post(
    "/skills",
    response_model=UserSkillActionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add a skill with proficiency level to the authenticated user's profile",
)
def add_profile_skill(
    payload: AddUserSkillRequest,
    response: Response,
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> UserSkillActionResponse:
    result = profile_service.add_user_skill(
        db=db,
        user=current_user,
        payload=payload,
    )
    _set_no_store_headers(response)
    return result


@router.patch(
    "/skills/{skill_id}",
    response_model=UserSkillActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Update proficiency level for a skill in the authenticated user's profile",
)
def update_profile_skill(
    payload: UpdateUserSkillRequest,
    response: Response,
    skill_id: int = Path(..., ge=1, description="Master skill ID"),
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> UserSkillActionResponse:
    result = profile_service.update_user_skill(
        db=db,
        user=current_user,
        skill_id=skill_id,
        payload=payload,
    )
    _set_no_store_headers(response)
    return result


@router.delete(
    "/skills/{skill_id}",
    response_model=UserSkillDeleteResponse,
    status_code=status.HTTP_200_OK,
    summary="Remove a skill from the authenticated user's profile",
)
def delete_profile_skill(
    response: Response,
    skill_id: int = Path(..., ge=1, description="Master skill ID"),
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> UserSkillDeleteResponse:
    result = profile_service.delete_user_skill(
        db=db,
        user=current_user,
        skill_id=skill_id,
    )
    _set_no_store_headers(response)
    return result


@skills_router.get(
    "/catalog",
    response_model=SkillCatalogResponse,
    status_code=status.HTTP_200_OK,
    summary="List or search available skills in the catalog",
)
def get_skills_catalog(
    search: str | None = Query(
        default=None,
        max_length=100,
        description="Optional case-insensitive skill name search filter",
    ),
    include_custom: bool = Query(
        default=True,
        description="Whether to include custom user-created skills",
    ),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SkillCatalogResponse:
    return profile_service.list_skill_catalog(
        db=db,
        search=search,
        include_custom=include_custom,
    )