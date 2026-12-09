from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_current_user_with_csrf
from app.db.database import get_db
from app.models.user import User
from app.schemas.onboarding import (
    OnboardingStatusResponse,
    OnboardingSubmitRequest,
    OnboardingSubmitResponse,
)
from app.services import onboarding_service

router = APIRouter(prefix="/onboarding", tags=["Onboarding"])


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching private user profile data."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


@router.get(
    "",
    response_model=OnboardingStatusResponse,
    status_code=status.HTTP_200_OK,
    summary="Get the authenticated user's onboarding status and profile",
)
def get_onboarding(
    response: Response,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OnboardingStatusResponse:
    _set_no_store_headers(response)
    return onboarding_service.get_user_onboarding_status(
        db=db,
        user_id=current_user.id,
    )


@router.put(
    "",
    response_model=OnboardingSubmitResponse,
    status_code=status.HTTP_200_OK,
    summary="Save or update the authenticated user's onboarding profile and skills",
)
def submit_onboarding(
    payload: OnboardingSubmitRequest,
    response: Response,
    current_user: User = Depends(get_current_user_with_csrf),
    db: Session = Depends(get_db),
) -> OnboardingSubmitResponse:
    profile = onboarding_service.upsert_user_onboarding(
        db=db,
        user=current_user,
        payload=payload,
    )
    _set_no_store_headers(response)
    return OnboardingSubmitResponse(
        message="Onboarding profile saved successfully.",
        profile=profile,
    )