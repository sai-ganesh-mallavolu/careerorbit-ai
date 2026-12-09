from pydantic import BaseModel, Field

from app.schemas.career import SkillGapStatus, SkillPriority


class SkillGapCareerContext(BaseModel):
    career_role_id: int
    slug: str
    title: str
    category: str
    demand_level: str
    typical_timeline: str
    is_target_career: bool
    is_fallback_match: bool
    user_target_career: str
    context_note: str


class SkillGapSummary(BaseModel):
    overall_readiness_percentage: int = Field(ge=0, le=100)
    skills_analyzed: int = Field(ge=0)
    ready_skills_count: int = Field(ge=0)
    partial_skills_count: int = Field(ge=0)
    missing_skills_count: int = Field(ge=0)
    priority_gaps_count: int = Field(ge=0)
    total_gap_levels: int = Field(ge=0)
    estimated_total_hours: int = Field(ge=0)
    estimated_weeks_to_close: int = Field(ge=0)
    daily_learning_time: str
    daily_learning_minutes: int = Field(ge=15, le=960)


class SkillGapItem(BaseModel):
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
    estimated_hours: int = Field(ge=0)
    action: str


class SkillGapAnalysisResponse(BaseModel):
    career: SkillGapCareerContext
    summary: SkillGapSummary
    applied_priority_filter: SkillPriority | None = None
    skills: list[SkillGapItem]
    priority_focus: list[SkillGapItem]