from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Skill, UserProfile, UserSkill

STRONG_PASSWORD = "CareerOrbit#2026"


from tests.helpers import register_and_verify_user


def _register_and_get_csrf(client: TestClient, email: str) -> tuple[int, str]:
    """Register and OTP-verify a fresh user, returning (user_id, csrf_token)."""
    return register_and_verify_user(client, email, STRONG_PASSWORD)


def _sample_onboarding_payload(**overrides: Any) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "full_name": "  Sai   Ganesh  ",
        "education_level": "undergraduate",
        "field_of_study": "B.Tech Computer Science",
        "degree": "B.Tech",
        "branch": "CSE",
        "graduation_year": 2027,
        "skills": [
            "Python",
            {"name": "SQL", "proficiency_level": 4},
            "python",
            "Docker",
        ],
        "career_interests": [
            "Data Engineer",
            "AI / ML Engineer",
            "data engineer",
        ],
        "target_career": "AI / ML Engineer",
        "daily_learning_time": "2-3 hours",
        "career_goal": "Build strong Data Engineering and AI projects before graduation.",
    }
    payload.update(overrides)
    return payload


def test_onboarding_endpoints_require_authentication(client: TestClient) -> None:
    get_res = client.get("/api/v1/onboarding")
    assert get_res.status_code == 401
    assert get_res.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"

    put_res = client.put(
        "/api/v1/onboarding",
        json=_sample_onboarding_payload(),
    )
    assert put_res.status_code == 401
    assert put_res.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_get_onboarding_before_completion_returns_false_and_null_profile(
    client: TestClient,
) -> None:
    _register_and_get_csrf(client, "newstudent@example.com")

    response = client.get("/api/v1/onboarding")
    assert response.status_code == 200
    assert response.headers.get("cache-control") == "no-store"

    body = response.json()
    assert body["onboarding_completed"] is False
    assert body["profile"] is None


def test_put_onboarding_enforces_csrf_protection(client: TestClient) -> None:
    _register_and_get_csrf(client, "csrfstudent@example.com")

    # Missing CSRF token -> 403
    missing_csrf_res = client.put(
        "/api/v1/onboarding",
        json=_sample_onboarding_payload(),
    )
    assert missing_csrf_res.status_code == 403
    assert missing_csrf_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    # Wrong CSRF token -> 403
    wrong_csrf_res = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": "wrong-csrf-token"},
        json=_sample_onboarding_payload(),
    )
    assert wrong_csrf_res.status_code == 403
    assert wrong_csrf_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"


def test_submit_onboarding_persists_normalized_profile_and_skills(
    client: TestClient,
    db_session: Session,
) -> None:
    user_id, csrf_token = _register_and_get_csrf(client, "onboarded@example.com")

    put_res = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_token},
        json=_sample_onboarding_payload(),
    )
    assert put_res.status_code == 200
    assert put_res.headers.get("cache-control") == "no-store"

    body = put_res.json()
    assert body["message"] == "Onboarding profile saved successfully."

    profile = body["profile"]
    assert profile["user_id"] == user_id
    assert profile["full_name"] == "Sai Ganesh"
    assert profile["education_level"] == "undergraduate"
    assert profile["field_of_study"] == "B.Tech Computer Science"
    assert profile["degree"] == "B.Tech"
    assert profile["branch"] == "CSE"
    assert profile["graduation_year"] == 2027
    assert profile["career_interests"] == ["Data Engineer", "AI / ML Engineer"]
    assert profile["target_career"] == "AI / ML Engineer"
    assert profile["daily_learning_time"] == "2–3 hours"
    assert profile["daily_learning_minutes"] == 150
    assert profile["onboarding_completed"] is True
    assert profile["onboarding_completed_at"] is not None

    # Skills should be deduplicated and returned sorted alphabetically
    skills = profile["skills"]
    assert len(skills) == 3
    assert [s["name"] for s in skills] == ["Docker", "Python", "SQL"]

    skills_by_name = {s["name"]: s for s in skills}
    assert skills_by_name["Docker"]["is_custom"] is True
    assert skills_by_name["Docker"]["category"] == "Custom"
    assert skills_by_name["Docker"]["proficiency_level"] == 2

    assert skills_by_name["Python"]["is_custom"] is False
    assert skills_by_name["Python"]["category"] == "Programming"
    assert skills_by_name["Python"]["proficiency_level"] == 2

    assert skills_by_name["SQL"]["is_custom"] is False
    assert skills_by_name["SQL"]["category"] == "Data & Databases"
    assert skills_by_name["SQL"]["proficiency_level"] == 4

    # Verify PostgreSQL persistence directly
    db_profile = db_session.scalar(
        select(UserProfile).where(UserProfile.user_id == user_id)
    )
    assert db_profile is not None
    assert db_profile.onboarding_completed is True

    db_user_skills_count = db_session.scalar(
        select(func.count()).select_from(UserSkill).where(UserSkill.user_id == user_id)
    )
    assert db_user_skills_count == 3

    # Follow-up GET should return completed status and same profile
    get_res = client.get("/api/v1/onboarding")
    assert get_res.status_code == 200
    assert get_res.json()["onboarding_completed"] is True
    assert get_res.json()["profile"]["id"] == profile["id"]


def test_update_onboarding_upserts_profile_and_diffs_user_skills(
    client: TestClient,
    db_session: Session,
) -> None:
    user_id, csrf_token = _register_and_get_csrf(client, "updater@example.com")

    first_res = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_token},
        json=_sample_onboarding_payload(),
    )
    assert first_res.status_code == 200
    first_completed_at = first_res.json()["profile"]["onboarding_completed_at"]

    # Update profile: remove Docker, upgrade Python to 5, keep SQL at 4, add FastAPI
    updated_payload = _sample_onboarding_payload(
        target_career="Data Engineer",
        daily_learning_time="3-4 hours",
        skills=[
            {"name": "Python", "proficiency_level": 5},
            {"name": "SQL", "proficiency_level": 4},
            {"name": "FastAPI", "proficiency_level": 3},
        ],
    )
    second_res = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_token},
        json=updated_payload,
    )
    assert second_res.status_code == 200

    updated_profile = second_res.json()["profile"]
    assert updated_profile["target_career"] == "Data Engineer"
    assert updated_profile["daily_learning_time"] == "3–4 hours"
    assert updated_profile["daily_learning_minutes"] == 210
    assert updated_profile["onboarding_completed_at"] == first_completed_at

    skills_by_name = {s["name"]: s for s in updated_profile["skills"]}
    assert sorted(skills_by_name.keys()) == ["FastAPI", "Python", "SQL"]
    assert skills_by_name["Python"]["proficiency_level"] == 5
    assert skills_by_name["SQL"]["proficiency_level"] == 4
    assert skills_by_name["FastAPI"]["proficiency_level"] == 3
    assert skills_by_name["FastAPI"]["is_custom"] is True

    # Ensure strictly 1 UserProfile row and 3 UserSkill rows exist for this user
    profile_count = db_session.scalar(
        select(func.count())
        .select_from(UserProfile)
        .where(UserProfile.user_id == user_id)
    )
    user_skill_count = db_session.scalar(
        select(func.count())
        .select_from(UserSkill)
        .where(UserSkill.user_id == user_id)
    )
    assert profile_count == 1
    assert user_skill_count == 3


def test_onboarding_isolates_users_and_reuses_shared_skill_catalog(
    client: TestClient,
    db_session: Session,
) -> None:
    # User A completes onboarding with default + custom skill
    user_a_id, csrf_a = _register_and_get_csrf(client, "user.a@example.com")
    res_a = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_a},
        json=_sample_onboarding_payload(
            full_name="User Alpha",
            skills=["Python", "Kubernetes"],
        ),
    )
    assert res_a.status_code == 200

    # Switch to a fresh User B session
    client.cookies.clear()
    user_b_id, csrf_b = _register_and_get_csrf(client, "user.b@example.com")

    # User B must never see User A's onboarding data
    get_b_initial = client.get("/api/v1/onboarding")
    assert get_b_initial.status_code == 200
    assert get_b_initial.json()["onboarding_completed"] is False
    assert get_b_initial.json()["profile"] is None

    # User B submits same skills in different casing
    res_b = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_b},
        json=_sample_onboarding_payload(
            full_name="User Beta",
            skills=["python", "kubernetes"],
        ),
    )
    assert res_b.status_code == 200
    assert res_b.json()["profile"]["user_id"] == user_b_id
    assert res_b.json()["profile"]["user_id"] != user_a_id
    assert res_b.json()["profile"]["full_name"] == "User Beta"

    # Master skills catalog should contain only 2 unique rows, reused by both users
    python_rows = db_session.scalar(
        select(func.count())
        .select_from(Skill)
        .where(Skill.normalized_name == "python")
    )
    k8s_rows = db_session.scalar(
        select(func.count())
        .select_from(Skill)
        .where(Skill.normalized_name == "kubernetes")
    )
    assert python_rows == 1
    assert k8s_rows == 1


def test_onboarding_rejects_mass_assignment_and_invalid_inputs(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "validator@example.com")

    # Attempt to inject another user's ID (mass-assignment attack)
    injected_res = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_token},
        json=_sample_onboarding_payload(user_id=999),
    )
    assert injected_res.status_code == 422
    assert injected_res.json()["error"]["code"] == "VALIDATION_ERROR"

    # Out-of-range skill proficiency (must be 1..5)
    invalid_prof_res = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_token},
        json=_sample_onboarding_payload(
            skills=[{"name": "Python", "proficiency_level": 6}]
        ),
    )
    assert invalid_prof_res.status_code == 422
    assert invalid_prof_res.json()["error"]["code"] == "VALIDATION_ERROR"

    # Empty skills list rejected
    empty_skills_res = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_token},
        json=_sample_onboarding_payload(skills=[]),
    )
    assert empty_skills_res.status_code == 422
    assert empty_skills_res.json()["error"]["code"] == "VALIDATION_ERROR"