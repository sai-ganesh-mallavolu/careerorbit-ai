from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictError, NotFoundError
from app.core.logging import get_logger
from app.models.profile import UserProfile
from app.models.skill import Skill, UserSkill
from app.models.user import User
from app.schemas.onboarding import SkillInput, UserSkillResponse
from app.schemas.profile import (
    AddUserSkillRequest,
    ProfileResponse,
    ProfileUpdateRequest,
    SkillCatalogItemResponse,
    SkillCatalogResponse,
    UpdateUserSkillRequest,
    UserSkillActionResponse,
    UserSkillDeleteResponse,
)
from app.services.onboarding_service import (
    DEFAULT_SKILL_CATALOG,
    fetch_user_skills,
    get_or_create_skills,
    normalize_skill_name,
)

logger = get_logger(__name__)


def calculate_profile_completeness(
    profile: UserProfile,
    skill_count: int,
) -> int:
    """Compute a deterministic 0-100% profile completeness score."""
    score = 0

    if profile.full_name and profile.full_name.strip():
        score += 10
    if profile.education_level and profile.education_level.strip():
        score += 10
    if profile.field_of_study and profile.field_of_study.strip():
        score += 10
    if profile.graduation_year:
        score += 10
    if profile.target_career and profile.target_career.strip():
        score += 10
    if profile.daily_learning_time and profile.daily_learning_time.strip():
        score += 10
    if profile.career_goal and len(profile.career_goal.strip()) >= 10:
        score += 10
    if profile.career_interests and len(profile.career_interests) > 0:
        score += 10
    if skill_count > 0:
        score += 10
    if profile.location and profile.location.strip():
        score += 5
    if (profile.degree and profile.degree.strip()) or (
        profile.branch and profile.branch.strip()
    ):
        score += 5

    return min(score, 100)


def _get_required_profile(db: Session, user_id: int) -> UserProfile:
    profile = db.scalar(
        select(UserProfile).where(UserProfile.user_id == user_id)
    )
    if profile is None:
        raise NotFoundError(
            message="Profile not found. Please complete onboarding first.",
            code="PROFILE_NOT_FOUND",
        )
    return profile


def _serialize_user_skill(user_skill: UserSkill) -> UserSkillResponse:
    return UserSkillResponse(
        skill_id=user_skill.skill_id,
        name=user_skill.skill.name,
        category=user_skill.skill.category,
        is_custom=user_skill.skill.is_custom,
        proficiency_level=user_skill.proficiency_level,
    )


def _build_full_profile_response(
    user: User,
    profile: UserProfile,
    user_skills: list[UserSkill],
) -> ProfileResponse:
    sorted_skills = sorted(
        user_skills,
        key=lambda us: us.skill.name.lower(),
    )
    skill_responses = [_serialize_user_skill(us) for us in sorted_skills]
    completeness = calculate_profile_completeness(profile, len(skill_responses))

    return ProfileResponse(
        id=profile.id,
        user_id=profile.user_id,
        email=user.email,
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
        profile_completeness=completeness,
        skills=skill_responses,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


def _count_user_skills(db: Session, user_id: int) -> int:
    count = db.scalar(
        select(func.count())
        .select_from(UserSkill)
        .where(UserSkill.user_id == user_id)
    )
    return int(count or 0)


def get_user_profile(db: Session, user: User) -> ProfileResponse:
    """Return the authenticated user's complete profile, skills, and completeness score."""
    profile = _get_required_profile(db, user.id)
    user_skills = fetch_user_skills(db, user.id)
    return _build_full_profile_response(user, profile, user_skills)


def update_user_profile(
    db: Session,
    user: User,
    payload: ProfileUpdateRequest,
) -> ProfileResponse:
    """Partially update the authenticated user's profile fields."""
    profile = _get_required_profile(db, user.id)
    fields_to_update = payload.model_fields_set

    simple_fields = (
        "full_name",
        "education_level",
        "field_of_study",
        "degree",
        "branch",
        "graduation_year",
        "location",
        "target_career",
        "career_goal",
    )

    for field_name in simple_fields:
        if field_name in fields_to_update:
            setattr(profile, field_name, getattr(payload, field_name))

    if "career_interests" in fields_to_update and payload.career_interests is not None:
        profile.career_interests = list(payload.career_interests)

    if (
        "daily_learning_time" in fields_to_update
        and payload.daily_learning_time is not None
        and payload.daily_learning_minutes is not None
    ):
        profile.daily_learning_time = payload.daily_learning_time
        profile.daily_learning_minutes = payload.daily_learning_minutes

    db.commit()
    db.refresh(profile)

    logger.info(
        "User profile updated",
        extra={
            "user_id": user.id,
            "updated_fields": sorted(fields_to_update),
        },
    )

    user_skills = fetch_user_skills(db, user.id)
    return _build_full_profile_response(user, profile, user_skills)


def add_user_skill(
    db: Session,
    user: User,
    payload: AddUserSkillRequest,
) -> UserSkillActionResponse:
    """Add a single skill (catalog or custom) with proficiency to the user's profile."""
    profile = _get_required_profile(db, user.id)

    skill_input = SkillInput(
        name=payload.name,
        proficiency_level=payload.proficiency_level,
    )
    skill_map = get_or_create_skills(db, [skill_input])
    skill = skill_map[normalize_skill_name(payload.name)]

    existing = db.scalar(
        select(UserSkill).where(
            UserSkill.user_id == user.id,
            UserSkill.skill_id == skill.id,
        )
    )
    if existing is not None:
        raise ConflictError(
            message=f"'{skill.name}' is already added to your profile.",
            code="SKILL_ALREADY_ADDED",
        )

    new_user_skill = UserSkill(
        user_id=user.id,
        skill_id=skill.id,
        proficiency_level=payload.proficiency_level,
    )
    db.add(new_user_skill)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ConflictError(
            message=f"'{skill.name}' is already added to your profile.",
            code="SKILL_ALREADY_ADDED",
        )

    db.refresh(new_user_skill)
    new_user_skill.skill = skill

    completeness = calculate_profile_completeness(
        profile,
        _count_user_skills(db, user.id),
    )

    logger.info(
        "Skill added to user profile",
        extra={
            "user_id": user.id,
            "skill_id": skill.id,
            "proficiency_level": new_user_skill.proficiency_level,
        },
    )

    return UserSkillActionResponse(
        message="Skill added to profile successfully.",
        skill=_serialize_user_skill(new_user_skill),
        profile_completeness=completeness,
    )


def update_user_skill(
    db: Session,
    user: User,
    skill_id: int,
    payload: UpdateUserSkillRequest,
) -> UserSkillActionResponse:
    """Update proficiency level (1-5) for a skill owned by the authenticated user."""
    profile = _get_required_profile(db, user.id)

    user_skill = db.scalars(
        select(UserSkill)
        .options(joinedload(UserSkill.skill))
        .where(
            UserSkill.user_id == user.id,
            UserSkill.skill_id == skill_id,
        )
    ).first()

    if user_skill is None:
        raise NotFoundError(
            message="Skill not found in your profile.",
            code="USER_SKILL_NOT_FOUND",
        )

    user_skill.proficiency_level = payload.proficiency_level
    db.commit()
    db.refresh(user_skill)

    completeness = calculate_profile_completeness(
        profile,
        _count_user_skills(db, user.id),
    )

    logger.info(
        "User skill proficiency updated",
        extra={
            "user_id": user.id,
            "skill_id": skill_id,
            "proficiency_level": user_skill.proficiency_level,
        },
    )

    return UserSkillActionResponse(
        message="Skill proficiency updated successfully.",
        skill=_serialize_user_skill(user_skill),
        profile_completeness=completeness,
    )


def delete_user_skill(
    db: Session,
    user: User,
    skill_id: int,
) -> UserSkillDeleteResponse:
    """Remove a skill from the authenticated user's profile."""
    profile = _get_required_profile(db, user.id)

    user_skill = db.scalar(
        select(UserSkill).where(
            UserSkill.user_id == user.id,
            UserSkill.skill_id == skill_id,
        )
    )
    if user_skill is None:
        raise NotFoundError(
            message="Skill not found in your profile.",
            code="USER_SKILL_NOT_FOUND",
        )

    db.delete(user_skill)
    db.commit()

    completeness = calculate_profile_completeness(
        profile,
        _count_user_skills(db, user.id),
    )

    logger.info(
        "Skill removed from user profile",
        extra={
            "user_id": user.id,
            "skill_id": skill_id,
        },
    )

    return UserSkillDeleteResponse(
        message="Skill removed from profile successfully.",
        deleted_skill_id=skill_id,
        profile_completeness=completeness,
    )


def list_skill_catalog(
    db: Session,
    search: str | None = None,
    include_custom: bool = True,
) -> SkillCatalogResponse:
    """Return available skills from the catalog, seeding default skills if missing."""
    default_keys = list(DEFAULT_SKILL_CATALOG.keys())
    existing_defaults = set(
        db.scalars(
            select(Skill.normalized_name).where(
                Skill.normalized_name.in_(default_keys)
            )
        ).all()
    )

    missing_keys = [key for key in default_keys if key not in existing_defaults]
    if missing_keys:
        for key in missing_keys:
            canonical_name, category = DEFAULT_SKILL_CATALOG[key]
            try:
                with db.begin_nested():
                    db.add(
                        Skill(
                            name=canonical_name,
                            normalized_name=key,
                            category=category,
                            is_custom=False,
                        )
                    )
                    db.flush()
            except IntegrityError:
                pass
        db.commit()

    query = select(Skill)
    if not include_custom:
        query = query.where(Skill.is_custom.is_(False))

    if search and search.strip():
        cleaned_search = normalize_skill_name(search)
        query = query.where(Skill.normalized_name.contains(cleaned_search))

    skills = db.scalars(query.order_by(Skill.name.asc())).all()
    items = [
        SkillCatalogItemResponse(
            id=skill.id,
            name=skill.name,
            category=skill.category,
            is_custom=skill.is_custom,
        )
        for skill in skills
    ]
    return SkillCatalogResponse(skills=items, total=len(items))