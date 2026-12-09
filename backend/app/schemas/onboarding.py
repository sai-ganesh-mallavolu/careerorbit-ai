from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

EducationLevel = Literal[
    "school",
    "undergraduate",
    "postgraduate",
    "graduate",
    "working",
]

LearningTimeOption = Literal[
    "Less than 30 minutes",
    "30–60 minutes",
    "Less than 1 hour",
    "1–2 hours",
    "2–3 hours",
    "More than 3 hours",
    "3–4 hours",
    "More than 4 hours",
]

# Canonical mapping from UI labels (Onboarding + Profile) to daily study minutes
LEARNING_TIME_TO_MINUTES: dict[str, int] = {
    "Less than 30 minutes": 20,
    "30–60 minutes": 45,
    "Less than 1 hour": 45,
    "1–2 hours": 90,
    "2–3 hours": 150,
    "More than 3 hours": 210,
    "3–4 hours": 210,
    "More than 4 hours": 270,
}

# Accept both en-dash (–) and regular hyphen (-) so API callers never trip on dash encoding
_LEARNING_TIME_ALIASES: dict[str, str] = {
    "less than 30 minutes": "Less than 30 minutes",
    "30-60 minutes": "30–60 minutes",
    "30–60 minutes": "30–60 minutes",
    "less than 1 hour": "Less than 1 hour",
    "1-2 hours": "1–2 hours",
    "1–2 hours": "1–2 hours",
    "2-3 hours": "2–3 hours",
    "2–3 hours": "2–3 hours",
    "more than 3 hours": "More than 3 hours",
    "3-4 hours": "3–4 hours",
    "3–4 hours": "3–4 hours",
    "more than 4 hours": "More than 4 hours",
}


def clean_text(value: object) -> object:
    """Trim surrounding whitespace and collapse repeated internal spaces."""
    if isinstance(value, str):
        return " ".join(value.strip().split())
    return value


def clean_optional_text(value: object) -> object:
    if isinstance(value, str):
        cleaned = " ".join(value.strip().split())
        return cleaned if cleaned else None
    return value


def normalize_learning_time_label(value: object) -> object:
    if isinstance(value, str):
        normalized = " ".join(value.strip().lower().split())
        return _LEARNING_TIME_ALIASES.get(normalized, value.strip())
    return value


def clean_and_deduplicate_interests_list(values: list[str]) -> list[str]:
    cleaned_list: list[str] = []
    seen: set[str] = set()
    for raw in values:
        cleaned = " ".join(raw.strip().split())
        if not cleaned:
            continue
        if len(cleaned) > 120:
            raise ValueError("Each career interest must be 120 characters or fewer.")
        key = cleaned.lower()
        if key not in seen:
            seen.add(key)
            cleaned_list.append(cleaned)
    if not cleaned_list:
        raise ValueError("Please select at least one career interest.")
    return cleaned_list


class SkillInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    proficiency_level: int = Field(default=2, ge=1, le=5)

    @model_validator(mode="before")
    @classmethod
    def accept_plain_skill_name(cls, value: object) -> object:
        """Allow either a plain skill string ('Python') or {'name': 'Python', 'proficiency_level': 3}."""
        if isinstance(value, str):
            return {"name": value, "proficiency_level": 2}
        return value

    @field_validator("name", mode="before")
    @classmethod
    def clean_skill_name(cls, value: object) -> object:
        return clean_text(value)


class OnboardingSubmitRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=150)
    education_level: EducationLevel
    field_of_study: str = Field(min_length=2, max_length=150)
    degree: str | None = Field(default=None, max_length=100)
    branch: str | None = Field(default=None, max_length=100)
    graduation_year: int = Field(ge=1980, le=2045)
    location: str | None = Field(default=None, max_length=120)
    skills: list[SkillInput] = Field(min_length=1, max_length=50)
    career_interests: list[str] = Field(min_length=1, max_length=20)
    target_career: str = Field(min_length=2, max_length=120)
    daily_learning_time: LearningTimeOption
    career_goal: str = Field(min_length=10, max_length=2000)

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

    @field_validator("skills")
    @classmethod
    def deduplicate_skills(cls, values: list[SkillInput]) -> list[SkillInput]:
        seen: dict[str, SkillInput] = {}
        for item in values:
            key = item.name.lower()
            if key not in seen:
                seen[key] = item
        if not seen:
            raise ValueError("Please provide at least one skill.")
        return list(seen.values())

    @field_validator("career_interests")
    @classmethod
    def clean_and_deduplicate_interests(cls, values: list[str]) -> list[str]:
        return clean_and_deduplicate_interests_list(values)

    @property
    def daily_learning_minutes(self) -> int:
        return LEARNING_TIME_TO_MINUTES[self.daily_learning_time]


class UserSkillResponse(BaseModel):
    skill_id: int
    name: str
    category: str | None = None
    is_custom: bool
    proficiency_level: int


class OnboardingProfileResponse(BaseModel):
    id: int
    user_id: int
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
    skills: list[UserSkillResponse]
    created_at: datetime
    updated_at: datetime


class OnboardingStatusResponse(BaseModel):
    onboarding_completed: bool
    profile: OnboardingProfileResponse | None = None


class OnboardingSubmitResponse(BaseModel):
    message: str
    profile: OnboardingProfileResponse