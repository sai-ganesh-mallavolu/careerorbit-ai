from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.career import SkillPriority

MissionCategory = Literal["Learn", "Practice", "Build", "Review"]
MissionFocusBadge = Literal["Focus", "Build", "Core"]


class DailyMissionItem(BaseModel):
    id: int
    roadmap_task_id: int | None = None
    mission_date: date
    title: str
    description: str
    category: MissionCategory
    skill_name: str
    priority: SkillPriority
    duration_minutes: int = Field(ge=5, le=240)
    duration_label: str
    order_index: int = Field(ge=1)
    is_completed: bool
    completed_at: datetime | None = None


class DailyMissionsSummary(BaseModel):
    mission_date: date
    completed_count: int = Field(ge=0)
    total_count: int = Field(ge=0)
    remaining_count: int = Field(ge=0)
    completion_percentage: int = Field(ge=0, le=100)
    completed_minutes: int = Field(ge=0)
    total_minutes: int = Field(ge=0)


class StreakDayItem(BaseModel):
    date: date
    day_label: str
    has_completed_mission: bool
    completed_count: int = Field(ge=0)
    is_today: bool


class MissionStreakInfo(BaseModel):
    current_streak_days: int = Field(ge=0)
    longest_streak_days: int = Field(ge=0)
    completed_today: bool
    summary_text: str
    last_7_days: list[StreakDayItem]


class UpcomingMissionItem(BaseModel):
    day_label: str
    title: str
    skill_name: str
    category: MissionCategory
    duration_minutes: int = Field(ge=5, le=240)
    duration_label: str


class MissionFocusItem(BaseModel):
    skill_name: str
    reason: str
    badge_label: MissionFocusBadge
    priority: SkillPriority


class MissionConnectionInfo(BaseModel):
    career_title: str
    summary_text: str
    focus_items: list[MissionFocusItem]


class DailyMissionsResponse(BaseModel):
    summary: DailyMissionsSummary
    missions: list[DailyMissionItem]
    upcoming: list[UpcomingMissionItem]
    streak: MissionStreakInfo
    connection: MissionConnectionInfo


class MissionToggleRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_completed: bool


class MissionToggleResponse(BaseModel):
    message: str
    mission: DailyMissionItem
    summary: DailyMissionsSummary
    streak: MissionStreakInfo


class MissionRegenerateResponse(BaseModel):
    message: str
    data: DailyMissionsResponse