from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.progress import ProgressAnalyticsResponse
from app.services import progress_service

router = APIRouter(prefix="/progress", tags=["Progress"])


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching personalized progress analytics."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=ProgressAnalyticsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get live Orbit Score, skill growth, roadmap progress, and consistency analytics",
)
def get_progress(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProgressAnalyticsResponse:
    _set_no_store_headers(response)
    return progress_service.get_progress_analytics(
        db=db,
        user=current_user,
    )