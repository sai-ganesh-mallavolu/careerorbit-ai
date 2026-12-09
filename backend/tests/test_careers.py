from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import CareerRole, UserProfile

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
        "skills": [
            {"name": "Python", "proficiency_level": 4},
            {"name": "DSA", "proficiency_level": 3},
            {"name": "SQL", "proficiency_level": 4},
            {"name": "Git & GitHub", "proficiency_level": 4},
        ],
        "career_interests": ["Software Development", "Problem Solving"],
        "target_career": "Software Engineer",
        "daily_learning_time": "2-3 hours",
        "career_goal": "Become a job-ready software engineer with strong backend projects.",
    }
    payload.update(overrides)

    response = client.put(
        "/api/v1/onboarding",
        headers={"X-CSRF-Token": csrf_token},
        json=payload,
    )
    assert response.status_code == 200
    return response.json()["profile"]


def test_career_endpoints_require_authentication(client: TestClient) -> None:
    endpoints = [
        ("GET", "/api/v1/careers", None),
        ("GET", "/api/v1/careers/recommendations", None),
        ("GET", "/api/v1/careers/software-engineer", None),
        ("PUT", "/api/v1/careers/target", {"career_slug": "software-engineer"}),
    ]

    for method, path, body in endpoints:
        response = client.request(method, path, json=body)
        assert response.status_code == 401
        assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_personalized_career_endpoints_require_completed_profile(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "no.onboarding@example.com")

    # Master catalog is readable for any authenticated user
    catalog_res = client.get("/api/v1/careers")
    assert catalog_res.status_code == 200
    assert catalog_res.json()["total"] == 12

    # Personalized endpoints require an onboarding profile
    rec_res = client.get("/api/v1/careers/recommendations")
    assert rec_res.status_code == 404
    assert rec_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"

    detail_res = client.get("/api/v1/careers/software-engineer")
    assert detail_res.status_code == 404
    assert detail_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"

    target_res = client.put(
        "/api/v1/careers/target",
        headers={"X-CSRF-Token": csrf_token},
        json={"career_slug": "software-engineer"},
    )
    assert target_res.status_code == 404
    assert target_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"


def test_select_target_career_enforces_csrf_protection(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "csrf.careers@example.com")
    _complete_onboarding(client, csrf_token)

    # Missing CSRF header -> 403
    missing_csrf_res = client.put(
        "/api/v1/careers/target",
        json={"career_slug": "data-engineer"},
    )
    assert missing_csrf_res.status_code == 403
    assert missing_csrf_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    # Wrong CSRF header -> 403
    wrong_csrf_res = client.put(
        "/api/v1/careers/target",
        headers={"X-CSRF-Token": "invalid-csrf-token"},
        json={"career_slug": "data-engineer"},
    )
    assert wrong_csrf_res.status_code == 403
    assert wrong_csrf_res.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"


def test_career_catalog_seeds_idempotently_and_supports_filters(
    client: TestClient,
    db_session: Session,
) -> None:
    _register_and_get_csrf(client, "catalog.careers@example.com")

    first_res = client.get("/api/v1/careers")
    assert first_res.status_code == 200
    body = first_res.json()
    assert body["total"] == 12
    titles = [role["title"] for role in body["roles"]]
    assert titles == sorted(titles)

    # Second call must not duplicate rows in PostgreSQL
    second_res = client.get("/api/v1/careers")
    assert second_res.status_code == 200
    role_count = db_session.scalar(select(func.count()).select_from(CareerRole))
    assert role_count == 12

    # Category filter (case-insensitive)
    data_res = client.get("/api/v1/careers?category=data")
    assert data_res.status_code == 200
    data_titles = [role["title"] for role in data_res.json()["roles"]]
    assert data_titles == ["Data Analyst", "Data Engineer"]

    # Keyword search filter
    sec_res = client.get("/api/v1/careers?search=cybersecurity")
    assert sec_res.status_code == 200
    assert [role["slug"] for role in sec_res.json()["roles"]] == [
        "cybersecurity-engineer"
    ]


def test_recommendations_score_aliases_rank_roles_and_filter_results(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "matcher@example.com")
    _complete_onboarding(client, csrf_token)

    rec_res = client.get("/api/v1/careers/recommendations")
    assert rec_res.status_code == 200
    assert rec_res.headers.get("cache-control") == "no-store"

    body = rec_res.json()
    assert body["total"] == 12

    # Current goal summary aligns with Software Engineer
    goal = body["current_goal"]
    assert goal["target_career"] == "Software Engineer"
    assert goal["matched_role_slug"] == "software-engineer"
    assert goal["match_percentage"] == 81

    # Recommendations must be ranked highest match first
    recommendations = body["recommendations"]
    scores = [item["match_percentage"] for item in recommendations]
    assert scores == sorted(scores, reverse=True)

    top_role = recommendations[0]
    assert top_role["slug"] == "software-engineer"
    assert top_role["is_target_career"] is True
    assert top_role["skill_match_score"] == 75
    assert top_role["interest_match_score"] == 100
    assert top_role["match_percentage"] == 81
    assert top_role["matched_skills_count"] == 4
    assert top_role["total_required_skills"] == 5

    # Verify skill alias ('DSA' -> 'Data Structures & Algorithms') and missing skill snapshot
    snapshot_by_name = {item["name"]: item for item in top_role["skill_snapshot"]}
    assert snapshot_by_name["Data Structures & Algorithms"]["current_proficiency"] == 3
    assert snapshot_by_name["Data Structures & Algorithms"]["required_proficiency"] == 5
    assert snapshot_by_name["Data Structures & Algorithms"]["gap"] == 2
    assert snapshot_by_name["Data Structures & Algorithms"]["status"] == "partial"
    assert snapshot_by_name["Data Structures & Algorithms"]["readiness_percentage"] == 60

    assert snapshot_by_name["Python"]["status"] == "met"
    assert snapshot_by_name["Python"]["gap"] == 0

    assert snapshot_by_name["System Design"]["current_proficiency"] == 0
    assert snapshot_by_name["System Design"]["status"] == "missing"
    assert snapshot_by_name["System Design"]["gap"] == 3

    # Verify 'Why this path?' dynamic reasons
    assert [r["kind"] for r in top_role["reasons"]] == [
        "strength",
        "opportunity",
        "growth",
    ]

    # Query filters: limit & category
    limited_res = client.get("/api/v1/careers/recommendations?limit=3")
    assert limited_res.status_code == 200
    assert limited_res.json()["total"] == 3
    assert len(limited_res.json()["recommendations"]) == 3

    cat_res = client.get("/api/v1/careers/recommendations?category=Engineering")
    assert cat_res.status_code == 200
    assert all(
        item["category"] == "Engineering"
        for item in cat_res.json()["recommendations"]
    )


def test_career_match_recalculates_live_when_user_improves_skills(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "live.score@example.com")
    profile = _complete_onboarding(client, csrf_token)

    before_res = client.get("/api/v1/careers/software-engineer")
    assert before_res.status_code == 200
    assert before_res.headers.get("cache-control") == "no-store"
    before_match = before_res.json()["match_percentage"]
    assert before_res.json()["skill_match_score"] == 75

    # Upgrade DSA from 3 -> 5 and add missing System Design at proficiency 3
    dsa_skill = next(s for s in profile["skills"] if s["name"] == "DSA")
    patch_dsa = client.patch(
        f"/api/v1/profile/skills/{dsa_skill['skill_id']}",
        headers={"X-CSRF-Token": csrf_token},
        json={"proficiency_level": 5},
    )
    assert patch_dsa.status_code == 200

    add_sd = client.post(
        "/api/v1/profile/skills",
        headers={"X-CSRF-Token": csrf_token},
        json={"name": "System Design", "proficiency_level": 3},
    )
    assert add_sd.status_code == 201

    # Re-fetch detail -> skill match should jump to 100% with zero gaps
    after_res = client.get("/api/v1/careers/software-engineer")
    assert after_res.status_code == 200
    after_body = after_res.json()
    assert after_body["skill_match_score"] == 100
    assert after_body["match_percentage"] == 100
    assert after_body["match_percentage"] > before_match
    assert after_body["matched_skills_count"] == 5
    assert all(item["status"] == "met" for item in after_body["skill_snapshot"])
    assert all(item["gap"] == 0 for item in after_body["skill_snapshot"])


def test_custom_target_career_switching_and_input_validation(
    client: TestClient,
    db_session: Session,
) -> None:
    user_id, csrf_token = _register_and_get_csrf(client, "switcher@example.com")
    _complete_onboarding(
        client,
        csrf_token,
        target_career="Robotics Engineer",
        career_interests=["Robotics", "AI"],
    )

    # Custom target career not in catalog should degrade gracefully
    rec_res = client.get("/api/v1/careers/recommendations")
    assert rec_res.status_code == 200
    goal = rec_res.json()["current_goal"]
    assert goal["target_career"] == "Robotics Engineer"
    assert goal["matched_role_slug"] is None
    assert goal["match_percentage"] is None
    assert "Robotics Engineer" in goal["alignment_summary"]

    # Switch active target career to AI / ML Engineer (with mixed-case & spaces)
    switch_res = client.put(
        "/api/v1/careers/target",
        headers={"X-CSRF-Token": csrf_token},
        json={"career_slug": "  AI-ML-Engineer  "},
    )
    assert switch_res.status_code == 200
    assert switch_res.headers.get("cache-control") == "no-store"

    switch_body = switch_res.json()
    assert switch_body["target_career"] == "AI / ML Engineer"
    assert switch_body["selected_role"]["slug"] == "ai-ml-engineer"
    assert switch_body["selected_role"]["is_target_career"] is True

    # Verify PostgreSQL persistence
    db_profile = db_session.scalar(
        select(UserProfile).where(UserProfile.user_id == user_id)
    )
    assert db_profile is not None
    assert db_profile.target_career == "AI / ML Engineer"

    # Unknown slug -> 404 on both detail and target selection
    missing_detail = client.get("/api/v1/careers/nonexistent-role")
    assert missing_detail.status_code == 404
    assert missing_detail.json()["error"]["code"] == "CAREER_ROLE_NOT_FOUND"

    missing_target = client.put(
        "/api/v1/careers/target",
        headers={"X-CSRF-Token": csrf_token},
        json={"career_slug": "nonexistent-role"},
    )
    assert missing_target.status_code == 404
    assert missing_target.json()["error"]["code"] == "CAREER_ROLE_NOT_FOUND"

    # Malformed slug and mass-assignment extra field -> 422
    bad_path_res = client.get("/api/v1/careers/bad%20slug!")
    assert bad_path_res.status_code == 422

    bad_body_res = client.put(
        "/api/v1/careers/target",
        headers={"X-CSRF-Token": csrf_token},
        json={"career_slug": "data-engineer", "user_id": 999},
    )
    assert bad_body_res.status_code == 422
    assert bad_body_res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_career_target_updates_and_scores_are_isolated_per_user(
    client: TestClient,
    db_session: Session,
) -> None:
    # User A targets Data Engineer
    user_a_id, csrf_a = _register_and_get_csrf(client, "career.a@example.com")
    _complete_onboarding(
        client,
        csrf_a,
        target_career="Data Engineer",
        career_interests=["Data Engineering"],
        skills=[
            {"name": "Python", "proficiency_level": 4},
            {"name": "SQL", "proficiency_level": 5},
            {"name": "Cloud", "proficiency_level": 4},
        ],
    )
    user_a_de_score = client.get("/api/v1/careers/data-engineer").json()[
        "match_percentage"
    ]

    # Switch to User B targeting Frontend Developer
    client.cookies.clear()
    user_b_id, csrf_b = _register_and_get_csrf(client, "career.b@example.com")
    _complete_onboarding(
        client,
        csrf_b,
        target_career="Frontend Developer",
        career_interests=["Frontend", "React"],
        skills=[
            {"name": "JavaScript", "proficiency_level": 5},
            {"name": "React", "proficiency_level": 5},
        ],
    )
    user_b_de_score = client.get("/api/v1/careers/data-engineer").json()[
        "match_percentage"
    ]
    assert user_a_de_score > user_b_de_score

    # User B switches target career to Backend Developer
    switch_b = client.put(
        "/api/v1/careers/target",
        headers={"X-CSRF-Token": csrf_b},
        json={"career_slug": "backend-developer"},
    )
    assert switch_b.status_code == 200

    # Verify User A's target career in PostgreSQL is untouched
    db_profile_a = db_session.scalar(
        select(UserProfile).where(UserProfile.user_id == user_a_id)
    )
    db_profile_b = db_session.scalar(
        select(UserProfile).where(UserProfile.user_id == user_b_id)
    )
    assert db_profile_a is not None
    assert db_profile_b is not None
    assert db_profile_a.target_career == "Data Engineer"
    assert db_profile_b.target_career == "Backend Developer"