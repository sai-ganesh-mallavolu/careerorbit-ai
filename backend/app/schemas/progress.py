from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.career import SkillGapStatus, SkillPriority
from app.schemas.mission import MissionStreakInfo
from app.schemas.roadmap import PhaseStatus

ActivitySource = Literal["mission", "roadmap_task"]
MilestoneStatus = Literal["Completed", "Current", "Upcoming"]


class OrbitScoreBreakdown(BaseModel):
    orbit_score: int = Field(ge=0, le=100)
    baseline_score: int = Field(ge=0, le=100)
    points_gained: int = Field(ge=0, le=100)
    skill_readiness_score: int = Field(ge=0, le=100)
    roadmap_progress_score: int = Field(ge=0, le=100)
    consistency_score: int = Field(ge=0, le=100)
    profile_completeness_score: int = Field(ge=0, le=100)


class ProgressOverviewSummary(BaseModel):
    career_title: str
    career_slug: str
    orbit_score: int = Field(ge=0, le=100)
    points_gained: int = Field(ge=0, le=100)
    roadmap_progress_percentage: int = Field(ge=0, le=100)
    mission_completion_percentage: int = Field(ge=0, le=100)
    completed_missions_count: int = Field(ge=0)
    total_missions_count: int = Field(ge=0)
    completed_roadmap_tasks_count: int = Field(ge=0)
    total_roadmap_tasks_count: int = Field(ge=0)
    ready_skills_count: int = Field(ge=0)
    total_skills_analyzed: int = Field(ge=0)
    current_streak_days: int = Field(ge=0)
    longest_streak_days: int = Field(ge=0)
    total_learning_minutes: int = Field(ge=0)


class WeeklyProgressPoint(BaseModel):
    week_number: int = Field(ge=1)
    week_label: str
    short_label: str
    progress_percentage: int = Field(ge=0, le=100)
    completed_tasks: int = Field(ge=0)
    total_tasks: int = Field(ge=0)


class RecentActivityItem(BaseModel):
    source: ActivitySource
    title: str
    detail: str
    completed_at: datetime
    relative_time: str


class JourneyMilestoneItem(BaseModel):
    number: str
    title: str
    description: str
    status: MilestoneStatus


class ProgressSkillItem(BaseModel):
    skill_id: int
    name: str
    category: str | None = None
    current_proficiency: int = Field(ge=0, le=5)
    required_proficiency: int = Field(ge=1, le=5)
    gap: int = Field(ge=0, le=5)
    readiness_percentage: int = Field(ge=0, le=100)
    priority: SkillPriority
    status: SkillGapStatus


class ProgressSkillsSection(BaseModel):
    overall_readiness_percentage: int = Field(ge=0, le=100)
    ready_skills_count: int = Field(ge=0)
    total_skills_count: int = Field(ge=0)
    strongest_skill: str | None = None
    priority_focus_skill: str | None = None
    skills: list[ProgressSkillItem]


class ProgressRoadmapPhaseItem(BaseModel):
    phase_number: int = Field(ge=1)
    number: str
    title: str
    weeks_label: str
    progress_percentage: int = Field(ge=0, le=100)
    status: PhaseStatus
    completed_tasks_count: int = Field(ge=0)
    total_tasks_count: int = Field(ge=0)


class ProgressRoadmapSection(BaseModel):
    has_active_roadmap: bool
    roadmap_title: str | None = None
    overall_progress_percentage: int = Field(ge=0, le=100)
    current_week: int | None = None
    total_weeks: int = Field(ge=0)
    current_phase_title: str | None = None
    phases: list[ProgressRoadmapPhaseItem]


class ProgressConsistencySection(BaseModel):
    streak: MissionStreakInfo
    mission_completion_percentage: int = Field(ge=0, le=100)
    completed_missions_count: int = Field(ge=0)
    total_missions_count: int = Field(ge=0)
    total_learning_minutes: int = Field(ge=0)


class ProgressAnalyticsResponse(BaseModel):
    overview: ProgressOverviewSummary
    score_breakdown: OrbitScoreBreakdown
    weekly_progress: list[WeeklyProgressPoint]
    recent_activity: list[RecentActivityItem]
    milestones: list[JourneyMilestoneItem]
    skills_tab: ProgressSkillsSection
    roadmap_tab: ProgressRoadmapSection
    consistency_tab: ProgressConsistencySection