from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.schemas.onboarding import (
    LEARNING_TIME_TO_MINUTES,
    EducationLevel,
    LearningTimeOption,
    UserSkillResponse,
    clean_and_deduplicate_interests_list,
    clean_optional_text,
    clean_text,
    normalize_learning_time_label,
)

# Fields that are NOT NULL in PostgreSQL and cannot be explicitly cleared to null via PATCH
_NON_NULLABLE_PROFILE_FIELDS = (
    "full_name",
    "education_level",
    "field_of_study",
    "graduation_year",
    "career_interests",
    "target_career",
    "daily_learning_time",
    "career_goal",
)


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    education_level: EducationLevel | None = None
    field_of_study: str | None = Field(default=None, min_length=2, max_length=150)
    degree: str | None = Field(default=None, max_length=100)
    branch: str | None = Field(default=None, max_length=100)
    graduation_year: int | None = Field(default=None, ge=1980, le=2045)
    location: str | None = Field(default=None, max_length=120)
    career_interests: list[str] | None = Field(default=None, min_length=1, max_length=20)
    target_career: str | None = Field(default=None, min_length=2, max_length=120)
    daily_learning_time: LearningTimeOption | None = None
    career_goal: str | None = Field(default=None, min_length=10, max_length=2000)

    @field_validator("full_name", "field_of_study", "target_career", mode="before")
    @classmethod
    def clean_required_strings(cls, value: object) -> object:
        return clean_text(value)

    @field_validator("degree", "branch", "location", mode="before")
    @classmethod
    def clean_optional_strings(cls, value: object) -> object:
        return clean_optional_text(value)

    @field_validator("career_goal", mode="before")
    @classmethod
    def clean_career_goal(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("education_level", mode="before")
    @classmethod
    def normalize_education_level(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("daily_learning_time", mode="before")
    @classmethod
    def normalize_learning_time(cls, value: object) -> object:
        return normalize_learning_time_label(value)

    @field_validator("career_interests")
    @classmethod
    def clean_and_deduplicate_interests(
        cls,
        values: list[str] | None,
    ) -> list[str] | None:
        if values is None:
            return None
        return clean_and_deduplicate_interests_list(values)

    @model_validator(mode="after")
    def validate_patch_payload(self) -> "ProfileUpdateRequest":
        if not self.model_fields_set:
            raise ValueError("Provide at least one profile field to update.")

        for field_name in _NON_NULLABLE_PROFILE_FIELDS:
            if field_name in self.model_fields_set and getattr(self, field_name) is None:
                raise ValueError(f"'{field_name}' cannot be null.")

        return self

    @property
    def daily_learning_minutes(self) -> int | None:
        if self.daily_learning_time is None:
            return None
        return LEARNING_TIME_TO_MINUTES[self.daily_learning_time]


class AddUserSkillRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    proficiency_level: int = Field(default=2, ge=1, le=5)

    @field_validator("name", mode="before")
    @classmethod
    def clean_skill_name(cls, value: object) -> object:
        return clean_text(value)


class UpdateUserSkillRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    proficiency_level: int = Field(ge=1, le=5)


class SkillCatalogItemResponse(BaseModel):
    id: int
    name: str
    category: str | None = None
    is_custom: bool


class SkillCatalogResponse(BaseModel):
    skills: list[SkillCatalogItemResponse]
    total: int


class ProfileResponse(BaseModel):
    id: int
    user_id: int
    email: EmailStr
    full_name: str
    education_level: str
    field_of_study: str
    degree: str | None = None
    branch: str | None = None
    graduation_year: int
    location: str | None = None
    career_interests: list[str]
    target_career: str
    daily_learning_time: str
    daily_learning_minutes: int
    career_goal: str
    onboarding_completed: bool
    onboarding_completed_at: datetime | None = None
    profile_completeness: int = Field(ge=0, le=100)
    skills: list[UserSkillResponse]
    created_at: datetime
    updated_at: datetime


class ProfileUpdateResponse(BaseModel):
    message: str
    profile: ProfileResponse


class UserSkillActionResponse(BaseModel):
    message: str
    skill: UserSkillResponse
    profile_completeness: int = Field(ge=0, le=100)


class UserSkillDeleteResponse(BaseModel):
    message: str
    deleted_skill_id: int
    profile_completeness: int = Field(ge=0, le=100)