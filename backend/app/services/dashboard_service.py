from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.dashboard import (
    DashboardCareerGoalCard,
    DashboardMissionsCard,
    DashboardOrbitMetric,
    DashboardOrbitScoreCard,
    DashboardResponse,
    DashboardSkillGapItem,
    DashboardSkillGapOverview,
    DashboardUserSummary,
)
from app.services import (
    career_service,
    mission_service,
    progress_service,
    skill_gap_service,
)


def _orbit_status_copy(
    orbit_score: int,
    priority_focus_skill: str | None,
) -> tuple[str, str]:
    """Return a concise (status_label, status_tip) pair for the Dashboard Orbit Score card."""
    focus_phrase = (
        f"Focus on {priority_focus_skill} next."
        if priority_focus_skill
        else "Maintain your daily consistency and portfolio momentum."
    )

    if orbit_score >= 85:
        return (
            "Career ready",
            "Strong readiness across skills, roadmap, and consistency. Keep polishing projects.",
        )
    if orbit_score >= 65:
        return ("Strong momentum", focus_phrase)
    if orbit_score >= 40:
        return ("Good progress", focus_phrase)
    return (
        "Getting started",
        "Complete your daily missions and follow your roadmap to build momentum.",
    )


def get_dashboard_overview(
    db: Session,
    user: User,
) -> DashboardResponse:
    """Aggregate live user profile, Orbit Score, career goal, skill gaps, missions, and journey."""
    profile = career_service._get_required_profile(db, user.id)

    # Ensure today's missions exist before computing live progress analytics
    missions_data = mission_service.get_today_missions(db=db, user=user)
    progress = progress_service.get_progress_analytics(db=db, user=user)
    gap_analysis = skill_gap_service.get_skill_gap_analysis(db=db, user=user)

    full_name = (profile.full_name or "").strip() or "Learner"
    first_name = full_name.split()[0]
    avatar_initial = first_name[0].upper()
    today_date = datetime.now(timezone.utc).date()

    user_summary = DashboardUserSummary(
        full_name=full_name,
        first_name=first_name,
        avatar_initial=avatar_initial,
        today_date=today_date,
    )

    breakdown = progress.score_breakdown
    status_label, status_tip = _orbit_status_copy(
        orbit_score=breakdown.orbit_score,
        priority_focus_skill=progress.skills_tab.priority_focus_skill,
    )

    orbit_score_card = DashboardOrbitScoreCard(
        orbit_score=breakdown.orbit_score,
        points_gained=breakdown.points_gained,
        status_label=status_label,
        status_tip=status_tip,
        metrics=[
            DashboardOrbitMetric(
                label="Skill Readiness",
                value=breakdown.skill_readiness_score,
            ),
            DashboardOrbitMetric(
                label="Roadmap Progress",
                value=breakdown.roadmap_progress_score,
            ),
            DashboardOrbitMetric(
                label="Daily Consistency",
                value=breakdown.consistency_score,
            ),
            DashboardOrbitMetric(
                label="Profile Completeness",
                value=breakdown.profile_completeness_score,
            ),
        ],
    )

    roadmap_tab = progress.roadmap_tab
    if roadmap_tab.has_active_roadmap and roadmap_tab.current_week is not None:
        weeks_remaining = (
            0
            if roadmap_tab.overall_progress_percentage == 100
            else max(roadmap_tab.total_weeks - roadmap_tab.current_week, 0)
        )
    else:
        weeks_remaining = 0

    career_goal_card = DashboardCareerGoalCard(
        career_slug=gap_analysis.career.slug,
        career_title=gap_analysis.career.title,
        career_category=getattr(gap_analysis.career, "category", None),
        has_active_roadmap=roadmap_tab.has_active_roadmap,
        roadmap_progress_percentage=roadmap_tab.overall_progress_percentage,
        current_week=roadmap_tab.current_week,
        total_weeks=roadmap_tab.total_weeks,
        weeks_remaining=weeks_remaining,
        current_phase_title=roadmap_tab.current_phase_title,
    )

    # Top 4 skills for the dashboard overview: open gaps first, padded with analyzed skills
    open_gaps = [item for item in gap_analysis.skills if item.gap > 0]
    ready_skills = [item for item in gap_analysis.skills if item.gap == 0]
    top_skills = (open_gaps + ready_skills)[:4]

    skill_gap_overview = DashboardSkillGapOverview(
        overall_readiness_percentage=gap_analysis.summary.overall_readiness_percentage,
        open_gaps_count=len(open_gaps),
        skills=[
            DashboardSkillGapItem(
                skill_id=item.skill_id,
                name=item.name,
                current_proficiency=item.current_proficiency,
                required_proficiency=item.required_proficiency,
                readiness_percentage=item.readiness_percentage,
                priority=item.priority,
                status=item.status,
            )
            for item in top_skills
        ],
    )

    missions_card = DashboardMissionsCard(
        current_streak_days=missions_data.streak.current_streak_days,
        summary=missions_data.summary,
        missions=missions_data.missions,
    )

    return DashboardResponse(
        user=user_summary,
        orbit_score=orbit_score_card,
        career_goal=career_goal_card,
        skill_gap_overview=skill_gap_overview,
        missions_card=missions_card,
        journey_steps=progress.milestones,
    )