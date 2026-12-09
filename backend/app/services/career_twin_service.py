from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.career_twin import (
    CareerTwinGrowthFactor,
    CareerTwinResponse,
    CareerTwinScenario,
    CareerTwinSimulateRequest,
    CareerTwinSimulateResponse,
    CareerTwinSkillProjection,
    CustomSkillProjectionItem,
)
from app.schemas.skill_gap import SkillGapItem
from app.services import progress_service, skill_gap_service

CAREER_TWIN_DISCLAIMER = (
    "Career Twin is a planning and progress simulation based on your current profile, "
    "skill gaps, roadmap, and learning consistency — it is not a hiring guarantee or "
    "employment prediction."
)

_PRIORITY_RANK: dict[str, int] = {
    "High": 0,
    "Medium": 1,
    "Low": 2,
}

# Estimated focused study hours needed to advance 1 proficiency level
_HOURS_PER_SKILL_LEVEL = 18.0


def _format_weeks_label(weeks: int) -> str:
    if weeks <= 0:
        return "Today"
    return "1 week" if weeks == 1 else f"{weeks} weeks"


def _compute_weighted_orbit_score(
    skill_readiness: int,
    roadmap_progress: int,
    consistency_score: int,
    profile_completeness: int,
) -> int:
    raw = round(
        (skill_readiness * 0.45)
        + (roadmap_progress * 0.25)
        + (consistency_score * 0.20)
        + (profile_completeness * 0.10)
    )
    return min(max(raw, 0), 100)


def _project_skill_levels(
    skills: list[SkillGapItem],
    daily_learning_minutes: int,
    horizon_weeks: int,
    consistency_percentage: int,
    allow_stretch_beyond_required: bool = False,
) -> tuple[dict[int, int], int]:
    """Distribute effective study hours across priority skill gaps and return (levels_by_id, readiness_pct)."""
    levels: dict[int, int] = {
        item.skill_id: item.current_proficiency for item in skills
    }
    if not skills or horizon_weeks <= 0 or consistency_percentage <= 0:
        readiness = _calculate_skill_readiness(skills, levels)
        return levels, readiness

    effective_hours = (
        daily_learning_minutes * 7 * horizon_weeks * (consistency_percentage / 100.0)
    ) / 60.0
    level_budget = int(effective_hours // _HOURS_PER_SKILL_LEVEL)

    ordered_skills = sorted(
        skills,
        key=lambda s: (_PRIORITY_RANK.get(s.priority, 2), -s.gap, s.name.lower()),
    )

    # Pass 1: Close open gaps up to required_proficiency in priority order
    while level_budget > 0:
        progressed = False
        for item in ordered_skills:
            if level_budget <= 0:
                break
            if levels[item.skill_id] < item.required_proficiency:
                levels[item.skill_id] += 1
                level_budget -= 1
                progressed = True
        if not progressed:
            break

    # Pass 2: For focused scenarios, optionally stretch remaining budget up to level 5
    if allow_stretch_beyond_required and level_budget > 0:
        while level_budget > 0:
            progressed = False
            for item in ordered_skills:
                if level_budget <= 0:
                    break
                if levels[item.skill_id] < 5:
                    levels[item.skill_id] += 1
                    level_budget -= 1
                    progressed = True
            if not progressed:
                break

    readiness = _calculate_skill_readiness(skills, levels)
    return levels, readiness


def _calculate_skill_readiness(
    skills: list[SkillGapItem],
    levels: dict[int, int],
) -> int:
    if not skills:
        return 0
    total_ratio = sum(
        min(levels[item.skill_id] / item.required_proficiency, 1.0)
        for item in skills
    )
    return min(max(round((total_ratio / len(skills)) * 100), 0), 100)


def _project_roadmap_progress(
    current_roadmap_progress: int,
    roadmap_total_weeks: int,
    horizon_weeks: int,
    consistency_percentage: int,
) -> int:
    base_weeks = roadmap_total_weeks if roadmap_total_weeks > 0 else 12
    effective_weeks = horizon_weeks * (consistency_percentage / 100.0)
    added_pct = round((effective_weeks / base_weeks) * 100)
    return min(max(current_roadmap_progress + added_pct, current_roadmap_progress), 100)


def _project_consistency_score(
    current_consistency_score: int,
    consistency_percentage: int,
    horizon_weeks: int,
) -> int:
    if horizon_weeks <= 0 or consistency_percentage <= 0:
        return current_consistency_score
    projected_streak_days = min(round(7 * (consistency_percentage / 100.0)), 7)
    streak_component = (projected_streak_days / 7.0) * 100.0
    simulated = round((consistency_percentage * 0.60) + (streak_component * 0.40))
    return min(max(simulated, current_consistency_score), 100)


def _build_growth_factors(
    skill_readiness_score: int,
    roadmap_progress_score: int,
    consistency_score: int,
    profile_completeness_score: int,
) -> list[CareerTwinGrowthFactor]:
    return [
        CareerTwinGrowthFactor(
            number="01",
            title="Skill Practice",
            weight_percentage=45,
            current_score=skill_readiness_score,
            description=(
                "Regular practice closes your highest-priority technical skill gaps "
                "and carries the largest weight in your Orbit Score."
            ),
        ),
        CareerTwinGrowthFactor(
            number="02",
            title="Roadmap & Projects",
            weight_percentage=25,
            current_score=roadmap_progress_score,
            description=(
                "Completing weekly roadmap tasks and building your Phase 3 capstone "
                "turns theory into demonstrable portfolio work."
            ),
        ),
        CareerTwinGrowthFactor(
            number="03",
            title="Learning Consistency",
            weight_percentage=20,
            current_score=consistency_score,
            description=(
                "Completing daily missions and maintaining an active streak compounds "
                "your progress week over week."
            ),
        ),
        CareerTwinGrowthFactor(
            number="04",
            title="Profile & Readiness",
            weight_percentage=10,
            current_score=profile_completeness_score,
            description=(
                "A complete career profile, clear target role, and realistic daily "
                "study plan keep your recommendations sharp."
            ),
        ),
    ]


def get_career_twin(
    db: Session,
    user: User,
) -> CareerTwinResponse:
    """Build the authenticated user's Career Twin with 3 live growth scenarios and skill projections."""
    progress = progress_service.get_progress_analytics(db=db, user=user)
    gap_analysis = skill_gap_service.get_skill_gap_analysis(db=db, user=user)

    breakdown = progress.score_breakdown
    current_score = breakdown.orbit_score
    daily_minutes = gap_analysis.summary.daily_learning_minutes
    daily_label = gap_analysis.summary.daily_learning_time
    roadmap_weeks = (
        progress.roadmap_tab.total_weeks
        if progress.roadmap_tab.has_active_roadmap
        else max(gap_analysis.summary.estimated_weeks_to_close, 8)
    )

    steady_weeks = min(max(roadmap_weeks, 8), 12)
    focused_weeks = min(max(steady_weeks + 4, 12), 16)
    focused_minutes = min(round(daily_minutes * 1.25), 240)

    # Scenario 1: Current Path (today's actual snapshot)
    current_scenario = CareerTwinScenario(
        id="current",
        title="Current Path",
        subtitle="If you continue at your current pace",
        projected_score=current_score,
        score_delta=0,
        improvement_label="+0",
        timeline_weeks=0,
        timeline_label="Today",
        description=(
            f"Your current readiness snapshot for {gap_analysis.career.title} based on "
            "your live skills, roadmap progress, and mission consistency."
        ),
        assumptions=[
            "Current learning consistency remains unchanged",
            "Existing skill proficiencies remain at today's levels",
            "No additional roadmap milestones or projects are completed",
        ],
        projected_skill_readiness=breakdown.skill_readiness_score,
        projected_roadmap_progress=breakdown.roadmap_progress_score,
        projected_consistency_score=breakdown.consistency_score,
    )

    # Scenario 2: Consistent Growth (75% consistency over steady_weeks)
    steady_levels, steady_skill_readiness = _project_skill_levels(
        skills=gap_analysis.skills,
        daily_learning_minutes=daily_minutes,
        horizon_weeks=steady_weeks,
        consistency_percentage=75,
        allow_stretch_beyond_required=False,
    )
    steady_skill_readiness = max(steady_skill_readiness, breakdown.skill_readiness_score)
    steady_roadmap_progress = _project_roadmap_progress(
        current_roadmap_progress=breakdown.roadmap_progress_score,
        roadmap_total_weeks=roadmap_weeks,
        horizon_weeks=steady_weeks,
        consistency_percentage=75,
    )
    steady_consistency = _project_consistency_score(
        current_consistency_score=breakdown.consistency_score,
        consistency_percentage=75,
        horizon_weeks=steady_weeks,
    )
    steady_score = max(
        _compute_weighted_orbit_score(
            skill_readiness=steady_skill_readiness,
            roadmap_progress=steady_roadmap_progress,
            consistency_score=steady_consistency,
            profile_completeness=breakdown.profile_completeness_score,
        ),
        current_score,
    )
    steady_delta = steady_score - current_score

    steady_scenario = CareerTwinScenario(
        id="steady",
        title="Consistent Growth",
        subtitle="If you follow your roadmap consistently",
        projected_score=steady_score,
        score_delta=steady_delta,
        improvement_label=f"+{steady_delta}",
        timeline_weeks=steady_weeks,
        timeline_label=_format_weeks_label(steady_weeks),
        description=(
            f"Maintaining a steady {daily_label} routine at ~75% weekly consistency "
            f"steadily closes your top {gap_analysis.career.title} gaps."
        ),
        assumptions=[
            f"Study {daily_label} per day with ~75% weekly consistency",
            "Complete most weekly roadmap tasks and daily missions",
            "Focus first on High-priority skill gaps before moving to stretch topics",
            "Complete at least one practical portfolio project",
        ],
        projected_skill_readiness=steady_skill_readiness,
        projected_roadmap_progress=steady_roadmap_progress,
        projected_consistency_score=steady_consistency,
    )

    # Scenario 3: Focused Growth (92% consistency + boosted effort over focused_weeks)
    focused_levels, focused_skill_readiness = _project_skill_levels(
        skills=gap_analysis.skills,
        daily_learning_minutes=focused_minutes,
        horizon_weeks=focused_weeks,
        consistency_percentage=92,
        allow_stretch_beyond_required=True,
    )
    focused_skill_readiness = max(focused_skill_readiness, steady_skill_readiness)
    focused_roadmap_progress = max(
        _project_roadmap_progress(
            current_roadmap_progress=breakdown.roadmap_progress_score,
            roadmap_total_weeks=roadmap_weeks,
            horizon_weeks=focused_weeks,
            consistency_percentage=92,
        ),
        steady_roadmap_progress,
    )
    focused_consistency = max(
        _project_consistency_score(
            current_consistency_score=breakdown.consistency_score,
            consistency_percentage=92,
            horizon_weeks=focused_weeks,
        ),
        steady_consistency,
    )
    focused_score = max(
        _compute_weighted_orbit_score(
            skill_readiness=focused_skill_readiness,
            roadmap_progress=focused_roadmap_progress,
            consistency_score=focused_consistency,
            profile_completeness=breakdown.profile_completeness_score,
        ),
        steady_score,
    )
    focused_delta = focused_score - current_score

    focused_scenario = CareerTwinScenario(
        id="focused",
        title="Focused Growth",
        subtitle="If you follow the roadmap with high consistency",
        projected_score=focused_score,
        score_delta=focused_delta,
        improvement_label=f"+{focused_delta}",
        timeline_weeks=focused_weeks,
        timeline_label=_format_weeks_label(focused_weeks),
        description=(
            "A high-consistency learning sprint combining deep skill-gap practice, "
            "capstone project delivery, and interview readiness."
        ),
        assumptions=[
            f"Maintain ~92% weekly consistency (~{focused_minutes} min/day focused effort)",
            "Complete all priority skill-gap modules and stretch exercises",
            "Build, test, and deploy your capstone portfolio project",
            "Complete technical interview drills and career-readiness milestones",
        ],
        projected_skill_readiness=focused_skill_readiness,
        projected_roadmap_progress=focused_roadmap_progress,
        projected_consistency_score=focused_consistency,
    )

    skill_projections = [
        CareerTwinSkillProjection(
            skill_id=item.skill_id,
            name=item.name,
            priority=item.priority,
            current_level=item.current_proficiency,
            required_level=item.required_proficiency,
            steady_level=steady_levels[item.skill_id],
            focused_level=max(focused_levels[item.skill_id], steady_levels[item.skill_id]),
            steady_delta=max(steady_levels[item.skill_id] - item.current_proficiency, 0),
            focused_delta=max(
                max(focused_levels[item.skill_id], steady_levels[item.skill_id])
                - item.current_proficiency,
                0,
            ),
        )
        for item in gap_analysis.skills
    ]

    growth_factors = _build_growth_factors(
        skill_readiness_score=breakdown.skill_readiness_score,
        roadmap_progress_score=breakdown.roadmap_progress_score,
        consistency_score=breakdown.consistency_score,
        profile_completeness_score=breakdown.profile_completeness_score,
    )

    return CareerTwinResponse(
        career_slug=gap_analysis.career.slug,
        career_title=gap_analysis.career.title,
        current_score=current_score,
        daily_learning_time=daily_label,
        daily_learning_minutes=daily_minutes,
        default_scenario_id="steady",
        scenarios=[current_scenario, steady_scenario, focused_scenario],
        skill_projections=skill_projections,
        growth_factors=growth_factors,
        disclaimer=CAREER_TWIN_DISCLAIMER,
    )


def simulate_custom_scenario(
    db: Session,
    user: User,
    payload: CareerTwinSimulateRequest,
) -> CareerTwinSimulateResponse:
    """Run a custom what-if simulation for a target career, study pace, horizon, and consistency."""
    progress = progress_service.get_progress_analytics(db=db, user=user)
    gap_analysis = skill_gap_service.get_skill_gap_analysis(
        db=db,
        user=user,
        career_slug=payload.career_slug,
    )

    breakdown = progress.score_breakdown
    is_same_career = gap_analysis.career.slug == progress.overview.career_slug

    base_skill_readiness = gap_analysis.summary.overall_readiness_percentage
    base_roadmap_progress = (
        breakdown.roadmap_progress_score if is_same_career else 0
    )
    base_consistency = breakdown.consistency_score
    profile_completeness = breakdown.profile_completeness_score

    current_score = _compute_weighted_orbit_score(
        skill_readiness=base_skill_readiness,
        roadmap_progress=base_roadmap_progress,
        consistency_score=base_consistency,
        profile_completeness=profile_completeness,
    )

    projected_levels, projected_skill_readiness = _project_skill_levels(
        skills=gap_analysis.skills,
        daily_learning_minutes=payload.daily_learning_minutes,
        horizon_weeks=payload.horizon_weeks,
        consistency_percentage=payload.consistency_percentage,
        allow_stretch_beyond_required=(payload.consistency_percentage >= 85),
    )
    projected_skill_readiness = max(projected_skill_readiness, base_skill_readiness)

    roadmap_weeks = (
        progress.roadmap_tab.total_weeks
        if is_same_career and progress.roadmap_tab.has_active_roadmap
        else max(gap_analysis.summary.estimated_weeks_to_close, 8)
    )
    projected_roadmap_progress = _project_roadmap_progress(
        current_roadmap_progress=base_roadmap_progress,
        roadmap_total_weeks=roadmap_weeks,
        horizon_weeks=payload.horizon_weeks,
        consistency_percentage=payload.consistency_percentage,
    )
    projected_consistency = _project_consistency_score(
        current_consistency_score=base_consistency,
        consistency_percentage=payload.consistency_percentage,
        horizon_weeks=payload.horizon_weeks,
    )

    projected_score = max(
        _compute_weighted_orbit_score(
            skill_readiness=projected_skill_readiness,
            roadmap_progress=projected_roadmap_progress,
            consistency_score=projected_consistency,
            profile_completeness=profile_completeness,
        ),
        current_score,
    )
    score_delta = projected_score - current_score

    custom_skills = [
        CustomSkillProjectionItem(
            skill_id=item.skill_id,
            name=item.name,
            priority=item.priority,
            current_level=item.current_proficiency,
            required_level=item.required_proficiency,
            projected_level=projected_levels[item.skill_id],
            level_delta=max(
                projected_levels[item.skill_id] - item.current_proficiency, 0
            ),
        )
        for item in gap_analysis.skills
    ]

    assumptions = [
        f"Target career simulated: {gap_analysis.career.title}",
        f"Daily study pace: {payload.daily_learning_minutes} minutes/day",
        f"Time horizon: {_format_weeks_label(payload.horizon_weeks)} at {payload.consistency_percentage}% consistency",
        "Study effort is prioritized toward High-priority skill gaps first",
    ]

    return CareerTwinSimulateResponse(
        career_slug=gap_analysis.career.slug,
        career_title=gap_analysis.career.title,
        current_score=current_score,
        projected_score=projected_score,
        score_delta=score_delta,
        improvement_label=f"+{score_delta}",
        horizon_weeks=payload.horizon_weeks,
        timeline_label=_format_weeks_label(payload.horizon_weeks),
        daily_learning_minutes=payload.daily_learning_minutes,
        consistency_percentage=payload.consistency_percentage,
        projected_skill_readiness=projected_skill_readiness,
        projected_roadmap_progress=projected_roadmap_progress,
        projected_consistency_score=projected_consistency,
        assumptions=assumptions,
        skill_projections=custom_skills,
        disclaimer=CAREER_TWIN_DISCLAIMER,
    )