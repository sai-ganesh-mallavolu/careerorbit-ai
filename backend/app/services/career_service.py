from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import NotFoundError
from app.core.logging import get_logger
from app.models.career import CareerRole, CareerRoleSkill
from app.models.profile import UserProfile
from app.models.skill import Skill, UserSkill
from app.models.user import User
from app.schemas.career import (
    CareerReasonItem,
    CareerRecommendationItem,
    CareerRecommendationsResponse,
    CareerRoleCatalogItem,
    CareerRoleCatalogResponse,
    CareerSkillSnapshotItem,
    CurrentCareerGoalSummary,
    SelectTargetCareerResponse,
)
from app.services.onboarding_service import (
    DEFAULT_SKILL_CATALOG,
    fetch_user_skills,
    normalize_skill_name,
)

logger = get_logger(__name__)

# Common abbreviations / alternate names mapped to canonical normalized skill names
SKILL_ALIASES: dict[str, str] = {
    "dsa": "data structures & algorithms",
    "algorithms": "data structures & algorithms",
    "ml": "machine learning",
    "dl": "deep learning",
    "git": "git & github",
    "github": "git & github",
    "js": "javascript",
    "ts": "typescript",
    "node": "node.js",
    "nodejs": "node.js",
    "reactjs": "react",
    "k8s": "kubernetes",
    "postgresql": "sql",
    "postgres": "sql",
    "mysql": "sql",
    "cicd": "ci/cd",
    "bi": "power bi",
    "html": "html & css",
    "css": "html & css",
}

# Alternate role titles (e.g., from Profile page dropdown) mapped to canonical role slugs
ROLE_TITLE_ALIASES: dict[str, str] = {
    "cybersecurity analyst": "cybersecurity-engineer",
    "ai engineer": "ai-ml-engineer",
    "ml engineer": "ai-ml-engineer",
    "machine learning engineer": "ai-ml-engineer",
    "software developer": "software-engineer",
}

# Extra catalog skills used by career role blueprints beyond onboarding's 12 defaults
CAREER_EXTRA_SKILLS: dict[str, tuple[str, str]] = {
    "system design": ("System Design", "Architecture"),
    "html & css": ("HTML & CSS", "Frontend"),
    "rest apis": ("REST APIs", "Backend"),
    "docker": ("Docker", "Cloud & DevOps"),
    "kubernetes": ("Kubernetes", "Cloud & DevOps"),
    "linux": ("Linux", "Cloud & DevOps"),
    "networking": ("Networking", "Cloud & DevOps"),
    "ci/cd": ("CI/CD", "Cloud & DevOps"),
    "excel": ("Excel", "Data & Analytics"),
    "power bi": ("Power BI", "Data & Analytics"),
    "statistics": ("Statistics", "Data & AI"),
    "deep learning": ("Deep Learning", "AI & ML"),
    "apache spark": ("Apache Spark", "Data Engineering"),
    "etl & data pipelines": ("ETL & Data Pipelines", "Data Engineering"),
    "cybersecurity fundamentals": ("Cybersecurity Fundamentals", "Security"),
    "business analysis": ("Business Analysis", "Business"),
}

_PRIORITY_ORDER: dict[str, int] = {"High": 0, "Medium": 1, "Low": 2}


@dataclass(frozen=True)
class _RoleSkillSeed:
    skill_name: str
    required_proficiency: int
    priority: str
    weight: int


@dataclass(frozen=True)
class _RoleSeed:
    slug: str
    title: str
    category: str
    description: str
    demand_level: str
    typical_timeline: str
    min_months: int
    max_months: int
    interest_keywords: tuple[str, ...]
    skills: tuple[_RoleSkillSeed, ...]


DEFAULT_CAREER_ROLES: tuple[_RoleSeed, ...] = (
    _RoleSeed(
        slug="software-engineer",
        title="Software Engineer",
        category="Engineering",
        description="Design, build, test, and maintain reliable software applications and scalable systems.",
        demand_level="High",
        typical_timeline="4–6 months",
        min_months=4,
        max_months=6,
        interest_keywords=(
            "software development",
            "software engineering",
            "problem solving",
            "building projects",
            "algorithms",
            "programming",
        ),
        skills=(
            _RoleSkillSeed("Python", 4, "High", 5),
            _RoleSkillSeed("Data Structures & Algorithms", 5, "High", 5),
            _RoleSkillSeed("SQL", 4, "High", 4),
            _RoleSkillSeed("Git & GitHub", 4, "Medium", 3),
            _RoleSkillSeed("System Design", 3, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="frontend-developer",
        title="Frontend Developer",
        category="Web Development",
        description="Craft responsive, accessible user interfaces and interactive web experiences.",
        demand_level="High",
        typical_timeline="3–5 months",
        min_months=3,
        max_months=5,
        interest_keywords=(
            "frontend",
            "ui",
            "web design",
            "web development",
            "react",
            "user interface",
        ),
        skills=(
            _RoleSkillSeed("HTML & CSS", 4, "High", 4),
            _RoleSkillSeed("JavaScript", 5, "High", 5),
            _RoleSkillSeed("TypeScript", 4, "High", 4),
            _RoleSkillSeed("React", 5, "High", 5),
            _RoleSkillSeed("Git & GitHub", 4, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="backend-developer",
        title="Backend Developer",
        category="Engineering",
        description="Build secure APIs, databases, authentication flows, and server-side business logic.",
        demand_level="High",
        typical_timeline="4–6 months",
        min_months=4,
        max_months=6,
        interest_keywords=(
            "backend",
            "apis",
            "databases",
            "server",
            "distributed systems",
            "software development",
        ),
        skills=(
            _RoleSkillSeed("Python", 4, "High", 5),
            _RoleSkillSeed("SQL", 5, "High", 5),
            _RoleSkillSeed("REST APIs", 4, "High", 5),
            _RoleSkillSeed("Git & GitHub", 4, "Medium", 3),
            _RoleSkillSeed("Docker", 3, "Medium", 3),
            _RoleSkillSeed("System Design", 4, "Medium", 4),
        ),
    ),
    _RoleSeed(
        slug="full-stack-developer",
        title="Full Stack Developer",
        category="Web Development",
        description="Deliver complete web products spanning interactive frontends, APIs, and databases.",
        demand_level="High",
        typical_timeline="5–7 months",
        min_months=5,
        max_months=7,
        interest_keywords=(
            "full stack",
            "web development",
            "building projects",
            "startups",
            "product engineering",
        ),
        skills=(
            _RoleSkillSeed("JavaScript", 4, "High", 5),
            _RoleSkillSeed("TypeScript", 4, "Medium", 4),
            _RoleSkillSeed("React", 4, "High", 5),
            _RoleSkillSeed("Node.js", 4, "High", 4),
            _RoleSkillSeed("SQL", 4, "High", 4),
            _RoleSkillSeed("Git & GitHub", 4, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="data-analyst",
        title="Data Analyst",
        category="Data",
        description="Turn business data into actionable insights using SQL, spreadsheets, dashboards, and statistics.",
        demand_level="High",
        typical_timeline="3–5 months",
        min_months=3,
        max_months=5,
        interest_keywords=(
            "data analytics",
            "analytics",
            "reporting",
            "visualization",
            "dashboards",
            "business insights",
        ),
        skills=(
            _RoleSkillSeed("SQL", 5, "High", 5),
            _RoleSkillSeed("Excel", 4, "High", 4),
            _RoleSkillSeed("Python", 3, "High", 4),
            _RoleSkillSeed("Power BI", 4, "High", 4),
            _RoleSkillSeed("Statistics", 4, "Medium", 4),
            _RoleSkillSeed("Communication", 4, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="data-scientist",
        title="Data Scientist",
        category="Data & AI",
        description="Apply statistical modeling, experimentation, and machine learning to solve complex business problems.",
        demand_level="High",
        typical_timeline="6–8 months",
        min_months=6,
        max_months=8,
        interest_keywords=(
            "data science",
            "statistics",
            "predictive modeling",
            "machine learning",
            "analytics",
        ),
        skills=(
            _RoleSkillSeed("Python", 5, "High", 5),
            _RoleSkillSeed("Statistics", 5, "High", 5),
            _RoleSkillSeed("Machine Learning", 4, "High", 5),
            _RoleSkillSeed("SQL", 4, "High", 4),
            _RoleSkillSeed("Communication", 4, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="data-engineer",
        title="Data Engineer",
        category="Data",
        description="Architect reliable data pipelines, warehouses, and large-scale analytics infrastructure.",
        demand_level="High",
        typical_timeline="5–7 months",
        min_months=5,
        max_months=7,
        interest_keywords=(
            "data engineering",
            "data pipelines",
            "etl",
            "big data",
            "data warehouse",
            "databases",
        ),
        skills=(
            _RoleSkillSeed("Python", 4, "High", 5),
            _RoleSkillSeed("SQL", 5, "High", 5),
            _RoleSkillSeed("ETL & Data Pipelines", 4, "High", 5),
            _RoleSkillSeed("Apache Spark", 4, "Medium", 4),
            _RoleSkillSeed("Cloud", 4, "High", 4),
            _RoleSkillSeed("Docker", 3, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="ai-ml-engineer",
        title="AI / ML Engineer",
        category="Artificial Intelligence",
        description="Build machine learning systems, LLM workflows, and production AI-powered applications.",
        demand_level="High",
        typical_timeline="6–9 months",
        min_months=6,
        max_months=9,
        interest_keywords=(
            "artificial intelligence",
            "generative ai",
            "machine learning",
            "deep learning",
            "llm",
            "ai agents",
        ),
        skills=(
            _RoleSkillSeed("Python", 5, "High", 5),
            _RoleSkillSeed("Machine Learning", 5, "High", 5),
            _RoleSkillSeed("Deep Learning", 4, "High", 5),
            _RoleSkillSeed("Statistics", 4, "High", 4),
            _RoleSkillSeed("SQL", 3, "Medium", 3),
            _RoleSkillSeed("Docker", 3, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="cloud-engineer",
        title="Cloud Engineer",
        category="Cloud & Infrastructure",
        description="Design, deploy, secure, and operate scalable applications on modern cloud platforms.",
        demand_level="High",
        typical_timeline="5–7 months",
        min_months=5,
        max_months=7,
        interest_keywords=(
            "cloud computing",
            "cloud",
            "infrastructure",
            "aws",
            "networking",
            "linux",
        ),
        skills=(
            _RoleSkillSeed("Cloud", 5, "High", 5),
            _RoleSkillSeed("Linux", 4, "High", 5),
            _RoleSkillSeed("Networking", 4, "High", 4),
            _RoleSkillSeed("Docker", 4, "High", 4),
            _RoleSkillSeed("Git & GitHub", 3, "Medium", 3),
            _RoleSkillSeed("Python", 3, "Low", 2),
        ),
    ),
    _RoleSeed(
        slug="devops-engineer",
        title="DevOps Engineer",
        category="Cloud & Infrastructure",
        description="Automate CI/CD pipelines, container orchestration, monitoring, and reliable software delivery.",
        demand_level="High",
        typical_timeline="5–7 months",
        min_months=5,
        max_months=7,
        interest_keywords=(
            "devops",
            "automation",
            "ci/cd",
            "containers",
            "kubernetes",
            "infrastructure",
        ),
        skills=(
            _RoleSkillSeed("Linux", 4, "High", 5),
            _RoleSkillSeed("Docker", 5, "High", 5),
            _RoleSkillSeed("Kubernetes", 4, "High", 4),
            _RoleSkillSeed("CI/CD", 4, "High", 5),
            _RoleSkillSeed("Cloud", 4, "High", 4),
            _RoleSkillSeed("Git & GitHub", 4, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="cybersecurity-engineer",
        title="Cybersecurity Engineer",
        category="Security",
        description="Protect applications, networks, and cloud environments by identifying and mitigating threats.",
        demand_level="High",
        typical_timeline="5–8 months",
        min_months=5,
        max_months=8,
        interest_keywords=(
            "cybersecurity",
            "ethical hacking",
            "security",
            "networking",
            "penetration testing",
            "infosec",
        ),
        skills=(
            _RoleSkillSeed("Cybersecurity Fundamentals", 5, "High", 5),
            _RoleSkillSeed("Networking", 5, "High", 5),
            _RoleSkillSeed("Linux", 4, "High", 4),
            _RoleSkillSeed("Python", 3, "Medium", 3),
            _RoleSkillSeed("Cloud", 3, "Medium", 3),
        ),
    ),
    _RoleSeed(
        slug="business-analyst",
        title="Business Analyst",
        category="Business & Product",
        description="Bridge business goals and technology by gathering requirements, analyzing metrics, and guiding decisions.",
        demand_level="Medium-High",
        typical_timeline="3–4 months",
        min_months=3,
        max_months=4,
        interest_keywords=(
            "business analysis",
            "product strategy",
            "stakeholder management",
            "requirements",
            "reporting",
        ),
        skills=(
            _RoleSkillSeed("Business Analysis", 5, "High", 5),
            _RoleSkillSeed("SQL", 4, "High", 4),
            _RoleSkillSeed("Excel", 4, "High", 4),
            _RoleSkillSeed("Power BI", 4, "Medium", 4),
            _RoleSkillSeed("Communication", 5, "High", 5),
        ),
    ),
)


def _canonical_skill_key(name: str) -> str:
    normalized = normalize_skill_name(name)
    return SKILL_ALIASES.get(normalized, normalized)


def _ensure_catalog_skill(db: Session, skill_name: str) -> Skill:
    normalized = normalize_skill_name(skill_name)
    existing = db.scalar(select(Skill).where(Skill.normalized_name == normalized))
    if existing is not None:
        return existing

    if normalized in DEFAULT_SKILL_CATALOG:
        canonical_name, category = DEFAULT_SKILL_CATALOG[normalized]
    elif normalized in CAREER_EXTRA_SKILLS:
        canonical_name, category = CAREER_EXTRA_SKILLS[normalized]
    else:
        canonical_name, category = skill_name, "Technical"

    new_skill = Skill(
        name=canonical_name,
        normalized_name=normalized,
        category=category,
        is_custom=False,
    )
    try:
        with db.begin_nested():
            db.add(new_skill)
            db.flush()
        return new_skill
    except IntegrityError:
        fetched = db.scalar(select(Skill).where(Skill.normalized_name == normalized))
        if fetched is None:
            raise
        return fetched


def ensure_career_roles_seeded(db: Session) -> list[CareerRole]:
    """Idempotently seed all default career roles and their required skill mappings."""
    existing_slugs = set(db.scalars(select(CareerRole.slug)).all())
    missing_seeds = [seed for seed in DEFAULT_CAREER_ROLES if seed.slug not in existing_slugs]

    if missing_seeds:
        for seed in missing_seeds:
            role = CareerRole(
                slug=seed.slug,
                title=seed.title,
                category=seed.category,
                description=seed.description,
                demand_level=seed.demand_level,
                typical_timeline=seed.typical_timeline,
                min_months=seed.min_months,
                max_months=seed.max_months,
                interest_keywords=list(seed.interest_keywords),
                is_active=True,
            )
            try:
                with db.begin_nested():
                    db.add(role)
                    db.flush()
            except IntegrityError:
                role = db.scalar(select(CareerRole).where(CareerRole.slug == seed.slug))
                if role is None:
                    raise

            existing_skill_ids = set(
                db.scalars(
                    select(CareerRoleSkill.skill_id).where(
                        CareerRoleSkill.career_role_id == role.id
                    )
                ).all()
            )

            for skill_seed in seed.skills:
                skill = _ensure_catalog_skill(db, skill_seed.skill_name)
                if skill.id in existing_skill_ids:
                    continue
                try:
                    with db.begin_nested():
                        db.add(
                            CareerRoleSkill(
                                career_role_id=role.id,
                                skill_id=skill.id,
                                required_proficiency=skill_seed.required_proficiency,
                                priority=skill_seed.priority,
                                weight=skill_seed.weight,
                            )
                        )
                        db.flush()
                except IntegrityError:
                    pass

        db.commit()
        logger.info(
            "Seeded default career roles catalog",
            extra={"seeded_count": len(missing_seeds)},
        )

    return list(
        db.scalars(
            select(CareerRole)
            .options(
                joinedload(CareerRole.role_skills).joinedload(CareerRoleSkill.skill)
            )
            .where(CareerRole.is_active.is_(True))
            .order_by(CareerRole.title.asc())
        )
        .unique()
        .all()
    )


def _get_required_profile(db: Session, user_id: int) -> UserProfile:
    profile = db.scalar(select(UserProfile).where(UserProfile.user_id == user_id))
    if profile is None:
        raise NotFoundError(
            message="Profile not found. Please complete onboarding first.",
            code="PROFILE_NOT_FOUND",
        )
    return profile


def _build_user_skill_proficiency_map(user_skills: list[UserSkill]) -> dict[str, int]:
    """Map both exact normalized skill names and canonical aliases to max user proficiency."""
    proficiency_map: dict[str, int] = {}
    for us in user_skills:
        raw_norm = normalize_skill_name(us.skill.name)
        canonical = _canonical_skill_key(us.skill.name)
        for key in (raw_norm, canonical):
            proficiency_map[key] = max(proficiency_map.get(key, 0), us.proficiency_level)
    return proficiency_map


def _is_role_matching_target(role: CareerRole, target_career: str) -> bool:
    normalized_target = normalize_skill_name(target_career)
    if not normalized_target:
        return False
    if normalized_target == normalize_skill_name(role.title):
        return True
    if normalized_target == role.slug:
        return True
    return ROLE_TITLE_ALIASES.get(normalized_target) == role.slug


def _calculate_interest_score(
    role: CareerRole,
    profile: UserProfile,
    is_target: bool,
) -> int:
    score = 0
    role_title_norm = normalize_skill_name(role.title)
    role_category_norm = normalize_skill_name(role.category)
    keywords = [normalize_skill_name(kw) for kw in (role.interest_keywords or [])]

    interests = [
        normalize_skill_name(item) for item in (profile.career_interests or []) if item
    ]

    direct_interest_match = False
    matched_keywords: set[str] = set()

    for interest in interests:
        if (
            interest == role_title_norm
            or ROLE_TITLE_ALIASES.get(interest) == role.slug
            or role_title_norm in interest
            or interest in role_title_norm
            or (len(interest) >= 4 and interest == role_category_norm)
        ):
            direct_interest_match = True
            continue

        for kw in keywords:
            if kw in interest or (len(interest) >= 4 and interest in kw):
                matched_keywords.add(kw)

    if direct_interest_match:
        score += 65
    elif matched_keywords:
        score += min(50, len(matched_keywords) * 25)

    if is_target:
        score += 40

    goal_norm = normalize_skill_name(profile.career_goal or "")
    if goal_norm:
        if role_title_norm in goal_norm or any(kw in goal_norm for kw in keywords):
            score += 15

    return min(score, 100)


def _build_reasons(
    role: CareerRole,
    profile: UserProfile,
    snapshot: list[CareerSkillSnapshotItem],
    is_target: bool,
) -> list[CareerReasonItem]:
    owned_skills = [item for item in snapshot if item.current_proficiency > 0]
    gap_skills = [item for item in snapshot if item.gap > 0]

    # 1. Strength reason
    if owned_skills:
        top_names = ", ".join(item.name for item in owned_skills[:3])
        strength_detail = (
            f"You already have a head start with {top_names}, which directly support this role."
        )
    elif is_target:
        strength_detail = (
            "This path aligns directly with your chosen target career goal, giving you clear direction."
        )
    else:
        strength_detail = (
            f"Your {profile.field_of_study} background provides a strong base to build toward {role.title}."
        )

    # 2. Opportunity reason
    if gap_skills:
        top_gaps = ", ".join(item.name for item in gap_skills[:2])
        opportunity_detail = (
            f"Focusing next on {top_gaps} will close your highest-priority gaps fastest."
        )
    else:
        opportunity_detail = (
            "You already meet the target proficiency across all core skills for this role."
        )

    # 3. Growth reason
    growth_detail = (
        f"{role.demand_level} market demand. With {profile.daily_learning_time} per day, "
        f"typical focused preparation takes {role.typical_timeline}."
    )

    return [
        CareerReasonItem(
            kind="strength",
            title="Relevant foundation",
            detail=strength_detail,
        ),
        CareerReasonItem(
            kind="opportunity",
            title="Clear skill-building focus",
            detail=opportunity_detail,
        ),
        CareerReasonItem(
            kind="growth",
            title="Strong growth trajectory",
            detail=growth_detail,
        ),
    ]


def _score_career_role(
    role: CareerRole,
    profile: UserProfile,
    user_skill_map: dict[str, int],
) -> CareerRecommendationItem:
    is_target = _is_role_matching_target(role, profile.target_career)

    snapshot_items: list[CareerSkillSnapshotItem] = []
    weighted_earned = 0.0
    total_weight = 0
    matched_skills_count = 0

    for role_skill in role.role_skills:
        skill = role_skill.skill
        canonical = _canonical_skill_key(skill.name)
        current_prof = user_skill_map.get(canonical, 0)
        required_prof = role_skill.required_proficiency
        gap = max(required_prof - current_prof, 0)

        if current_prof >= required_prof:
            skill_status = "met"
        elif current_prof > 0:
            skill_status = "partial"
        else:
            skill_status = "missing"

        if current_prof > 0:
            matched_skills_count += 1

        readiness_ratio = min(current_prof / required_prof, 1.0)
        readiness_pct = round(readiness_ratio * 100)

        weighted_earned += readiness_ratio * role_skill.weight
        total_weight += role_skill.weight

        snapshot_items.append(
            CareerSkillSnapshotItem(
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
            )
        )

    # Show highest-priority and largest-gap skills first for clear next actions
    snapshot_items.sort(
        key=lambda item: (
            _PRIORITY_ORDER.get(item.priority, 99),
            -item.gap,
            -item.weight,
            item.name.lower(),
        )
    )

    skill_match_score = (
        round((weighted_earned / total_weight) * 100) if total_weight > 0 else 0
    )
    interest_match_score = _calculate_interest_score(role, profile, is_target)
    match_percentage = round(0.75 * skill_match_score + 0.25 * interest_match_score)

    reasons = _build_reasons(role, profile, snapshot_items, is_target)

    required_skill_names = [
        item.name
        for item in sorted(
            snapshot_items,
            key=lambda s: (_PRIORITY_ORDER.get(s.priority, 99), -s.weight, s.name.lower()),
        )
    ]

    return CareerRecommendationItem(
        id=role.id,
        slug=role.slug,
        title=role.title,
        category=role.category,
        description=role.description,
        demand_level=role.demand_level,
        typical_timeline=role.typical_timeline,
        min_months=role.min_months,
        max_months=role.max_months,
        match_percentage=match_percentage,
        skill_match_score=skill_match_score,
        interest_match_score=interest_match_score,
        is_target_career=is_target,
        matched_skills_count=matched_skills_count,
        total_required_skills=len(snapshot_items),
        required_skills=required_skill_names,
        skill_snapshot=snapshot_items,
        reasons=reasons,
    )


def _build_goal_summary(
    target_career: str,
    scored_roles: list[CareerRecommendationItem],
) -> CurrentCareerGoalSummary:
    matched = next((item for item in scored_roles if item.is_target_career), None)
    if matched is None:
        return CurrentCareerGoalSummary(
            target_career=target_career,
            matched_role_slug=None,
            match_percentage=None,
            alignment_summary=(
                f"You set a custom target career ({target_career}). "
                "Explore closely related roles below to build transferable core skills."
            ),
        )

    if matched.match_percentage >= 75:
        summary = "Your current profile shows a strong alignment with this path."
    elif matched.match_percentage >= 45:
        summary = (
            "You have a solid starting foundation for this path with clear skills to level up."
        )
    else:
        summary = (
            "You are at an early stage for this path — closing the top core skills will raise readiness quickly."
        )

    return CurrentCareerGoalSummary(
        target_career=target_career,
        matched_role_slug=matched.slug,
        match_percentage=matched.match_percentage,
        alignment_summary=summary,
    )


def list_career_roles(
    db: Session,
    category: str | None = None,
    search: str | None = None,
) -> CareerRoleCatalogResponse:
    """List all active career roles in the master catalog with optional category/search filters."""
    roles = ensure_career_roles_seeded(db)

    filtered = roles
    if category and category.strip():
        cat_norm = normalize_skill_name(category)
        filtered = [
            role
            for role in filtered
            if normalize_skill_name(role.category) == cat_norm
        ]

    if search and search.strip():
        search_norm = normalize_skill_name(search)
        filtered = [
            role
            for role in filtered
            if search_norm in normalize_skill_name(role.title)
            or search_norm in normalize_skill_name(role.description)
            or search_norm in normalize_skill_name(role.category)
        ]

    items = [
        CareerRoleCatalogItem(
            id=role.id,
            slug=role.slug,
            title=role.title,
            category=role.category,
            description=role.description,
            demand_level=role.demand_level,
            typical_timeline=role.typical_timeline,
            min_months=role.min_months,
            max_months=role.max_months,
            required_skills=[
                rs.skill.name
                for rs in sorted(
                    role.role_skills,
                    key=lambda r: (_PRIORITY_ORDER.get(r.priority, 99), -r.weight, r.skill.name.lower()),
                )
            ],
        )
        for role in filtered
    ]
    return CareerRoleCatalogResponse(roles=items, total=len(items))


def get_career_recommendations(
    db: Session,
    user: User,
    limit: int | None = None,
    category: str | None = None,
) -> CareerRecommendationsResponse:
    """Score and rank career roles against the authenticated user's profile and skills."""
    profile = _get_required_profile(db, user.id)
    roles = ensure_career_roles_seeded(db)
    user_skills = fetch_user_skills(db, user.id)
    user_skill_map = _build_user_skill_proficiency_map(user_skills)

    scored_all = [_score_career_role(role, profile, user_skill_map) for role in roles]
    scored_all.sort(
        key=lambda item: (
            -item.match_percentage,
            -item.skill_match_score,
            item.title.lower(),
        )
    )

    goal_summary = _build_goal_summary(profile.target_career, scored_all)

    recommendations = scored_all
    if category and category.strip():
        cat_norm = normalize_skill_name(category)
        recommendations = [
            item
            for item in recommendations
            if normalize_skill_name(item.category) == cat_norm
        ]

    if limit is not None:
        recommendations = recommendations[:limit]

    return CareerRecommendationsResponse(
        current_goal=goal_summary,
        recommendations=recommendations,
        total=len(recommendations),
    )


def get_career_role_detail(
    db: Session,
    user: User,
    career_slug: str,
) -> CareerRecommendationItem:
    """Return personalized compatibility details and skill snapshot for a single career role."""
    profile = _get_required_profile(db, user.id)
    roles = ensure_career_roles_seeded(db)

    normalized_slug = career_slug.strip().lower()
    role = next((r for r in roles if r.slug == normalized_slug), None)
    if role is None:
        raise NotFoundError(
            message="Career role not found.",
            code="CAREER_ROLE_NOT_FOUND",
        )

    user_skills = fetch_user_skills(db, user.id)
    user_skill_map = _build_user_skill_proficiency_map(user_skills)
    return _score_career_role(role, profile, user_skill_map)


def select_target_career(
    db: Session,
    user: User,
    career_slug: str,
) -> SelectTargetCareerResponse:
    """Switch the authenticated user's active target career to a verified catalog role."""
    profile = _get_required_profile(db, user.id)
    roles = ensure_career_roles_seeded(db)

    normalized_slug = career_slug.strip().lower()
    role = next((r for r in roles if r.slug == normalized_slug), None)
    if role is None:
        raise NotFoundError(
            message="Career role not found.",
            code="CAREER_ROLE_NOT_FOUND",
        )

    profile.target_career = role.title
    db.commit()
    db.refresh(profile)

    logger.info(
        "User target career updated",
        extra={
            "user_id": user.id,
            "career_slug": role.slug,
            "target_career": role.title,
        },
    )

    user_skills = fetch_user_skills(db, user.id)
    user_skill_map = _build_user_skill_proficiency_map(user_skills)
    scored_role = _score_career_role(role, profile, user_skill_map)

    return SelectTargetCareerResponse(
        message=f"Target career updated to {role.title}.",
        target_career=profile.target_career,
        selected_role=scored_role,
    )