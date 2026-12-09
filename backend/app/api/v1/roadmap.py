from fastapi import APIRouter, Body, Depends, Path, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_current_user_with_csrf
from app.db.database import get_db
from app.models.user import User
from app.schemas.roadmap import (
    RoadmapGenerateRequest,
    RoadmapGenerateResponse,
    RoadmapResponse,
    RoadmapTaskToggleRequest,
    RoadmapTaskToggleResponse,
)
from app.services import roadmap_service

router = APIRouter(prefix="/roadmap", tags=["Roadmap"])


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching personalized roadmap data."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=RoadmapResponse,
    status_code=status.HTTP_200_OK,
    summary="Get the authenticated user's active personalized roadmap",
)
def get_roadmap(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RoadmapResponse:
    _set_no_store_headers(response)
    return roadmap_service.get_active_roadmap(db=db, user=current_user)


@router.post(
    "/generate",
    response_model=RoadmapGenerateResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Generate or regenerate a personalized 4-phase learning roadmap",
)
def generate_roadmap(
    response: Response,
    payload: RoadmapGenerateRequest | None = Body(default=None),
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> RoadmapGenerateResponse:
    career_slug = payload.career_slug if payload is not None else None
    result = roadmap_service.generate_roadmap(
        db=db,
        user=current_user,
        career_slug=career_slug,
    )
    _set_no_store_headers(response)
    return result


@router.patch(
    "/tasks/{task_id}",
    response_model=RoadmapTaskToggleResponse,
    status_code=status.HTTP_200_OK,
    summary="Toggle completion status of a task in the active roadmap",
)
def toggle_roadmap_task(
    payload: RoadmapTaskToggleRequest,
    response: Response,
    task_id: int = Path(..., ge=1, description="Roadmap task ID"),
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> RoadmapTaskToggleResponse:
    result = roadmap_service.toggle_roadmap_task(
        db=db,
        user=current_user,
        task_id=task_id,
        is_completed=payload.is_completed,
    )
    _set_no_store_headers(response)
    return result