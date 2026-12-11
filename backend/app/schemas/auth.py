import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

_OTP_PATTERN = re.compile(r"^\d{6}$")


def _normalize_email(value: object) -> object:
    """Trim surrounding spaces and lowercase email addresses consistently."""
    if isinstance(value, str):
        cleaned = value.strip().lower()
        if len(cleaned) > 255:
            raise ValueError("Email address must not exceed 255 characters.")
        return cleaned
    return value


def _validate_strong_password(value: str) -> str:
    if not value.strip():
        raise ValueError("Password cannot be blank or whitespace only.")
    if not any(ch.isupper() for ch in value):
        raise ValueError("Password must contain at least one uppercase letter.")
    if not any(ch.islower() for ch in value):
        raise ValueError("Password must contain at least one lowercase letter.")
    if not any(ch.isdigit() for ch in value):
        raise ValueError("Password must contain at least one number.")
    return value


def _validate_otp_code(value: object) -> object:
    if isinstance(value, str):
        cleaned = value.strip()
        if not _OTP_PATTERN.match(cleaned):
            raise ValueError("Verification code must be a 6-digit number.")
        return cleaned
    return value


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return _normalize_email(value)

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        return _validate_strong_password(value)


class RegisterResponse(BaseModel):
    message: str
    email: EmailStr
    verification_required: bool = True
    otp_expires_in_minutes: int
    resend_cooldown_seconds: int


class VerifyEmailRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    otp_code: str = Field(min_length=6, max_length=6)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return _normalize_email(value)

    @field_validator("otp_code", mode="before")
    @classmethod
    def validate_otp(cls, value: object) -> object:
        return _validate_otp_code(value)


class ResendVerificationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return _normalize_email(value)


class ForgotPasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return _normalize_email(value)


class ResetPasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    otp_code: str = Field(min_length=6, max_length=6)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return _normalize_email(value)

    @field_validator("otp_code", mode="before")
    @classmethod
    def validate_otp(cls, value: object) -> object:
        return _validate_otp_code(value)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        return _validate_strong_password(value)


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    # Do not apply registration complexity rules on login; only enforce bounds
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return _normalize_email(value)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    is_active: bool
    is_verified: bool
    is_admin: bool = False
    verified_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class AuthResponse(BaseModel):
    message: str
    user: UserResponse
    csrf_token: str


class MessageResponse(BaseModel):
    message: str