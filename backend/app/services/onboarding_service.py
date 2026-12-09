from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.logging import get_logger
from app.models.profile import UserProfile
from app.models.skill import Skill, UserSkill
from app.models.user import User
from app.schemas.onboarding import (
    OnboardingProfileResponse,
    OnboardingStatusResponse,
    OnboardingSubmitRequest,
    SkillInput,
    UserSkillResponse,
)

logger = get_logger(__name__)

# Canonical default skills matching the frontend onboarding catalog
DEFAULT_SKILL_CATALOG: dict[str, tuple[str, str]] = {
    "python": ("Python", "Programming"),
    "java": ("Java", "Programming"),
    "javascript": ("JavaScript", "Programming"),
    "typescript": ("TypeScript", "Programming"),
    "react": ("React", "Frontend"),
    "node.js": ("Node.js", "Backend"),
    "sql": ("SQL", "Data & Databases"),
    "git & github": ("Git & GitHub", "Tools"),
    "data structures & algorithms": (
        "Data Structures & Algorithms",
        "Computer Science",
    ),
    "machine learning": ("Machine Learning", "AI & ML"),
    "cloud": ("Cloud", "Cloud & DevOps"),
    "communication": ("Communication", "Professional"),
}


def normalize_skill_name(name: str) -> str:
    return " ".join(name.strip().split()).lower()


def get_or_create_skills(
    db: Session,
    skill_inputs: list[SkillInput],
) -> dict[str, Skill]:
    """Fetch existing skills or safely create missing ones without duplicate races."""
    normalized_keys = [normalize_skill_name(item.name) for item in skill_inputs]

    existing_skills = db.scalars(
        select(Skill).where(Skill.normalized_name.in_(normalized_keys))
    ).all()
    skill_map: dict[str, Skill] = {
        skill.normalized_name: skill for skill in existing_skills
    }

    for item in skill_inputs:
        normalized = normalize_skill_name(item.name)
        if normalized in skill_map:
            continue

        default_entry = DEFAULT_SKILL_CATALOG.get(normalized)
        if default_entry is not None:
            canonical_name, category = default_entry
            is_custom = False
        else:
            canonical_name = item.name
            category = "Custom"
            is_custom = True

        new_skill = Skill(
            name=canonical_name,
            normalized_name=normalized,
            category=category,
            is_custom=is_custom,
        )

        # Savepoint protects the outer transaction if another user inserts the same skill concurrently
        try:
            with db.begin_nested():
                db.add(new_skill)
                db.flush()
            skill_map[normalized] = new_skill
        except IntegrityError:
            fetched = db.scalar(
                select(Skill).where(Skill.normalized_name == normalized)
            )
            if fetched is None:
                raise
            skill_map[normalized] = fetched

    return skill_map


def _build_profile_response(
    profile: UserProfile,
    user_skills: list[UserSkill],
) -> OnboardingProfileResponse:
    """Serialize UserProfile and joined UserSkill rows into a clean API response."""
    sorted_skills = sorted(
        user_skills,
        key=lambda us: us.skill.name.lower(),
    )

    skill_responses = [
        UserSkillResponse(
            skill_id=us.skill_id,
            name=us.skill.name,
            category=us.skill.category,
            is_custom=us.skill.is_custom,
            proficiency_level=us.proficiency_level,
        )
        for us in sorted_skills
    ]

    return OnboardingProfileResponse(
        id=profile.id,
        user_id=profile.user_id,
        full_name=profile.full_name,
        education_level=profile.education_level,
        field_of_study=profile.field_of_study,
        degree=profile.degree,
        branch=profile.branch,
        graduation_year=profile.graduation_year,
        location=profile.location,
        career_interests=list(profile.career_interests or []),
        target_career=profile.target_career,
        daily_learning_time=profile.daily_learning_time,
        daily_learning_minutes=profile.daily_learning_minutes,
        career_goal=profile.career_goal,
        onboarding_completed=profile.onboarding_completed,
        onboarding_completed_at=profile.onboarding_completed_at,
        skills=skill_responses,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


def fetch_user_skills(db: Session, user_id: int) -> list[UserSkill]:
    return list(
        db.scalars(
            select(UserSkill)
            .options(joinedload(UserSkill.skill))
            .where(UserSkill.user_id == user_id)
        ).all()
    )


def get_user_onboarding_profile(
    db: Session,
    user_id: int,
) -> OnboardingProfileResponse | None:
    """Return the authenticated user's saved onboarding profile, or None if not yet created."""
    profile = db.scalar(
        select(UserProfile).where(UserProfile.user_id == user_id)
    )
    if profile is None:
        return None

    user_skills = fetch_user_skills(db, user_id)
    return _build_profile_response(profile, user_skills)


def get_user_onboarding_status(
    db: Session,
    user_id: int,
) -> OnboardingStatusResponse:
    """Return whether the user has completed onboarding along with their profile if present."""
    profile = get_user_onboarding_profile(db, user_id)
    return OnboardingStatusResponse(
        onboarding_completed=bool(profile and profile.onboarding_completed),
        profile=profile,
    )


def upsert_user_onboarding(
    db: Session,
    user: User,
    payload: OnboardingSubmitRequest,
) -> OnboardingProfileResponse:
    """Create or update the authenticated user's onboarding profile and normalized skills."""
    now = datetime.now(timezone.utc)

    profile = db.scalar(
        select(UserProfile).where(UserProfile.user_id == user.id)
    )

    if profile is None:
        profile = UserProfile(
            user_id=user.id,
            full_name=payload.full_name,
            education_level=payload.education_level,
            field_of_study=payload.field_of_study,
            degree=payload.degree,
            branch=payload.branch,
            graduation_year=payload.graduation_year,
            location=payload.location,
            career_interests=list(payload.career_interests),
            target_career=payload.target_career,
            daily_learning_time=payload.daily_learning_time,
            daily_learning_minutes=payload.daily_learning_minutes,
            career_goal=payload.career_goal,
            onboarding_completed=True,
            onboarding_completed_at=now,
        )
        db.add(profile)
    else:
        profile.full_name = payload.full_name
        profile.education_level = payload.education_level
        profile.field_of_study = payload.field_of_study
        profile.degree = payload.degree
        profile.branch = payload.branch
        profile.graduation_year = payload.graduation_year
        profile.location = payload.location
        profile.career_interests = list(payload.career_interests)
        profile.target_career = payload.target_career
        profile.daily_learning_time = payload.daily_learning_time
        profile.daily_learning_minutes = payload.daily_learning_minutes
        profile.career_goal = payload.career_goal
        profile.onboarding_completed = True
        if profile.onboarding_completed_at is None:
            profile.onboarding_completed_at = now

    # Resolve master skill records (creates default/custom skills safely if missing)
    skill_map = get_or_create_skills(db, payload.skills)

    # Target mapping: skill_id -> proficiency_level
    desired_skills: dict[int, int] = {
        skill_map[normalize_skill_name(item.name)].id: item.proficiency_level
        for item in payload.skills
    }

    existing_user_skills = db.scalars(
        select(UserSkill).where(UserSkill.user_id == user.id)
    ).all()
    existing_by_skill_id: dict[int, UserSkill] = {
        us.skill_id: us for us in existing_user_skills
    }

    # Remove skills the user deselected
    for skill_id, existing_row in existing_by_skill_id.items():
        if skill_id not in desired_skills:
            db.delete(existing_row)

    # Update proficiency on retained skills or insert newly selected skills
    for skill_id, proficiency in desired_skills.items():
        if skill_id in existing_by_skill_id:
            if existing_by_skill_id[skill_id].proficiency_level != proficiency:
                existing_by_skill_id[skill_id].proficiency_level = proficiency
        else:
            db.add(
                UserSkill(
                    user_id=user.id,
                    skill_id=skill_id,
                    proficiency_level=proficiency,
                )
            )

    db.commit()
    db.refresh(profile)

    logger.info(
        "User onboarding saved",
        extra={
            "user_id": user.id,
            "target_career": profile.target_career,
            "skill_count": len(desired_skills),
        },
    )

    updated_skills = fetch_user_skills(db, user.id)
    return _build_profile_response(profile, updated_skills)