import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

PhaseStatus = Literal["Completed", "Current", "Upcoming"]
WeekStatus = Literal["Completed", "In Progress", "Upcoming"]

_SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class RoadmapTaskResponse(BaseModel):
    id: int
    title: str
    skill_name: str | None = None
    order_index: int = Field(ge=1)
    is_completed: bool
    completed_at: datetime | None = None


class RoadmapWeekResponse(BaseModel):
    id: int
    week_number: int = Field(ge=1, le=52)
    week_label: str
    title: str
    description: str
    status: WeekStatus
    progress_percentage: int = Field(ge=0, le=100)
    completed_tasks_count: int = Field(ge=0)
    total_tasks_count: int = Field(ge=0)
    tasks: list[RoadmapTaskResponse]


class RoadmapPhaseResponse(BaseModel):
    id: int
    phase_number: int = Field(ge=1, le=10)
    number: str
    slug: str
    title: str
    weeks_label: str
    start_week: int = Field(ge=1, le=52)
    end_week: int = Field(ge=1, le=52)
    description: str
    status: PhaseStatus
    progress_percentage: int = Field(ge=0, le=100)
    completed_tasks_count: int = Field(ge=0)
    total_tasks_count: int = Field(ge=0)
    skills: list[str]
    milestones: list[str]
    weeks: list[RoadmapWeekResponse]


class RoadmapProjectMilestone(BaseModel):
    title: str
    description: str
    start_week: int = Field(ge=1, le=52)
    start_label: str
    duration_weeks: int = Field(ge=1, le=26)
    duration_label: str
    outcome: str


class RoadmapResponse(BaseModel):
    id: int
    career_role_id: int | None = None
    career_slug: str
    career_title: str
    title: str
    description: str
    total_weeks: int = Field(ge=1, le=52)
    total_phases: int = Field(ge=1)
    current_week: int = Field(ge=1, le=52)
    current_phase_number: int = Field(ge=1)
    overall_progress_percentage: int = Field(ge=0, le=100)
    completed_tasks_count: int = Field(ge=0)
    total_tasks_count: int = Field(ge=0)
    daily_learning_minutes: int = Field(ge=15, le=960)
    is_active: bool
    project: RoadmapProjectMilestone
    phases: list[RoadmapPhaseResponse]
    created_at: datetime
    updated_at: datetime


class RoadmapGenerateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    career_slug: str | None = Field(default=None, min_length=2, max_length=80)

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


class RoadmapGenerateResponse(BaseModel):
    message: str
    roadmap: RoadmapResponse


class RoadmapTaskToggleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_completed: bool


class RoadmapTaskToggleResponse(BaseModel):
    message: str
    task: RoadmapTaskResponse
    week_progress_percentage: int = Field(ge=0, le=100)
    phase_progress_percentage: int = Field(ge=0, le=100)
    overall_progress_percentage: int = Field(ge=0, le=100)
    current_week: int = Field(ge=1, le=52)