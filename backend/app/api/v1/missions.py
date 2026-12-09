from fastapi import APIRouter, Depends, Path, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_current_user_with_csrf
from app.db.database import get_db
from app.models.user import User
from app.schemas.mission import (
    DailyMissionsResponse,
    MissionRegenerateResponse,
    MissionToggleRequest,
    MissionToggleResponse,
)
from app.services import mission_service

router = APIRouter(prefix="/missions", tags=["Daily Missions"])


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching personalized mission data."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=DailyMissionsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get (or auto-generate) today's daily missions, streak, and upcoming preview",
)
def get_daily_missions(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DailyMissionsResponse:
    _set_no_store_headers(response)
    return mission_service.get_today_missions(db=db, user=current_user)


@router.post(
    "/regenerate",
    response_model=MissionRegenerateResponse,
    status_code=status.HTTP_200_OK,
    summary="Regenerate today's daily missions from the latest roadmap and skill gaps",
)
def regenerate_daily_missions(
    response: Response,
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> MissionRegenerateResponse:
    result = mission_service.regenerate_today_missions(db=db, user=current_user)
    _set_no_store_headers(response)
    return result


@router.patch(
    "/{mission_id}",
    response_model=MissionToggleResponse,
    status_code=status.HTTP_200_OK,
    summary="Toggle completion status of a daily mission and sync roadmap progress",
)
def toggle_daily_mission(
    payload: MissionToggleRequest,
    response: Response,
    mission_id: int = Path(..., ge=1, description="Daily mission ID"),
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> MissionToggleResponse:
    result = mission_service.toggle_mission(
        db=db,
        user=current_user,
        mission_id=mission_id,
        is_completed=payload.is_completed,
    )
    _set_no_store_headers(response)
    return result