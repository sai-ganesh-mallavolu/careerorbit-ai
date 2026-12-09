from datetime import date, datetime, timedelta, timezone

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.core.logging import get_logger
from app.models.mission import DailyMission
from app.models.roadmap import Roadmap, RoadmapPhase, RoadmapTask, RoadmapWeek
from app.models.user import User
from app.schemas.career import SkillPriority
from app.schemas.mission import (
    DailyMissionItem,
    DailyMissionsResponse,
    DailyMissionsSummary,
    MissionCategory,
    MissionConnectionInfo,
    MissionFocusItem,
    MissionRegenerateResponse,
    MissionStreakInfo,
    MissionToggleResponse,
    StreakDayItem,
    UpcomingMissionItem,
)
from app.schemas.skill_gap import SkillGapAnalysisResponse, SkillGapItem
from app.services import roadmap_service, skill_gap_service
from app.services.onboarding_service import normalize_skill_name

logger = get_logger(__name__)

_DAY_LETTERS: tuple[str, ...] = ("M", "T", "W", "T", "F", "S", "S")


def _today_utc() -> date:
    return datetime.now(timezone.utc).date()


def _format_duration(minutes: int) -> str:
    return f"{minutes} min"


def _mission_budget(daily_learning_minutes: int) -> list[int]:
    """Return realistic per-mission duration slots (in minutes) matching daily availability."""
    if daily_learning_minutes <= 60:
        return [25, 20]
    if daily_learning_minutes <= 120:
        return [30, 35, 30]
    return [30, 45, 45, 30]


def _infer_category(text: str, order_index: int) -> MissionCategory:
    lowered = text.lower()
    if any(word in lowered for word in ("build", "implement", "deploy", "project", "feature", "create", "set up")):
        return "Build"
    if any(word in lowered for word in ("solve", "practice", "drill", "mock", "exercise", "query", "queries")):
        return "Practice"
    if any(word in lowered for word in ("review", "revise", "audit", "checklist", "self-review")):
        return "Review"
    if any(word in lowered for word in ("learn", "study", "understand", "fundamentals", "notes")):
        return "Learn"
    fallback: tuple[MissionCategory, ...] = ("Learn", "Practice", "Build", "Review")
    return fallback[(order_index - 1) % len(fallback)]


def _serialize_mission(mission: DailyMission) -> DailyMissionItem:
    return DailyMissionItem(
        id=mission.id,
        roadmap_task_id=mission.roadmap_task_id,
        mission_date=mission.mission_date,
        title=mission.title,
        description=mission.description,
        category=mission.category,  # type: ignore[arg-type]
        skill_name=mission.skill_name,
        priority=mission.priority,  # type: ignore[arg-type]
        duration_minutes=mission.duration_minutes,
        duration_label=_format_duration(mission.duration_minutes),
        order_index=mission.order_index,
        is_completed=mission.is_completed,
        completed_at=mission.completed_at,
    )


def _build_summary(
    mission_date: date,
    missions: list[DailyMission],
) -> DailyMissionsSummary:
    total_count = len(missions)
    completed_count = sum(1 for m in missions if m.is_completed)
    remaining_count = total_count - completed_count
    completion_pct = round((completed_count / total_count) * 100) if total_count > 0 else 0
    total_minutes = sum(m.duration_minutes for m in missions)
    completed_minutes = sum(m.duration_minutes for m in missions if m.is_completed)

    return DailyMissionsSummary(
        mission_date=mission_date,
        completed_count=completed_count,
        total_count=total_count,
        remaining_count=remaining_count,
        completion_percentage=completion_pct,
        completed_minutes=completed_minutes,
        total_minutes=total_minutes,
    )


def _compute_streak(
    db: Session,
    user_id: int,
    anchor_date: date,
) -> MissionStreakInfo:
    rows = db.execute(
        select(
            DailyMission.mission_date,
            func.count(DailyMission.id),
        )
        .where(
            DailyMission.user_id == user_id,
            DailyMission.is_completed.is_(True),
            DailyMission.mission_date <= anchor_date,
        )
        .group_by(DailyMission.mission_date)
        .order_by(DailyMission.mission_date.asc())
    ).all()

    completed_by_date: dict[date, int] = {row[0]: int(row[1]) for row in rows}
    completed_dates = sorted(completed_by_date.keys())
    completed_set = set(completed_dates)

    completed_today = anchor_date in completed_set

    # Current streak stays alive if user completed at least one mission today or yesterday
    current_streak = 0
    if completed_today:
        cursor = anchor_date
    elif (anchor_date - timedelta(days=1)) in completed_set:
        cursor = anchor_date - timedelta(days=1)
    else:
        cursor = None

    while cursor is not None and cursor in completed_set:
        current_streak += 1
        cursor -= timedelta(days=1)

    # Longest historical streak
    longest_streak = 0
    running = 0
    prev_day: date | None = None
    for day in completed_dates:
        if prev_day is not None and (day - prev_day).days == 1:
            running += 1
        else:
            running = 1
        longest_streak = max(longest_streak, running)
        prev_day = day

    # Last 7 days calendar strip ending on anchor_date
    last_7_days: list[StreakDayItem] = []
    for offset in range(6, -1, -1):
        day = anchor_date - timedelta(days=offset)
        count = completed_by_date.get(day, 0)
        last_7_days.append(
            StreakDayItem(
                date=day,
                day_label=_DAY_LETTERS[day.weekday()],
                has_completed_mission=count > 0,
                completed_count=count,
                is_today=(day == anchor_date),
            )
        )

    if current_streak == 0:
        summary_text = "Complete your first mission today to start a consistency streak."
    elif current_streak == 1:
        summary_text = "Great start — you have a 1-day streak going. Keep the momentum alive tomorrow."
    else:
        summary_text = (
            f"You have completed at least one mission every day for the last {current_streak} days."
        )

    return MissionStreakInfo(
        current_streak_days=current_streak,
        longest_streak_days=longest_streak,
        completed_today=completed_today,
        summary_text=summary_text,
        last_7_days=last_7_days,
    )


def _extract_uncompleted_roadmap_tasks(
    db: Session,
    user_id: int,
) -> list[tuple[RoadmapTask, str]]:
    """Return ordered list of (RoadmapTask, week_title) for incomplete tasks in the active roadmap."""
    roadmap = roadmap_service._load_active_roadmap_model(db, user_id)
    if roadmap is None:
        return []

    pending: list[tuple[RoadmapTask, str]] = []
    for phase in sorted(roadmap.phases, key=lambda p: p.phase_number):
        for week in sorted(phase.weeks, key=lambda w: w.week_number):
            for task in sorted(week.tasks, key=lambda t: t.order_index):
                if not task.is_completed:
                    pending.append((task, week.title))
    return pending


def _skill_priority_lookup(gap_analysis: SkillGapAnalysisResponse) -> dict[str, SkillPriority]:
    return {
        normalize_skill_name(item.name): item.priority
        for item in gap_analysis.skills
    }


def _build_gap_mission_spec(
    skill_item: SkillGapItem,
    order_index: int,
    duration_minutes: int,
) -> dict[str, object]:
    skill_name = skill_item.name
    if skill_item.status == "missing":
        category: MissionCategory = "Learn"
        title = f"Learn {skill_name} Fundamentals"
    elif order_index % 3 == 0:
        category = "Build"
        title = f"Build a Small {skill_name} Feature"
    else:
        category = "Practice"
        title = f"Practice {skill_name} Exercises"

    return {
        "roadmap_task_id": None,
        "title": title,
        "description": skill_item.action,
        "category": category,
        "skill_name": skill_name,
        "priority": skill_item.priority,
        "duration_minutes": duration_minutes,
        "order_index": order_index,
    }


def _generate_missions_for_date(
    db: Session,
    user: User,
    mission_date: date,
    gap_analysis: SkillGapAnalysisResponse,
    pending_roadmap_tasks: list[tuple[RoadmapTask, str]],
) -> list[DailyMission]:
    durations = _mission_budget(gap_analysis.summary.daily_learning_minutes)
    priority_map = _skill_priority_lookup(gap_analysis)

    open_gaps = [item for item in gap_analysis.skills if item.gap > 0]
    fallback_skills = open_gaps if open_gaps else gap_analysis.skills

    specs: list[dict[str, object]] = []

    # 1. Pull first from active roadmap's next incomplete tasks
    for idx, duration in enumerate(durations, start=1):
        if idx - 1 < len(pending_roadmap_tasks):
            task, week_title = pending_roadmap_tasks[idx - 1]
            skill_name = task.skill_name or gap_analysis.career.title
            priority: SkillPriority = priority_map.get(
                normalize_skill_name(skill_name),
                "High" if idx <= 2 else "Medium",
            )
            specs.append(
                {
                    "roadmap_task_id": task.id,
                    "title": task.title[:180],
                    "description": (
                        f"Part of your active roadmap ({week_title}). "
                        f"Focus on {skill_name} to advance your {gap_analysis.career.title} progress."
                    ),
                    "category": _infer_category(task.title, idx),
                    "skill_name": skill_name,
                    "priority": priority,
                    "duration_minutes": duration,
                    "order_index": idx,
                }
            )
        elif fallback_skills:
            skill_item = fallback_skills[(idx - 1) % len(fallback_skills)]
            specs.append(_build_gap_mission_spec(skill_item, idx, duration))

    created: list[DailyMission] = []
    for spec in specs:
        mission = DailyMission(
            user_id=user.id,
            roadmap_task_id=spec["roadmap_task_id"],  # type: ignore[arg-type]
            mission_date=mission_date,
            title=str(spec["title"]),
            description=str(spec["description"]),
            category=str(spec["category"]),
            skill_name=str(spec["skill_name"]),
            priority=str(spec["priority"]),
            duration_minutes=int(spec["duration_minutes"]),  # type: ignore[arg-type]
            order_index=int(spec["order_index"]),  # type: ignore[arg-type]
            is_completed=False,
            completed_at=None,
        )
        db.add(mission)
        created.append(mission)

    db.commit()
    for mission in created:
        db.refresh(mission)

    logger.info(
        "Generated daily missions",
        extra={
            "user_id": user.id,
            "mission_date": mission_date.isoformat(),
            "mission_count": len(created),
        },
    )
    return created


def _build_upcoming_preview(
    today_missions: list[DailyMission],
    pending_roadmap_tasks: list[tuple[RoadmapTask, str]],
    gap_analysis: SkillGapAnalysisResponse,
) -> list[UpcomingMissionItem]:
    used_task_ids = {
        m.roadmap_task_id for m in today_missions if m.roadmap_task_id is not None
    }
    remaining_roadmap = [
        (task, week_title)
        for task, week_title in pending_roadmap_tasks
        if task.id not in used_task_ids
    ]

    day_labels = ("Tomorrow", "Tomorrow", "Day 3")
    durations = (35, 30, 45)
    upcoming: list[UpcomingMissionItem] = []

    for idx, day_label in enumerate(day_labels):
        if idx < len(remaining_roadmap):
            task, _ = remaining_roadmap[idx]
            skill_name = task.skill_name or gap_analysis.career.title
            upcoming.append(
                UpcomingMissionItem(
                    day_label=day_label,
                    title=task.title[:180],
                    skill_name=skill_name,
                    category=_infer_category(task.title, idx + 1),
                    duration_minutes=durations[idx],
                    duration_label=_format_duration(durations[idx]),
                )
            )
        elif gap_analysis.skills:
            skill_item = gap_analysis.skills[idx % len(gap_analysis.skills)]
            category: MissionCategory = "Build" if idx == 2 else "Practice"
            title = (
                f"Build a {skill_item.name} Mini-Project"
                if category == "Build"
                else f"Deepen {skill_item.name} Skills"
            )
            upcoming.append(
                UpcomingMissionItem(
                    day_label=day_label,
                    title=title,
                    skill_name=skill_item.name,
                    category=category,
                    duration_minutes=durations[idx],
                    duration_label=_format_duration(durations[idx]),
                )
            )

    return upcoming


def _build_connection_info(
    gap_analysis: SkillGapAnalysisResponse,
) -> MissionConnectionInfo:
    focus_items: list[MissionFocusItem] = []

    open_gaps = [item for item in gap_analysis.skills if item.gap > 0]
    for item in open_gaps[:2]:
        reason = (
            "High-priority skill gap"
            if item.priority == "High"
            else f"{item.priority}-priority skill to strengthen"
        )
        focus_items.append(
            MissionFocusItem(
                skill_name=item.name,
                reason=reason,
                badge_label="Focus",
                priority=item.priority,
            )
        )

    focus_items.append(
        MissionFocusItem(
            skill_name="Projects",
            reason="Practical portfolio experience",
            badge_label="Build",
            priority="Medium",
        )
    )

    career_title = gap_analysis.career.title
    return MissionConnectionInfo(
        career_title=career_title,
        summary_text=(
            f"Today's missions are tailored to the highest-priority skills in your "
            f"{career_title} path."
        ),
        focus_items=focus_items,
    )


def _fetch_missions_for_date(
    db: Session,
    user_id: int,
    mission_date: date,
) -> list[DailyMission]:
    return list(
        db.scalars(
            select(DailyMission)
            .where(
                DailyMission.user_id == user_id,
                DailyMission.mission_date == mission_date,
            )
            .order_by(DailyMission.order_index.asc())
        ).all()
    )


def get_today_missions(
    db: Session,
    user: User,
    target_date: date | None = None,
) -> DailyMissionsResponse:
    """Return (and auto-generate if needed) the authenticated user's daily missions."""
    mission_date = target_date or _today_utc()
    gap_analysis = skill_gap_service.get_skill_gap_analysis(db=db, user=user)
    pending_roadmap_tasks = _extract_uncompleted_roadmap_tasks(db, user.id)

    missions = _fetch_missions_for_date(db, user.id, mission_date)
    if not missions:
        missions = _generate_missions_for_date(
            db=db,
            user=user,
            mission_date=mission_date,
            gap_analysis=gap_analysis,
            pending_roadmap_tasks=pending_roadmap_tasks,
        )

    return DailyMissionsResponse(
        summary=_build_summary(mission_date, missions),
        missions=[_serialize_mission(m) for m in missions],
        upcoming=_build_upcoming_preview(missions, pending_roadmap_tasks, gap_analysis),
        streak=_compute_streak(db, user.id, mission_date),
        connection=_build_connection_info(gap_analysis),
    )


def regenerate_today_missions(
    db: Session,
    user: User,
    target_date: date | None = None,
) -> MissionRegenerateResponse:
    """Replace today's missions with a fresh set synced to the latest roadmap and skill gaps."""
    mission_date = target_date or _today_utc()
    gap_analysis = skill_gap_service.get_skill_gap_analysis(db=db, user=user)
    pending_roadmap_tasks = _extract_uncompleted_roadmap_tasks(db, user.id)

    db.execute(
        delete(DailyMission).where(
            DailyMission.user_id == user.id,
            DailyMission.mission_date == mission_date,
        )
    )
    db.flush()

    missions = _generate_missions_for_date(
        db=db,
        user=user,
        mission_date=mission_date,
        gap_analysis=gap_analysis,
        pending_roadmap_tasks=pending_roadmap_tasks,
    )

    data = DailyMissionsResponse(
        summary=_build_summary(mission_date, missions),
        missions=[_serialize_mission(m) for m in missions],
        upcoming=_build_upcoming_preview(missions, pending_roadmap_tasks, gap_analysis),
        streak=_compute_streak(db, user.id, mission_date),
        connection=_build_connection_info(gap_analysis),
    )
    return MissionRegenerateResponse(
        message="Generated fresh daily missions for today.",
        data=data,
    )


def toggle_mission(
    db: Session,
    user: User,
    mission_id: int,
    is_completed: bool,
) -> MissionToggleResponse:
    """Toggle a daily mission's completion status, syncing linked active roadmap tasks and streak."""
    mission = db.scalar(
        select(DailyMission).where(
            DailyMission.id == mission_id,
            DailyMission.user_id == user.id,
        )
    )
    if mission is None:
        raise NotFoundError(
            message="Daily mission not found.",
            code="MISSION_NOT_FOUND",
        )

    now = datetime.now(timezone.utc)
    mission.is_completed = is_completed
    mission.completed_at = now if is_completed else None

    # Sync linked RoadmapTask if it belongs to the user's active roadmap
    if mission.roadmap_task_id is not None:
        linked_task = db.scalar(
            select(RoadmapTask)
            .join(RoadmapWeek, RoadmapTask.week_id == RoadmapWeek.id)
            .join(RoadmapPhase, RoadmapWeek.phase_id == RoadmapPhase.id)
            .join(Roadmap, RoadmapPhase.roadmap_id == Roadmap.id)
            .where(
                RoadmapTask.id == mission.roadmap_task_id,
                Roadmap.user_id == user.id,
                Roadmap.is_active.is_(True),
            )
        )
        if linked_task is not None:
            linked_task.is_completed = is_completed
            linked_task.completed_at = now if is_completed else None

    db.commit()
    db.refresh(mission)

    day_missions = _fetch_missions_for_date(db, user.id, mission.mission_date)
    summary = _build_summary(mission.mission_date, day_missions)
    streak = _compute_streak(db, user.id, mission.mission_date)

    action_text = "completed" if is_completed else "marked as incomplete"
    return MissionToggleResponse(
        message=f"Mission {action_text}.",
        mission=_serialize_mission(mission),
        summary=summary,
        streak=streak,
    )