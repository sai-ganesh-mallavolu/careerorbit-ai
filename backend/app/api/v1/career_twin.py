from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_current_user_with_csrf
from app.db.database import get_db
from app.models.user import User
from app.schemas.career_twin import (
    CareerTwinResponse,
    CareerTwinSimulateRequest,
    CareerTwinSimulateResponse,
)
from app.services import career_twin_service

router = APIRouter(prefix="/career-twin", tags=["Career Twin"])


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching personalized simulation data."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=CareerTwinResponse,
    status_code=status.HTTP_200_OK,
    summary="Get the authenticated user's Career Twin scenarios and skill projections",
)
def get_career_twin(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CareerTwinResponse:
    _set_no_store_headers(response)
    return career_twin_service.get_career_twin(
        db=db,
        user=current_user,
    )


@router.post(
    "/simulate",
    response_model=CareerTwinSimulateResponse,
    status_code=status.HTTP_200_OK,
    summary="Run a custom what-if Career Twin simulation for a target role and study pace",
)
def simulate_career_twin(
    payload: CareerTwinSimulateRequest,
    response: Response,
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> CareerTwinSimulateResponse:
    result = career_twin_service.simulate_custom_scenario(
        db=db,
        user=current_user,
        payload=payload,
    )
    _set_no_store_headers(response)
    return result