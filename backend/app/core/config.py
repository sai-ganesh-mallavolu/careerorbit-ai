from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Application metadata
    APP_NAME: str = "CareerOrbit AI"
    APP_VERSION: str = "0.1.0"
    API_V1_PREFIX: str = "/api/v1"

    # Environment: development | staging | production
    ENVIRONMENT: Literal["development", "staging", "production"] = "development"
    LOG_LEVEL: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"

    # Database
    DATABASE_URL: str

    # Artificial Intelligence (Backend-only)
    GEMINI_API_KEY: str = ""

    # Application security
    SECRET_KEY: str = ""

    # Admin account bootstrap (configured via environment variables)
    ADMIN_EMAIL: str = ""
    ADMIN_PASSWORD: str = ""
    ADMIN_FULL_NAME: str = "CareerOrbit Admin"

    # Authentication sessions & cookies
    SESSION_COOKIE_NAME: str = "careerorbit_session"
    SESSION_EXPIRE_DAYS: int = Field(default=7, ge=1, le=30)
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    COOKIE_DOMAIN: str | None = None

    # Authentication rate limiting (per IP/key per window)
    AUTH_RATE_LIMIT_MAX_ATTEMPTS: int = Field(default=10, ge=1, le=1000)
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = Field(default=300, ge=10, le=3600)

    # Email & 6-Digit OTP settings ("console" | "smtp" | "brevo_api")
    EMAIL_MODE: Literal["console", "smtp", "brevo_api"] = "console"
    BREVO_API_KEY: str = ""
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = Field(default=587, ge=1, le=65535)
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = "no-reply@careerorbit.ai"
    SMTP_FROM_NAME: str = "CareerOrbit AI"

    OTP_EXPIRE_MINUTES: int = Field(default=10, ge=1, le=60)
    OTP_MAX_ATTEMPTS: int = Field(default=5, ge=1, le=10)
    OTP_RESEND_COOLDOWN_SECONDS: int = Field(default=60, ge=10, le=600)

    # Comma-separated list of allowed frontend origins for CORS
    CORS_ORIGINS: str = "http://localhost:3000"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("ENVIRONMENT", mode="before")
    @classmethod
    def normalize_environment(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("LOG_LEVEL", mode="before")
    @classmethod
    def normalize_log_level(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().upper()
        return value

    @field_validator("COOKIE_SAMESITE", mode="before")
    @classmethod
    def normalize_cookie_samesite(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("EMAIL_MODE", mode="before")
    @classmethod
    def normalize_email_mode(cls, value: str) -> str:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("COOKIE_DOMAIN", mode="before")
    @classmethod
    def normalize_cookie_domain(cls, value: str | None) -> str | None:
        if isinstance(value, str):
            cleaned = value.strip()
            return cleaned if cleaned else None
        return value

    @field_validator("DATABASE_URL")
    @classmethod
    def validate_database_url(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("DATABASE_URL must be set and cannot be empty.")
        cleaned = value.strip()
        if cleaned.startswith("postgres://"):
            cleaned = "postgresql+psycopg://" + cleaned[len("postgres://") :]
        elif cleaned.startswith("postgresql://"):
            cleaned = "postgresql+psycopg://" + cleaned[len("postgresql://") :]
        return cleaned

    @model_validator(mode="after")
    def validate_security_settings(self) -> "Settings":
        if self.COOKIE_SAMESITE == "none" and not self.cookie_secure:
            raise ValueError(
                "COOKIE_SAMESITE='none' requires HTTPS (staging/production environment)."
            )
        if self.EMAIL_MODE == "smtp":
            if (
                not self.SMTP_HOST.strip()
                or not self.SMTP_USER.strip()
                or not self.SMTP_PASSWORD.strip()
            ):
                raise ValueError(
                    "EMAIL_MODE='smtp' requires SMTP_HOST, SMTP_USER, and SMTP_PASSWORD."
                )
        if self.EMAIL_MODE == "brevo_api":
            if not self.BREVO_API_KEY.strip() or not self.SMTP_FROM_EMAIL.strip():
                raise ValueError(
                    "EMAIL_MODE='brevo_api' requires BREVO_API_KEY and SMTP_FROM_EMAIL."
                )
        if self.ENVIRONMENT == "production":
            if len(self.SECRET_KEY.strip()) < 32:
                raise ValueError(
                    "In production, SECRET_KEY must be at least 32 characters long."
                )
            if "*" in self.cors_origins_list:
                raise ValueError(
                    "Wildcard '*' is not allowed in CORS_ORIGINS in production."
                )
        return self

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def cookie_secure(self) -> bool:
        return not self.is_development

    @property
    def session_max_age_seconds(self) -> int:
        return self.SESSION_EXPIRE_DAYS * 24 * 60 * 60

    @property
    def cors_origins_list(self) -> list[str]:
        return [
            origin.strip().rstrip("/")
            for origin in self.CORS_ORIGINS.split(",")
            if origin.strip()
        ]


settings = Settings()