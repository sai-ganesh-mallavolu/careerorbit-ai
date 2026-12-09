import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.career import SkillPriority

ScenarioId = Literal["current", "steady", "focused"]

_SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class CareerTwinScenario(BaseModel):
    id: ScenarioId
    title: str
    subtitle: str
    projected_score: int = Field(ge=0, le=100)
    score_delta: int = Field(ge=0, le=100)
    improvement_label: str
    timeline_weeks: int = Field(ge=0, le=52)
    timeline_label: str
    description: str
    assumptions: list[str]
    projected_skill_readiness: int = Field(ge=0, le=100)
    projected_roadmap_progress: int = Field(ge=0, le=100)
    projected_consistency_score: int = Field(ge=0, le=100)


class CareerTwinSkillProjection(BaseModel):
    skill_id: int
    name: str
    priority: SkillPriority
    current_level: int = Field(ge=0, le=5)
    required_level: int = Field(ge=1, le=5)
    steady_level: int = Field(ge=0, le=5)
    focused_level: int = Field(ge=0, le=5)
    steady_delta: int = Field(ge=0, le=5)
    focused_delta: int = Field(ge=0, le=5)


class CareerTwinGrowthFactor(BaseModel):
    number: str
    title: str
    weight_percentage: int = Field(ge=0, le=100)
    current_score: int = Field(ge=0, le=100)
    description: str


class CareerTwinResponse(BaseModel):
    career_slug: str
    career_title: str
    current_score: int = Field(ge=0, le=100)
    daily_learning_time: str
    daily_learning_minutes: int = Field(ge=15, le=960)
    default_scenario_id: ScenarioId = "steady"
    scenarios: list[CareerTwinScenario]
    skill_projections: list[CareerTwinSkillProjection]
    growth_factors: list[CareerTwinGrowthFactor]
    disclaimer: str


class CareerTwinSimulateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    career_slug: str | None = Field(default=None, min_length=2, max_length=80)
    daily_learning_minutes: int = Field(default=90, ge=15, le=480)
    horizon_weeks: int = Field(default=12, ge=1, le=52)
    consistency_percentage: int = Field(default=80, ge=0, le=100)

    @field_validator("career_slug", mode="before")
    @classmethod
    def normalize_and_validate_slug(cls, value: object) -> object:
        if value is None:
            return None
        if isinstance(value, str):
            normalized = value.strip().lower()
            if not normalized:
                return None
            if not _SLUG_PATTERN.match(normalized):
                raise ValueError(
                    "Career slug must contain only lowercase letters, numbers, and hyphens."
                )
            return normalized
        return value


class CustomSkillProjectionItem(BaseModel):
    skill_id: int
    name: str
    priority: SkillPriority
    current_level: int = Field(ge=0, le=5)
    required_level: int = Field(ge=1, le=5)
    projected_level: int = Field(ge=0, le=5)
    level_delta: int = Field(ge=0, le=5)


class CareerTwinSimulateResponse(BaseModel):
    career_slug: str
    career_title: str
    current_score: int = Field(ge=0, le=100)
    projected_score: int = Field(ge=0, le=100)
    score_delta: int = Field(ge=0, le=100)
    improvement_label: str
    horizon_weeks: int = Field(ge=1, le=52)
    timeline_label: str
    daily_learning_minutes: int = Field(ge=15, le=480)
    consistency_percentage: int = Field(ge=0, le=100)
    projected_skill_readiness: int = Field(ge=0, le=100)
    projected_roadmap_progress: int = Field(ge=0, le=100)
    projected_consistency_score: int = Field(ge=0, le=100)
    assumptions: list[str]
    skill_projections: list[CustomSkillProjectionItem]
    disclaimer: str