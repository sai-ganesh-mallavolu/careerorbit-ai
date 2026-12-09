from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.career import SkillPriority
from app.schemas.skill_gap import SkillGapAnalysisResponse
from app.services import skill_gap_service

router = APIRouter(prefix="/skill-gap", tags=["Skill Gap"])

_SLUG_REGEX = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching personalized skill gap data."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=SkillGapAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Get personalized skill gap analysis for the user's target or selected career",
)
def get_skill_gap(
    response: Response,
    career_slug: str | None = Query(
        default=None,
        min_length=2,
        max_length=80,
        pattern=_SLUG_REGEX,
        description="Optional career role slug to preview skill gaps against",
    ),
    priority: SkillPriority | None = Query(
        default=None,
        description="Optional priority filter (High, Medium, Low)",
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SkillGapAnalysisResponse:
    _set_no_store_headers(response)
    return skill_gap_service.get_skill_gap_analysis(
        db=db,
        user=current_user,
        career_slug=career_slug,
        priority=priority,
    )