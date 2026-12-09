from fastapi import APIRouter, Depends, Path, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_current_user_with_csrf
from app.db.database import get_db
from app.models.user import User
from app.schemas.career import (
    CareerRecommendationItem,
    CareerRecommendationsResponse,
    CareerRoleCatalogResponse,
    SelectTargetCareerRequest,
    SelectTargetCareerResponse,
)
from app.services import career_service

router = APIRouter(prefix="/careers", tags=["Careers"])

_SLUG_REGEX = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching personalized career data."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=CareerRoleCatalogResponse,
    status_code=status.HTTP_200_OK,
    summary="List or search active career roles in the catalog",
)
def list_careers(
    category: str | None = Query(
        default=None,
        max_length=80,
        description="Optional exact category filter (case-insensitive)",
    ),
    search: str | None = Query(
        default=None,
        max_length=100,
        description="Optional keyword search across title, category, and description",
    ),
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerRoleCatalogResponse:
    return career_service.list_career_roles(
        db=db,
        category=category,
        search=search,
    )


@router.get(
    "/recommendations",
    response_model=CareerRecommendationsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get personalized career path recommendations for the authenticated user",
)
def get_career_recommendations(
    response: Response,
    limit: int | None = Query(
        default=None,
        ge=1,
        le=50,
        description="Optional maximum number of top recommendations to return",
    ),
    category: str | None = Query(
        default=None,
        max_length=80,
        description="Optional category filter",
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerRecommendationsResponse:
    _set_no_store_headers(response)
    return career_service.get_career_recommendations(
        db=db,
        user=current_user,
        limit=limit,
        category=category,
    )


@router.put(
    "/target",
    response_model=SelectTargetCareerResponse,
    status_code=status.HTTP_200_OK,
    summary="Set or switch the authenticated user's active target career",
)
def select_target_career(
    payload: SelectTargetCareerRequest,
    response: Response,
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> SelectTargetCareerResponse:
    result = career_service.select_target_career(
        db=db,
        user=current_user,
        career_slug=payload.career_slug,
    )
    _set_no_store_headers(response)
    return result


@router.get(
    "/{career_slug}",
    response_model=CareerRecommendationItem,
    status_code=status.HTTP_200_OK,
    summary="Get personalized compatibility details and skill snapshot for a career role",
)
def get_career_detail(
    response: Response,
    career_slug: str = Path(
        ...,
        min_length=2,
        max_length=80,
        pattern=_SLUG_REGEX,
        description="URL-safe career role slug (e.g., software-engineer)",
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerRecommendationItem:
    _set_no_store_headers(response)
    return career_service.get_career_role_detail(
        db=db,
        user=current_user,
        career_slug=career_slug,
    )