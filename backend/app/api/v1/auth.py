from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_session, verify_csrf
from app.core.config import settings
from app.core.rate_limit import auth_rate_limiter, get_client_ip
from app.db.database import get_db
from app.models.session import UserSession
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    RegisterResponse,
    ResendVerificationRequest,
    ResetPasswordRequest,
    UserResponse,
    VerifyEmailRequest,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_no_store_headers(response: Response) -> None:
    """Prevent browsers or intermediaries from caching sensitive auth responses."""
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"


def _set_session_cookie(response: Response, raw_token: str) -> None:
    """Attach the secure HTTP-only session cookie to the response."""
    response.set_cookie(
        key=settings.SESSION_COOKIE_NAME,
        value=raw_token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.session_max_age_seconds,
        path="/",
        domain=settings.COOKIE_DOMAIN,
    )


def _clear_session_cookie(response: Response) -> None:
    """Clear the session cookie from the browser on logout or password reset."""
    response.delete_cookie(
        key=settings.SESSION_COOKIE_NAME,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
        domain=settings.COOKIE_DOMAIN,
    )


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account and send a 6-digit verification code",
)
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> RegisterResponse:
    client_ip = get_client_ip(request)
    auth_rate_limiter.enforce(f"register:ip:{client_ip}")

    user = auth_service.register_user(
        db=db,
        email=payload.email,
        password=payload.password,
    )

    _set_no_store_headers(response)

    return RegisterResponse(
        message="Account created. Please enter the 6-digit verification code sent to your email.",
        email=user.email,
        verification_required=True,
        otp_expires_in_minutes=settings.OTP_EXPIRE_MINUTES,
        resend_cooldown_seconds=settings.OTP_RESEND_COOLDOWN_SECONDS,
    )


@router.post(
    "/verify-email",
    response_model=AuthResponse,
    status_code=status.HTTP_200_OK,
    summary="Verify email address with a 6-digit OTP and sign in",
)
def verify_email(
    payload: VerifyEmailRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    client_ip = get_client_ip(request)
    auth_rate_limiter.enforce(f"verify-email:ip:{client_ip}")
    auth_rate_limiter.enforce(f"verify-email:email:{payload.email}")

    user = auth_service.verify_email_otp(
        db=db,
        email=payload.email,
        otp_code=payload.otp_code,
    )
    session, raw_token = auth_service.create_user_session(
        db=db,
        user=user,
        user_agent=request.headers.get("user-agent"),
        ip_address=client_ip,
    )

    _set_no_store_headers(response)
    _set_session_cookie(response, raw_token)

    return AuthResponse(
        message="Email verified successfully.",
        user=UserResponse.model_validate(user),
        csrf_token=session.csrf_token,
    )


@router.post(
    "/resend-verification",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Resend a 6-digit email verification code",
)
def resend_verification(
    payload: ResendVerificationRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> MessageResponse:
    client_ip = get_client_ip(request)
    auth_rate_limiter.enforce(f"resend-otp:ip:{client_ip}")
    auth_rate_limiter.enforce(f"resend-otp:email:{payload.email}")

    auth_service.resend_verification_otp(db=db, email=payload.email)
    _set_no_store_headers(response)

    return MessageResponse(
        message="If an unverified account exists for that email, a new 6-digit code has been sent."
    )


@router.post(
    "/login",
    response_model=AuthResponse,
    status_code=status.HTTP_200_OK,
    summary="Sign in with verified email and password",
)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthResponse:
    client_ip = get_client_ip(request)
    auth_rate_limiter.enforce(f"login:ip:{client_ip}")
    auth_rate_limiter.enforce(f"login:email:{payload.email}")

    user = auth_service.authenticate_user(
        db=db,
        email=payload.email,
        password=payload.password,
    )
    session, raw_token = auth_service.create_user_session(
        db=db,
        user=user,
        user_agent=request.headers.get("user-agent"),
        ip_address=client_ip,
    )

    _set_no_store_headers(response)
    _set_session_cookie(response, raw_token)

    return AuthResponse(
        message="Signed in successfully.",
        user=UserResponse.model_validate(user),
        csrf_token=session.csrf_token,
    )


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Request a 6-digit password reset code",
)
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> MessageResponse:
    client_ip = get_client_ip(request)
    auth_rate_limiter.enforce(f"forgot-password:ip:{client_ip}")
    auth_rate_limiter.enforce(f"forgot-password:email:{payload.email}")

    auth_service.request_password_reset(db=db, email=payload.email)
    _set_no_store_headers(response)

    return MessageResponse(
        message="If an account exists for that email, a 6-digit password reset code has been sent."
    )


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Reset password using a 6-digit code",
)
def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> MessageResponse:
    client_ip = get_client_ip(request)
    auth_rate_limiter.enforce(f"reset-password:ip:{client_ip}")
    auth_rate_limiter.enforce(f"reset-password:email:{payload.email}")

    auth_service.reset_password_with_otp(
        db=db,
        email=payload.email,
        otp_code=payload.otp_code,
        new_password=payload.new_password,
    )

    _set_no_store_headers(response)
    _clear_session_cookie(response)

    return MessageResponse(
        message="Password reset successfully. Please sign in with your new password."
    )


@router.get(
    "/me",
    response_model=AuthResponse,
    status_code=status.HTTP_200_OK,
    summary="Get the currently authenticated user",
)
def get_me(
    response: Response,
    session: UserSession = Depends(get_current_session),
) -> AuthResponse:
    _set_no_store_headers(response)

    return AuthResponse(
        message="Authenticated user retrieved.",
        user=UserResponse.model_validate(session.user),
        csrf_token=session.csrf_token,
    )


@router.post(
    "/logout",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Sign out and revoke the active session",
)
def logout(
    response: Response,
    session: UserSession = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> MessageResponse:
    auth_service.revoke_session(db=db, session=session)

    _set_no_store_headers(response)
    _clear_session_cookie(response)

    return MessageResponse(message="Signed out successfully.")