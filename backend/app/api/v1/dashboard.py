from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.dashboard import DashboardResponse
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching personalized dashboard data."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=DashboardResponse,
    status_code=status.HTTP_200_OK,
    summary="Get the authenticated user's unified CareerOrbit dashboard overview",
)
def get_dashboard(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardResponse:
    _set_no_store_headers(response)
    return dashboard_service.get_dashboard_overview(
        db=db,
        user=current_user,
    )