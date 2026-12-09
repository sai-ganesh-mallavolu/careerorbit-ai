from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import UserProfile, UserSkill

STRONG_PASSWORD = "CareerOrbit#2026"


from tests.helpers import register_and_verify_user


def _register_and_get_csrf(client: TestClient, email: str) -> tuple[int, str]:
    """Register and OTP-verify a fresh user, returning (user_id, csrf_token)."""
    return register_and_verify_user(client, email, STRONG_PASSWORD)


def _complete_onboarding(
    client: TestClient,
    csrf_token: str,
    **overrides: Any,
) -> dict[str, Any]:
    """Submit a valid onboarding payload and return the created profile dict."""
    payload: dict[str, Any] = {
        "full_name": "Sai Ganesh",
        "education_level": "undergraduate",
        "field_of_study": "B.Tech Computer Science",
        "graduation_year": 2027,
        "skills": ["Python"],
        "career_interests": ["Data Engineer"],
        "target_career": "AI / ML Engineer",
        "daily_learning_time": "1-2 hours",
        "career_goal": "Build strong Data Engineering and AI projects before graduation.",
    }
    payload.update(overrides)

    response = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_token},
        json=payload,
    )
    assert response.status_code == 200
    return response.json()["profile"]


def test_profile_and_skills_endpoints_require_authentication(
    client: TestClient,
) -> None:
    endpoints = [
        ("GET", "/api/v1/profile", None),
        ("PATCH", "/api/v1/profile", {"location": "Hyderabad"}),
        ("POST", "/api/v1/profile/skills", {"name": "Docker", "proficiency_level": 3}),
        ("PATCH", "/api/v1/profile/skills/1", {"proficiency_level": 4}),
        ("DELETE", "/api/v1/profile/skills/1", None),
        ("GET", "/api/v1/skills/catalog", None),
    ]

    for method, path, body in endpoints:
        response = client.request(method, path, json=body)
        assert response.status_code == 401
        assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_profile_returns_404_before_onboarding_completed(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "no.profile@example.com")

    get_res = client.get("/api/v1/profile")
    assert get_res.status_code == 404
    assert get_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"

    patch_res = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={"location": "Hyderabad"},
    )
    assert patch_res.status_code == 404
    assert patch_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"

    add_skill_res = client.post(
        "/api/v1/profile/skills",
        headers={"X-CSRF-Token": csrf_token},
        json={"name": "Python", "proficiency_level": 3},
    )
    assert add_skill_res.status_code == 404
    assert add_skill_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"


def test_profile_and_skill_mutations_enforce_csrf(client: TestClient) -> None:
    _, csrf_token = _register_and_get_csrf(client, "csrf.profile@example.com")
    profile = _complete_onboarding(client, csrf_token)
    python_skill_id = profile["skills"][0]["skill_id"]

    # Missing CSRF token on all state-changing routes -> 403
    patch_res = client.patch("/api/v1/profile", json={"location": "Hyderabad"})
    assert patch_res.status_code == 403
    assert patch_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    post_skill_res = client.post(
        "/api/v1/profile/skills",
        json={"name": "SQL", "proficiency_level": 3},
    )
    assert post_skill_res.status_code == 403
    assert post_skill_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    patch_skill_res = client.patch(
        f"/api/v1/profile/skills/{python_skill_id}",
        json={"proficiency_level": 4},
    )
    assert patch_skill_res.status_code == 403
    assert patch_skill_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    delete_skill_res = client.delete(f"/api/v1/profile/skills/{python_skill_id}")
    assert delete_skill_res.status_code == 403
    assert delete_skill_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"


def test_get_and_patch_profile_updates_fields_and_completeness(
    client: TestClient,
    db_session: Session,
) -> None:
    user_id, csrf_token = _register_and_get_csrf(client, "profile.user@example.com")
    _complete_onboarding(client, csrf_token)

    # Initial profile without location / degree / branch should score 90%
    get_res = client.get("/api/v1/profile")
    assert get_res.status_code == 200
    assert get_res.headers.get("cache-control") == "no-store"

    initial = get_res.json()
    assert initial["email"] == "profile.user@example.com"
    assert initial["location"] is None
    assert initial["degree"] is None
    assert initial["profile_completeness"] == 90

    # Partial update adding location, degree, branch, new learning time & interests
    patch_res = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={
            "location": "  Hyderabad  ",
            "degree": "B.Tech",
            "branch": "CSE",
            "daily_learning_time": "30-60 minutes",
            "career_interests": ["AI Engineer", "ai engineer", "Data Science"],
        },
    )
    assert patch_res.status_code == 200
    assert patch_res.headers.get("cache-control") == "no-store"

    body = patch_res.json()
    assert body["message"] == "Profile updated successfully."

    updated = body["profile"]
    assert updated["location"] == "Hyderabad"
    assert updated["degree"] == "B.Tech"
    assert updated["branch"] == "CSE"
    assert updated["daily_learning_time"] == "30–60 minutes"
    assert updated["daily_learning_minutes"] == 45
    assert updated["career_interests"] == ["AI Engineer", "Data Science"]
    assert updated["profile_completeness"] == 100

    # Unmodified fields must stay preserved in PostgreSQL
    assert updated["full_name"] == "Sai Ganesh"
    assert updated["target_career"] == "AI / ML Engineer"
    assert updated["graduation_year"] == 2027

    db_profile = db_session.scalar(
        select(UserProfile).where(UserProfile.user_id == user_id)
    )
    assert db_profile is not None
    assert db_profile.location == "Hyderabad"
    assert db_profile.daily_learning_minutes == 45


def test_profile_patch_rejects_empty_null_and_forbidden_fields(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "patch.guard@example.com")
    _complete_onboarding(client, csrf_token)

    invalid_payloads: list[dict[str, Any]] = [
        {},
        {"full_name": None},
        {"target_career": None},
        {"email": "attacker@example.com"},
        {"user_id": 999},
        {"onboarding_completed": False},
    ]

    for payload in invalid_payloads:
        res = client.patch(
            "/api/v1/profile",
            headers={"X-CSRF-Token": csrf_token},
            json=payload,
        )
        assert res.status_code == 422
        assert res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_add_update_delete_user_skills_and_prevent_duplicates(
    client: TestClient,
    db_session: Session,
) -> None:
    user_id, csrf_token = _register_and_get_csrf(client, "skills.crud@example.com")
    profile = _complete_onboarding(client, csrf_token, skills=["Python"])
    python_skill_id = profile["skills"][0]["skill_id"]

    # 1. Add custom skill -> 201
    add_res = client.post(
        "/api/v1/profile/skills",
        headers={"X-CSRF-Token": csrf_token},
        json={"name": "  FastAPI  ", "proficiency_level": 3},
    )
    assert add_res.status_code == 201
    assert add_res.headers.get("cache-control") == "no-store"

    add_body = add_res.json()
    assert add_body["skill"]["name"] == "FastAPI"
    assert add_body["skill"]["category"] == "Custom"
    assert add_body["skill"]["is_custom"] is True
    assert add_body["skill"]["proficiency_level"] == 3
    fastapi_skill_id = add_body["skill"]["skill_id"]

    # 2. Duplicate skill (case-insensitive) -> 409 Conflict
    dup_res = client.post(
        "/api/v1/profile/skills",
        headers={"X-CSRF-Token": csrf_token},
        json={"name": "fastapi", "proficiency_level": 4},
    )
    assert dup_res.status_code == 409
    assert dup_res.json()["error"]["code"] == "SKILL_ALREADY_ADDED"

    # 3. Update proficiency -> 200 & persisted in DB
    update_res = client.patch(
        f"/api/v1/profile/skills/{fastapi_skill_id}",
        headers={"X-CSRF-Token": csrf_token},
        json={"proficiency_level": 5},
    )
    assert update_res.status_code == 200
    assert update_res.json()["skill"]["proficiency_level"] == 5

    db_row = db_session.scalar(
        select(UserSkill).where(
            UserSkill.user_id == user_id,
            UserSkill.skill_id == fastapi_skill_id,
        )
    )
    assert db_row is not None
    assert db_row.proficiency_level == 5

    # 4. Out-of-range proficiency -> 422
    bad_prof_res = client.patch(
        f"/api/v1/profile/skills/{fastapi_skill_id}",
        headers={"X-CSRF-Token": csrf_token},
        json={"proficiency_level": 6},
    )
    assert bad_prof_res.status_code == 422

    # 5. Delete FastAPI skill -> 200
    del_res = client.delete(
        f"/api/v1/profile/skills/{fastapi_skill_id}",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert del_res.status_code == 200
    assert del_res.json()["deleted_skill_id"] == fastapi_skill_id
    assert del_res.json()["profile_completeness"] == 90

    # 6. Deleting the same skill again -> 404
    del_again_res = client.delete(
        f"/api/v1/profile/skills/{fastapi_skill_id}",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert del_again_res.status_code == 404
    assert del_again_res.json()["error"]["code"] == "USER_SKILL_NOT_FOUND"

    # 7. Deleting the last remaining skill drops completeness from 90% -> 80%
    del_last_res = client.delete(
        f"/api/v1/profile/skills/{python_skill_id}",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert del_last_res.status_code == 200
    assert del_last_res.json()["profile_completeness"] == 80


def test_user_cannot_modify_or_delete_another_users_skills(
    client: TestClient,
    db_session: Session,
) -> None:
    # User A adds Docker
    user_a_id, csrf_a = _register_and_get_csrf(client, "owner.a@example.com")
    _complete_onboarding(client, csrf_a, skills=["Python"])
    docker_res = client.post(
        "/api/v1/profile/skills",
        headers={"X-CSRF-Token": csrf_a},
        json={"name": "Docker", "proficiency_level": 3},
    )
    assert docker_res.status_code == 201
    docker_skill_id = docker_res.json()["skill"]["skill_id"]

    # Switch to User B (who does NOT own Docker)
    client.cookies.clear()
    _, csrf_b = _register_and_get_csrf(client, "other.b@example.com")
    _complete_onboarding(client, csrf_b, skills=["SQL"])

    # User B cannot update or delete User A's Docker skill
    patch_res = client.patch(
        f"/api/v1/profile/skills/{docker_skill_id}",
        headers={"X-CSRF-Token": csrf_b},
        json={"proficiency_level": 5},
    )
    assert patch_res.status_code == 404
    assert patch_res.json()["error"]["code"] == "USER_SKILL_NOT_FOUND"

    delete_res = client.delete(
        f"/api/v1/profile/skills/{docker_skill_id}",
        headers={"X-CSRF-Token": csrf_b},
    )
    assert delete_res.status_code == 404
    assert delete_res.json()["error"]["code"] == "USER_SKILL_NOT_FOUND"

    # Verify User A's Docker skill is completely untouched in PostgreSQL
    user_a_docker = db_session.scalar(
        select(UserSkill).where(
            UserSkill.user_id == user_a_id,
            UserSkill.skill_id == docker_skill_id,
        )
    )
    assert user_a_docker is not None
    assert user_a_docker.proficiency_level == 3


def test_skills_catalog_seeds_defaults_and_supports_search_and_custom_filter(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "catalog.user@example.com")
    _complete_onboarding(client, csrf_token, skills=["Python", "GraphQL"])

    # Default 12 catalog skills + 1 custom ('GraphQL') = 13 total
    all_res = client.get("/api/v1/skills/catalog")
    assert all_res.status_code == 200
    all_body = all_res.json()
    assert all_body["total"] == 13
    all_names = [item["name"] for item in all_body["skills"]]
    assert all_names == sorted(all_names, key=str.lower)
    assert "Python" in all_names
    assert "GraphQL" in all_names

    # Filter out custom skills -> only the 12 default skills returned
    defaults_res = client.get("/api/v1/skills/catalog?include_custom=false")
    assert defaults_res.status_code == 200
    defaults_body = defaults_res.json()
    assert defaults_body["total"] == 12
    assert all(item["is_custom"] is False for item in defaults_body["skills"])
    assert "GraphQL" not in [item["name"] for item in defaults_body["skills"]]

    # Case-insensitive search across default & custom skills
    search_py = client.get("/api/v1/skills/catalog?search=PYTH")
    assert search_py.status_code == 200
    assert [item["name"] for item in search_py.json()["skills"]] == ["Python"]

    search_gql = client.get("/api/v1/skills/catalog?search=graph")
    assert search_gql.status_code == 200
    assert [item["name"] for item in search_gql.json()["skills"]] == ["GraphQL"]