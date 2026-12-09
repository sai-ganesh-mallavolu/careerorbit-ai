import math

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.career import CareerRole
from app.models.profile import UserProfile
from app.models.user import User
from app.schemas.career import SkillPriority
from app.schemas.skill_gap import (
    SkillGapAnalysisResponse,
    SkillGapCareerContext,
    SkillGapItem,
    SkillGapSummary,
)
from app.services import career_service
from app.services.onboarding_service import fetch_user_skills, normalize_skill_name

_PRIORITY_ORDER: dict[str, int] = {"High": 0, "Medium": 1, "Low": 2}

# Concrete skill-specific guidance shown on each skill gap card
SKILL_ACTION_GUIDANCE: dict[str, tuple[str, str]] = {
    "python": (
        "Learn Python syntax, functions, OOP, and build 2 small CLI/data scripts.",
        "Strengthen Python problem-solving, clean modules, testing, and production projects.",
    ),
    "java": (
        "Learn core Java, OOP principles, collections, and build a console project.",
        "Deepen Java concurrency, clean architecture, and backend project experience.",
    ),
    "javascript": (
        "Master ES6+, DOM manipulation, async/await, and build interactive mini-apps.",
        "Sharpen asynchronous patterns, browser performance, and modular JavaScript design.",
    ),
    "typescript": (
        "Start with TypeScript types, interfaces, generics, and convert a JS project.",
        "Use strict typing, utility types, and end-to-end API contracts across projects.",
    ),
    "react": (
        "Learn React components, hooks, state management, and build a responsive SPA.",
        "Focus on reusable component architecture, data fetching, and performance tuning.",
    ),
    "node.js": (
        "Learn Node.js runtime basics, Express/APIs, middleware, and async I/O.",
        "Build production-grade Node.js APIs with auth, validation, and error handling.",
    ),
    "sql": (
        "Learn SELECT, WHERE, JOINs, GROUP BY, and schema design on PostgreSQL.",
        "Practice complex joins, window functions, indexing, and query optimization.",
    ),
    "git & github": (
        "Learn git init, commits, branches, pull requests, and clean repository habits.",
        "Practice rebasing, resolving merge conflicts, code reviews, and team workflows.",
    ),
    "data structures & algorithms": (
        "Start with arrays, strings, hash maps, recursion, and time/space complexity.",
        "Practice trees, graphs, dynamic programming, and timed interview patterns.",
    ),
    "machine learning": (
        "Learn supervised learning, train/test splits, scikit-learn, and evaluation metrics.",
        "Build end-to-end ML pipelines with feature engineering, cross-validation, and tuning.",
    ),
    "deep learning": (
        "Start with neural networks, backpropagation, and PyTorch/TensorFlow basics.",
        "Train and fine-tune modern architectures (CNNs/Transformers) on real datasets.",
    ),
    "statistics": (
        "Build fundamentals in probability, distributions, descriptive stats, and correlation.",
        "Practice hypothesis testing, A/B testing, confidence intervals, and regression.",
    ),
    "cloud": (
        "Learn core cloud services: compute, storage, IAM, networking, and deployments.",
        "Deploy multi-tier apps with managed databases, logging, and cost/security guardrails.",
    ),
    "communication": (
        "Practice structuring technical updates clearly in writing and short walkthroughs.",
        "Refine system explanations, stakeholder summaries, and mock technical interviews.",
    ),
    "system design": (
        "Learn client-server basics, caching, load balancing, and relational scaling.",
        "Practice designing scalable architectures with queues, replication, and trade-offs.",
    ),
    "html & css": (
        "Master semantic HTML, Flexbox, CSS Grid, and mobile-first responsive layouts.",
        "Focus on accessibility (a11y), design systems, and cross-browser polish.",
    ),
    "rest apis": (
        "Learn HTTP methods, status codes, JSON contracts, and build a CRUD API.",
        "Design secure APIs with pagination, auth, rate limiting, and OpenAPI docs.",
    ),
    "docker": (
        "Learn Dockerfiles, images, containers, volumes, and running local services.",
        "Optimize multi-stage builds, Docker Compose stacks, and container security.",
    ),
    "kubernetes": (
        "Learn pods, deployments, services, and run a containerized app locally.",
        "Practice autoscaling, rolling updates, health probes, and config/secret management.",
    ),
    "linux": (
        "Master terminal navigation, permissions, processes, bash scripting, and SSH.",
        "Practice systemd services, networking diagnostics, logs, and server hardening.",
    ),
    "networking": (
        "Learn TCP/IP, DNS, HTTP/HTTPS, ports, subnets, and basic troubleshooting tools.",
        "Deepen TLS, firewalls, VPC routing, reverse proxies, and load balancing.",
    ),
    "ci/cd": (
        "Set up an automated GitHub Actions pipeline to lint and run unit tests on push.",
        "Add build, container publish, staging checks, and safe automated deployments.",
    ),
    "excel": (
        "Learn formulas, XLOOKUP, pivot tables, data cleaning, and structured charts.",
        "Build dynamic financial/KPI models with Power Query and automated dashboards.",
    ),
    "power bi": (
        "Connect datasets, clean tables in Power Query, and build interactive visuals.",
        "Master DAX measures, star-schema data modeling, and executive KPI storytelling.",
    ),
    "apache spark": (
        "Learn distributed DataFrames, transformations, actions, and PySpark basics.",
        "Optimize partitioning, joins, shuffle performance, and batch ETL jobs.",
    ),
    "etl & data pipelines": (
        "Build a Python + SQL pipeline that extracts, validates, and loads clean tables.",
        "Implement idempotent incremental loads, orchestration, data quality checks, and lineage.",
    ),
    "cybersecurity fundamentals": (
        "Learn OWASP Top 10, authentication threats, encryption basics, and threat modeling.",
        "Practice vulnerability assessment, secure code review, and incident response labs.",
    ),
    "business analysis": (
        "Learn requirement elicitation, user stories, process mapping, and KPI definitions.",
        "Practice stakeholder alignment, root-cause analysis, and data-backed proposals.",
    ),
}


def _estimate_skill_hours(gap: int, weight: int) -> int:
    """Deterministic effort estimate in hours based on level gap and skill weight."""
    if gap <= 0:
        return 0
    hours_per_level = 8 + (weight * 2)
    return gap * hours_per_level


def _build_skill_action(
    skill_name: str,
    current_proficiency: int,
    required_proficiency: int,
    status: str,
) -> str:
    if status == "met":
        return (
            f"Maintain your target {skill_name} level through practical projects and periodic review."
        )

    normalized = normalize_skill_name(skill_name)
    guidance = SKILL_ACTION_GUIDANCE.get(normalized)

    if status == "missing":
        if guidance is not None:
            return guidance[0]
        return (
            f"Start with {skill_name} fundamentals and build a guided mini-project "
            f"to reach Level {required_proficiency}."
        )

    if guidance is not None:
        return guidance[1]
    return (
        f"Level up {skill_name} from Level {current_proficiency} to "
        f"Level {required_proficiency} through focused practice and real projects."
    )


def _resolve_role_for_analysis(
    roles: list[CareerRole],
    profile: UserProfile,
    user_skill_map: dict[str, int],
    career_slug: str | None,
) -> tuple[CareerRole, bool, bool, str]:
    """Return (role, is_target_career, is_fallback_match, context_note)."""
    if career_slug is not None:
        normalized_slug = career_slug.strip().lower()
        selected = next((r for r in roles if r.slug == normalized_slug), None)
        if selected is None:
            raise NotFoundError(
                message="Career role not found.",
                code="CAREER_ROLE_NOT_FOUND",
            )
        is_target = career_service._is_role_matching_target(
            selected,
            profile.target_career,
        )
        note = (
            "Your skill analysis is currently mapped to your active target career."
            if is_target
            else f"Previewing skill gaps for {selected.title}. Your active target career remains {profile.target_career}."
        )
        return selected, is_target, False, note

    # Default: resolve from the user's saved target_career
    target_match = next(
        (
            role
            for role in roles
            if career_service._is_role_matching_target(role, profile.target_career)
        ),
        None,
    )
    if target_match is not None:
        return (
            target_match,
            True,
            False,
            "Your skill analysis is currently mapped to your active target career.",
        )

    # Custom target career fallback: choose closest matching catalog role
    scored_pairs = [
        (career_service._score_career_role(role, profile, user_skill_map), role)
        for role in roles
    ]
    scored_pairs.sort(
        key=lambda pair: (
            -pair[0].match_percentage,
            -pair[0].skill_match_score,
            pair[0].title.lower(),
        )
    )
    best_role = scored_pairs[0][1]
    fallback_note = (
        f"Your custom target career ({profile.target_career}) is not in our structured "
        f"catalog yet, so we mapped your skill gaps to your closest matching role: {best_role.title}."
    )
    return best_role, False, True, fallback_note


def get_skill_gap_analysis(
    db: Session,
    user: User,
    career_slug: str | None = None,
    priority: SkillPriority | None = None,
) -> SkillGapAnalysisResponse:
    """Analyze the authenticated user's skill gaps against their target or selected career role."""
    profile = career_service._get_required_profile(db, user.id)
    roles = career_service.ensure_career_roles_seeded(db)
    user_skills = fetch_user_skills(db, user.id)
    user_skill_map = career_service._build_user_skill_proficiency_map(user_skills)

    role, is_target, is_fallback, context_note = _resolve_role_for_analysis(
        roles=roles,
        profile=profile,
        user_skill_map=user_skill_map,
        career_slug=career_slug,
    )

    all_items: list[SkillGapItem] = []
    weighted_earned = 0.0
    total_weight = 0

    for role_skill in role.role_skills:
        skill = role_skill.skill
        canonical = career_service._canonical_skill_key(skill.name)
        current_prof = user_skill_map.get(canonical, 0)
        required_prof = role_skill.required_proficiency
        gap = max(required_prof - current_prof, 0)

        if current_prof >= required_prof:
            skill_status = "met"
        elif current_prof > 0:
            skill_status = "partial"
        else:
            skill_status = "missing"

        readiness_ratio = min(current_prof / required_prof, 1.0)
        readiness_pct = round(readiness_ratio * 100)
        estimated_hours = _estimate_skill_hours(gap, role_skill.weight)

        weighted_earned += readiness_ratio * role_skill.weight
        total_weight += role_skill.weight

        all_items.append(
            SkillGapItem(
                skill_id=skill.id,
                name=skill.name,
                category=skill.category,
                current_proficiency=current_prof,
                required_proficiency=required_prof,
                gap=gap,
                priority=role_skill.priority,  # type: ignore[arg-type]
                weight=role_skill.weight,
                status=skill_status,  # type: ignore[arg-type]
                readiness_percentage=readiness_pct,
                estimated_hours=estimated_hours,
                action=_build_skill_action(
                    skill_name=skill.name,
                    current_proficiency=current_prof,
                    required_proficiency=required_prof,
                    status=skill_status,
                ),
            )
        )

    # Sort highest-priority and largest-gap skills first
    all_items.sort(
        key=lambda item: (
            _PRIORITY_ORDER.get(item.priority, 99),
            -item.gap,
            -item.weight,
            item.name.lower(),
        )
    )

    overall_readiness = (
        round((weighted_earned / total_weight) * 100) if total_weight > 0 else 0
    )
    ready_count = sum(1 for item in all_items if item.status == "met")
    partial_count = sum(1 for item in all_items if item.status == "partial")
    missing_count = sum(1 for item in all_items if item.status == "missing")
    priority_gaps_count = sum(
        1 for item in all_items if item.priority == "High" and item.gap > 0
    )
    total_gap_levels = sum(item.gap for item in all_items)
    estimated_total_hours = sum(item.estimated_hours for item in all_items)

    weekly_hours = (profile.daily_learning_minutes * 7) / 60.0
    estimated_weeks = (
        0
        if estimated_total_hours == 0
        else max(1, math.ceil(estimated_total_hours / weekly_hours))
    )

    # Priority focus: High-priority open gaps first; if all High are met, surface top remaining open gaps
    high_open_gaps = [
        item for item in all_items if item.priority == "High" and item.gap > 0
    ]
    if high_open_gaps:
        priority_focus = high_open_gaps
    else:
        priority_focus = [item for item in all_items if item.gap > 0][:3]

    filtered_skills = (
        [item for item in all_items if item.priority == priority]
        if priority is not None
        else all_items
    )

    career_context = SkillGapCareerContext(
        career_role_id=role.id,
        slug=role.slug,
        title=role.title,
        category=role.category,
        demand_level=role.demand_level,
        typical_timeline=role.typical_timeline,
        is_target_career=is_target,
        is_fallback_match=is_fallback,
        user_target_career=profile.target_career,
        context_note=context_note,
    )

    summary = SkillGapSummary(
        overall_readiness_percentage=overall_readiness,
        skills_analyzed=len(all_items),
        ready_skills_count=ready_count,
        partial_skills_count=partial_count,
        missing_skills_count=missing_count,
        priority_gaps_count=priority_gaps_count,
        total_gap_levels=total_gap_levels,
        estimated_total_hours=estimated_total_hours,
        estimated_weeks_to_close=estimated_weeks,
        daily_learning_time=profile.daily_learning_time,
        daily_learning_minutes=profile.daily_learning_minutes,
    )

    return SkillGapAnalysisResponse(
        career=career_context,
        summary=summary,
        applied_priority_filter=priority,
        skills=filtered_skills,
        priority_focus=priority_focus,
    )