from datetime import date

from pydantic import BaseModel, Field

from app.schemas.career import SkillGapStatus, SkillPriority
from app.schemas.mission import DailyMissionItem, DailyMissionsSummary
from app.schemas.progress import JourneyMilestoneItem


class DashboardUserSummary(BaseModel):
    full_name: str
    first_name: str
    avatar_initial: str
    today_date: date


class DashboardOrbitMetric(BaseModel):
    label: str
    value: int = Field(ge=0, le=100)


class DashboardOrbitScoreCard(BaseModel):
    orbit_score: int = Field(ge=0, le=100)
    points_gained: int = Field(ge=0, le=100)
    status_label: str
    status_tip: str
    metrics: list[DashboardOrbitMetric]


class DashboardCareerGoalCard(BaseModel):
    career_slug: str
    career_title: str
    career_category: str | None = None
    has_active_roadmap: bool
    roadmap_progress_percentage: int = Field(ge=0, le=100)
    current_week: int | None = None
    total_weeks: int = Field(ge=0)
    weeks_remaining: int = Field(ge=0)
    current_phase_title: str | None = None


class DashboardSkillGapItem(BaseModel):
    skill_id: int
    name: str
    current_proficiency: int = Field(ge=0, le=5)
    required_proficiency: int = Field(ge=1, le=5)
    readiness_percentage: int = Field(ge=0, le=100)
    priority: SkillPriority
    status: SkillGapStatus


class DashboardSkillGapOverview(BaseModel):
    overall_readiness_percentage: int = Field(ge=0, le=100)
    open_gaps_count: int = Field(ge=0)
    skills: list[DashboardSkillGapItem]


class DashboardMissionsCard(BaseModel):
    current_streak_days: int = Field(ge=0)
    summary: DailyMissionsSummary
    missions: list[DailyMissionItem]


class DashboardResponse(BaseModel):
    user: DashboardUserSummary
    orbit_score: DashboardOrbitScoreCard
    career_goal: DashboardCareerGoalCard
    skill_gap_overview: DashboardSkillGapOverview
    missions_card: DashboardMissionsCard
    journey_steps: list[JourneyMilestoneItem]