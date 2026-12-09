import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

SkillPriority = Literal["High", "Medium", "Low"]
SkillGapStatus = Literal["met", "partial", "missing"]
CareerReasonKind = Literal["strength", "opportunity", "growth"]

_SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class CareerSkillSnapshotItem(BaseModel):
    skill_id: int
    name: str
    category: str | None = None
    current_proficiency: int = Field(ge=0, le=5)
    required_proficiency: int = Field(ge=1, le=5)
    gap: int = Field(ge=0, le=5)
    priority: SkillPriority
    weight: int = Field(ge=1, le=5)
    status: SkillGapStatus
    readiness_percentage: int = Field(ge=0, le=100)


class CareerReasonItem(BaseModel):
    kind: CareerReasonKind
    title: str
    detail: str


class CareerRecommendationItem(BaseModel):
    id: int
    slug: str
    title: str
    category: str
    description: str
    demand_level: str
    typical_timeline: str
    min_months: int = Field(ge=1, le=36)
    max_months: int = Field(ge=1, le=36)
    match_percentage: int = Field(ge=0, le=100)
    skill_match_score: int = Field(ge=0, le=100)
    interest_match_score: int = Field(ge=0, le=100)
    is_target_career: bool
    matched_skills_count: int = Field(ge=0)
    total_required_skills: int = Field(ge=0)
    required_skills: list[str]
    skill_snapshot: list[CareerSkillSnapshotItem]
    reasons: list[CareerReasonItem]


class CurrentCareerGoalSummary(BaseModel):
    target_career: str
    matched_role_slug: str | None = None
    match_percentage: int | None = Field(default=None, ge=0, le=100)
    alignment_summary: str


class CareerRecommendationsResponse(BaseModel):
    current_goal: CurrentCareerGoalSummary
    recommendations: list[CareerRecommendationItem]
    total: int = Field(ge=0)


class CareerRoleCatalogItem(BaseModel):
    id: int
    slug: str
    title: str
    category: str
    description: str
    demand_level: str
    typical_timeline: str
    min_months: int = Field(ge=1, le=36)
    max_months: int = Field(ge=1, le=36)
    required_skills: list[str]


class CareerRoleCatalogResponse(BaseModel):
    roles: list[CareerRoleCatalogItem]
    total: int = Field(ge=0)


class SelectTargetCareerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    career_slug: str = Field(min_length=2, max_length=80)

    @field_validator("career_slug", mode="before")
    @classmethod
    def normalize_and_validate_slug(cls, value: object) -> object:
        if isinstance(value, str):
            normalized = value.strip().lower()
            if not _SLUG_PATTERN.match(normalized):
                raise ValueError(
                    "Career slug must contain only lowercase letters, numbers, and hyphens."
                )
            return normalized
        return value


class SelectTargetCareerResponse(BaseModel):
    message: str
    target_career: str
    selected_role: CareerRecommendationItem