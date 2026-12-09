from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.mission import DailyMission
from app.models.profile import UserProfile
from app.models.roadmap import Roadmap, RoadmapPhase, RoadmapTask, RoadmapWeek
from app.models.user import User
from app.schemas.progress import (
    JourneyMilestoneItem,
    MilestoneStatus,
    OrbitScoreBreakdown,
    ProgressAnalyticsResponse,
    ProgressConsistencySection,
    ProgressOverviewSummary,
    ProgressRoadmapPhaseItem,
    ProgressRoadmapSection,
    ProgressSkillItem,
    ProgressSkillsSection,
    RecentActivityItem,
    WeeklyProgressPoint,
)
from app.schemas.roadmap import RoadmapResponse
from app.services import career_service, mission_service, roadmap_service, skill_gap_service
from app.services.onboarding_service import fetch_user_skills


def _calculate_profile_completeness(profile: UserProfile, skills_count: int) -> int:
    """Compute 0-100 profile completeness from populated profile fields and skills."""
    checks = [
        bool(profile.full_name and profile.full_name.strip()),
        bool(profile.education_level and profile.education_level.strip()),
        bool(profile.field_of_study and profile.field_of_study.strip()),
        profile.graduation_year is not None,
        skills_count > 0,
        bool(profile.career_interests),
        bool(profile.target_career and profile.target_career.strip()),
        bool(profile.daily_learning_time and profile.daily_learning_time.strip()),
        bool(profile.career_goal and profile.career_goal.strip()),
    ]
    return round((sum(checks) / len(checks)) * 100)


def _format_relative_time(completed_at: datetime, now: datetime) -> str:
    """Format a UTC timestamp into a concise human-readable relative label."""
    if completed_at.tzinfo is None:
        completed_at = completed_at.replace(tzinfo=timezone.utc)
    delta_days = (now.date() - completed_at.astimezone(timezone.utc).date()).days
    if delta_days <= 0:
        return "Today"
    if delta_days == 1:
        return "Yesterday"
    return f"{delta_days} days ago"


def _compute_orbit_score(
    skill_readiness_score: int,
    roadmap_progress_score: int,
    mission_completion_pct: int,
    current_streak_days: int,
    profile_completeness_score: int,
) -> OrbitScoreBreakdown:
    """Compute weighted Career Orbit Score (0-100) and points gained from active execution."""
    streak_component = min(current_streak_days / 7.0, 1.0) * 100.0
    consistency_score = round((mission_completion_pct * 0.60) + (streak_component * 0.40))

    orbit_score = round(
        (skill_readiness_score * 0.45)
        + (roadmap_progress_score * 0.25)
        + (consistency_score * 0.20)
        + (profile_completeness_score * 0.10)
    )
    baseline_score = round(
        (skill_readiness_score * 0.45) + (profile_completeness_score * 0.10)
    )
    points_gained = max(orbit_score - baseline_score, 0)

    return OrbitScoreBreakdown(
        orbit_score=min(max(orbit_score, 0), 100),
        baseline_score=min(max(baseline_score, 0), 100),
        points_gained=min(points_gained, 100),
        skill_readiness_score=skill_readiness_score,
        roadmap_progress_score=roadmap_progress_score,
        consistency_score=consistency_score,
        profile_completeness_score=profile_completeness_score,
    )


def _build_weekly_progress(roadmap: RoadmapResponse | None) -> list[WeeklyProgressPoint]:
    """Return up to 6 roadmap weeks centered around the user's current week."""
    if roadmap is None:
        return []

    all_weeks: list[WeeklyProgressPoint] = []
    for phase in roadmap.phases:
        for week in phase.weeks:
            all_weeks.append(
                WeeklyProgressPoint(
                    week_number=week.week_number,
                    week_label=week.week_label,
                    short_label=f"W{week.week_number}",
                    progress_percentage=week.progress_percentage,
                    completed_tasks=week.completed_tasks_count,
                    total_tasks=week.total_tasks_count,
                )
            )

    if len(all_weeks) <= 6:
        return all_weeks

    # Show a 6-week window ending just after current_week
    end_index = min(max(roadmap.current_week + 1, 6), len(all_weeks))
    start_index = max(end_index - 6, 0)
    return all_weeks[start_index:end_index]


def _build_recent_activity(
    db: Session,
    user_id: int,
    now: datetime,
) -> list[RecentActivityItem]:
    """Merge recent completed daily missions and active roadmap tasks without duplicates."""
    recent_missions = list(
        db.scalars(
            select(DailyMission)
            .where(
                DailyMission.user_id == user_id,
                DailyMission.is_completed.is_(True),
                DailyMission.completed_at.is_not(None),
            )
            .order_by(DailyMission.completed_at.desc())
            .limit(10)
        ).all()
    )

    recent_tasks = list(
        db.scalars(
            select(RoadmapTask)
            .join(RoadmapWeek, RoadmapTask.week_id == RoadmapWeek.id)
            .join(RoadmapPhase, RoadmapWeek.phase_id == RoadmapPhase.id)
            .join(Roadmap, RoadmapPhase.roadmap_id == Roadmap.id)
            .where(
                Roadmap.user_id == user_id,
                Roadmap.is_active.is_(True),
                RoadmapTask.is_completed.is_(True),
                RoadmapTask.completed_at.is_not(None),
            )
            .order_by(RoadmapTask.completed_at.desc())
            .limit(10)
        ).all()
    )

    synced_task_ids = {
        m.roadmap_task_id for m in recent_missions if m.roadmap_task_id is not None
    }

    combined: list[RecentActivityItem] = []
    for mission in recent_missions:
        assert mission.completed_at is not None
        combined.append(
            RecentActivityItem(
                source="mission",
                title=mission.title,
                detail=f"{mission.skill_name} • {mission.category}",
                completed_at=mission.completed_at,
                relative_time=_format_relative_time(mission.completed_at, now),
            )
        )

    for task in recent_tasks:
        if task.id in synced_task_ids:
            continue
        assert task.completed_at is not None
        skill_label = task.skill_name or "Roadmap"
        combined.append(
            RecentActivityItem(
                source="roadmap_task",
                title=task.title,
                detail=f"{skill_label} • Roadmap",
                completed_at=task.completed_at,
                relative_time=_format_relative_time(task.completed_at, now),
            )
        )

    combined.sort(key=lambda item: item.completed_at, reverse=True)
    return combined[:6]


def _build_milestones(
    career_title: str,
    roadmap: RoadmapResponse | None,
) -> list[JourneyMilestoneItem]:
    if roadmap is None:
        roadmap_status: MilestoneStatus = "Upcoming"
        roadmap_desc = f"Generate your personalized {career_title} roadmap to begin structured weekly learning."
        project_status: MilestoneStatus = "Upcoming"
        project_desc = "Build and document your portfolio capstone project in Phase 3."
    else:
        if roadmap.overall_progress_percentage == 100:
            roadmap_status = "Completed"
            roadmap_desc = f"Completed all {roadmap.total_weeks} weeks of your {career_title} roadmap."
        else:
            roadmap_status = "Current"
            roadmap_desc = (
                f"Your {roadmap.total_weeks}-week {career_title} roadmap is "
                f"{roadmap.overall_progress_percentage}% complete (Week {roadmap.current_week})."
            )

        phase_3 = next((p for p in roadmap.phases if p.phase_number == 3), None)
        if phase_3 is not None and phase_3.status == "Completed":
            project_status = "Completed"
        elif phase_3 is not None and phase_3.status == "Current":
            project_status = "Current"
        else:
            project_status = "Upcoming"
        project_desc = f"{roadmap.project.title} (starts {roadmap.project.start_label})."

    return [
        JourneyMilestoneItem(
            number="01",
            title="Career Goal Selected",
            description=f"{career_title} selected as your target career.",
            status="Completed",
        ),
        JourneyMilestoneItem(
            number="02",
            title="Skill Gap Identified",
            description="Priority technical and professional skill gaps have been mapped.",
            status="Completed",
        ),
        JourneyMilestoneItem(
            number="03",
            title="Roadmap Started",
            description=roadmap_desc,
            status=roadmap_status,
        ),
        JourneyMilestoneItem(
            number="04",
            title="First Portfolio Project",
            description=project_desc,
            status=project_status,
        ),
    ]


def get_progress_analytics(
    db: Session,
    user: User,
) -> ProgressAnalyticsResponse:
    """Aggregate live Orbit Score, skill growth, roadmap progress, and consistency analytics."""
    profile = career_service._get_required_profile(db, user.id)
    user_skills = fetch_user_skills(db, user.id)
    profile_completeness = _calculate_profile_completeness(profile, len(user_skills))

    gap_analysis = skill_gap_service.get_skill_gap_analysis(db=db, user=user)

    roadmap_model = roadmap_service._load_active_roadmap_model(db, user.id)
    roadmap: RoadmapResponse | None = (
        roadmap_service._serialize_roadmap(roadmap_model)
        if roadmap_model is not None
        else None
    )

    now = datetime.now(timezone.utc)
    today = now.date()
    streak = mission_service._compute_streak(db, user.id, today)

    # Aggregate historical mission counts and completed learning minutes
    total_missions_count = int(
        db.scalar(
            select(func.count(DailyMission.id)).where(DailyMission.user_id == user.id)
        )
        or 0
    )
    completed_missions_count = int(
        db.scalar(
            select(func.count(DailyMission.id)).where(
                DailyMission.user_id == user.id,
                DailyMission.is_completed.is_(True),
            )
        )
        or 0
    )
    total_learning_minutes = int(
        db.scalar(
            select(func.coalesce(func.sum(DailyMission.duration_minutes), 0)).where(
                DailyMission.user_id == user.id,
                DailyMission.is_completed.is_(True),
            )
        )
        or 0
    )

    mission_completion_pct = (
        round((completed_missions_count / total_missions_count) * 100)
        if total_missions_count > 0
        else 0
    )

    roadmap_progress_pct = roadmap.overall_progress_percentage if roadmap is not None else 0
    completed_roadmap_tasks = roadmap.completed_tasks_count if roadmap is not None else 0
    total_roadmap_tasks = roadmap.total_tasks_count if roadmap is not None else 0

    score_breakdown = _compute_orbit_score(
        skill_readiness_score=gap_analysis.summary.overall_readiness_percentage,
        roadmap_progress_score=roadmap_progress_pct,
        mission_completion_pct=mission_completion_pct,
        current_streak_days=streak.current_streak_days,
        profile_completeness_score=profile_completeness,
    )

    overview = ProgressOverviewSummary(
        career_title=gap_analysis.career.title,
        career_slug=gap_analysis.career.slug,
        orbit_score=score_breakdown.orbit_score,
        points_gained=score_breakdown.points_gained,
        roadmap_progress_percentage=roadmap_progress_pct,
        mission_completion_percentage=mission_completion_pct,
        completed_missions_count=completed_missions_count,
        total_missions_count=total_missions_count,
        completed_roadmap_tasks_count=completed_roadmap_tasks,
        total_roadmap_tasks_count=total_roadmap_tasks,
        ready_skills_count=gap_analysis.summary.ready_skills_count,
        total_skills_analyzed=gap_analysis.summary.skills_analyzed,
        current_streak_days=streak.current_streak_days,
        longest_streak_days=streak.longest_streak_days,
        total_learning_minutes=total_learning_minutes,
    )

    # Skills tab
    skill_items = [
        ProgressSkillItem(
            skill_id=item.skill_id,
            name=item.name,
            category=item.category,
            current_proficiency=item.current_proficiency,
            required_proficiency=item.required_proficiency,
            gap=item.gap,
            readiness_percentage=item.readiness_percentage,
            priority=item.priority,
            status=item.status,
        )
        for item in gap_analysis.skills
    ]

    practiced_skills = [s for s in skill_items if s.current_proficiency > 0]
    strongest_skill: str | None = None
    if practiced_skills:
        best = max(
            practiced_skills,
            key=lambda s: (s.readiness_percentage, s.current_proficiency, -s.gap),
        )
        strongest_skill = best.name

    priority_focus_skill = (
        gap_analysis.priority_focus[0].name if gap_analysis.priority_focus else None
    )

    skills_tab = ProgressSkillsSection(
        overall_readiness_percentage=gap_analysis.summary.overall_readiness_percentage,
        ready_skills_count=gap_analysis.summary.ready_skills_count,
        total_skills_count=gap_analysis.summary.skills_analyzed,
        strongest_skill=strongest_skill,
        priority_focus_skill=priority_focus_skill,
        skills=skill_items,
    )

    # Roadmap tab
    if roadmap is not None:
        current_phase = next(
            (p for p in roadmap.phases if p.phase_number == roadmap.current_phase_number),
            None,
        )
        roadmap_tab = ProgressRoadmapSection(
            has_active_roadmap=True,
            roadmap_title=roadmap.title,
            overall_progress_percentage=roadmap.overall_progress_percentage,
            current_week=roadmap.current_week,
            total_weeks=roadmap.total_weeks,
            current_phase_title=current_phase.title if current_phase is not None else None,
            phases=[
                ProgressRoadmapPhaseItem(
                    phase_number=p.phase_number,
                    number=p.number,
                    title=p.title,
                    weeks_label=p.weeks_label,
                    progress_percentage=p.progress_percentage,
                    status=p.status,
                    completed_tasks_count=p.completed_tasks_count,
                    total_tasks_count=p.total_tasks_count,
                )
                for p in roadmap.phases
            ],
        )
    else:
        roadmap_tab = ProgressRoadmapSection(
            has_active_roadmap=False,
            roadmap_title=None,
            overall_progress_percentage=0,
            current_week=None,
            total_weeks=0,
            current_phase_title=None,
            phases=[],
        )

    consistency_tab = ProgressConsistencySection(
        streak=streak,
        mission_completion_percentage=mission_completion_pct,
        completed_missions_count=completed_missions_count,
        total_missions_count=total_missions_count,
        total_learning_minutes=total_learning_minutes,
    )

    return ProgressAnalyticsResponse(
        overview=overview,
        score_breakdown=score_breakdown,
        weekly_progress=_build_weekly_progress(roadmap),
        recent_activity=_build_recent_activity(db, user.id, now),
        milestones=_build_milestones(gap_analysis.career.title, roadmap),
        skills_tab=skills_tab,
        roadmap_tab=roadmap_tab,
        consistency_tab=consistency_tab,
    )