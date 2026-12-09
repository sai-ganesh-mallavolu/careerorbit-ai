from typing import Any

from fastapi.testclient import TestClient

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


def test_skill_gap_requires_authentication(client: TestClient) -> None:
    response = client.get("/api/v1/skill-gap")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_skill_gap_returns_404_before_onboarding_completed(
    client: TestClient,
) -> None:
    _register_and_get_csrf(client, "no.gap.profile@example.com")

    response = client.get("/api/v1/skill-gap")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "PROFILE_NOT_FOUND"


def test_skill_gap_analyzes_target_career_with_aliases_and_effort_estimates(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "gap.core@example.com")
    _complete_onboarding(client, csrf_token)

    response = client.get("/api/v1/skill-gap")
    assert response.status_code == 200
    assert response.headers.get("cache-control") == "no-store"

    body = response.json()

    # Career context
    career = body["career"]
    assert career["slug"] == "software-engineer"
    assert career["title"] == "Software Engineer"
    assert career["is_target_career"] is True
    assert career["is_fallback_match"] is False
    assert career["user_target_career"] == "Software Engineer"

    # Summary KPIs (Software Engineer: Python 4/4, DSA 3/5, SQL 4/4, Git 4/4, System Design 0/3)
    summary = body["summary"]
    assert summary["overall_readiness_percentage"] == 75
    assert summary["skills_analyzed"] == 5
    assert summary["ready_skills_count"] == 3
    assert summary["partial_skills_count"] == 1
    assert summary["missing_skills_count"] == 1
    assert summary["priority_gaps_count"] == 1
    assert summary["total_gap_levels"] == 5
    assert summary["estimated_total_hours"] == 78
    assert summary["estimated_weeks_to_close"] == 5
    assert summary["daily_learning_minutes"] == 150

    assert body["applied_priority_filter"] is None
    assert len(body["skills"]) == 5

    # Verify alias resolution ('DSA' -> 'Data Structures & Algorithms') and missing skill
    skills_by_name = {item["name"]: item for item in body["skills"]}
    dsa = skills_by_name["Data Structures & Algorithms"]
    assert dsa["current_proficiency"] == 3
    assert dsa["required_proficiency"] == 5
    assert dsa["gap"] == 2
    assert dsa["status"] == "partial"
    assert dsa["estimated_hours"] == 36
    assert len(dsa["action"]) > 10

    sd = skills_by_name["System Design"]
    assert sd["current_proficiency"] == 0
    assert sd["required_proficiency"] == 3
    assert sd["gap"] == 3
    assert sd["status"] == "missing"
    assert sd["estimated_hours"] == 42

    # Priority focus should surface the open High-priority gap (DSA)
    assert [item["name"] for item in body["priority_focus"]] == [
        "Data Structures & Algorithms"
    ]


def test_skill_gap_priority_filter_preserves_summary_and_priority_focus(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "gap.filter@example.com")
    _complete_onboarding(client, csrf_token)

    full_body = client.get("/api/v1/skill-gap").json()
    filtered_res = client.get("/api/v1/skill-gap?priority=Medium")
    assert filtered_res.status_code == 200

    filtered_body = filtered_res.json()
    assert filtered_body["applied_priority_filter"] == "Medium"
    assert len(filtered_body["skills"]) == 2
    assert all(item["priority"] == "Medium" for item in filtered_body["skills"])

    # Overview KPIs and Priority Focus must remain calculated on the full role
    assert filtered_body["summary"] == full_body["summary"]
    assert filtered_body["priority_focus"] == full_body["priority_focus"]


def test_skill_gap_recalculates_live_when_skills_or_learning_time_change(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "gap.live@example.com")
    profile = _complete_onboarding(client, csrf_token)

    initial = client.get("/api/v1/skill-gap").json()
    assert initial["summary"]["estimated_weeks_to_close"] == 5

    # Reduce daily learning time from 2-3 hours (150m) -> 30-60 minutes (45m)
    pace_res = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={"daily_learning_time": "30-60 minutes"},
    )
    assert pace_res.status_code == 200

    slower = client.get("/api/v1/skill-gap").json()
    assert slower["summary"]["daily_learning_minutes"] == 45
    assert slower["summary"]["estimated_total_hours"] == 78
    assert slower["summary"]["estimated_weeks_to_close"] == 15

    # Close both remaining gaps: upgrade DSA 3 -> 5 and add System Design at 3
    dsa_skill = next(s for s in profile["skills"] if s["name"] == "DSA")
    assert (
        client.patch(
            f"/api/v1/profile/skills/{dsa_skill['skill_id']}",
            headers={"X-CSRF-Token": csrf_token},
            json={"proficiency_level": 5},
        ).status_code
        == 200
    )
    assert (
        client.post(
            "/api/v1/profile/skills",
            headers={"X-CSRF-Token": csrf_token},
            json={"name": "System Design", "proficiency_level": 3},
        ).status_code
        == 201
    )

    ready = client.get("/api/v1/skill-gap").json()
    assert ready["summary"]["overall_readiness_percentage"] == 100
    assert ready["summary"]["ready_skills_count"] == 5
    assert ready["summary"]["priority_gaps_count"] == 0
    assert ready["summary"]["total_gap_levels"] == 0
    assert ready["summary"]["estimated_total_hours"] == 0
    assert ready["summary"]["estimated_weeks_to_close"] == 0
    assert ready["priority_focus"] == []


def test_skill_gap_supports_career_slug_preview_and_custom_target_fallback(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "gap.fallback@example.com")
    _complete_onboarding(
        client,
        csrf_token,
        target_career="Robotics Engineer",
        career_interests=["Artificial Intelligence", "Robotics"],
    )

    # Custom target career not in catalog -> graceful fallback to closest matching role
    fallback_res = client.get("/api/v1/skill-gap")
    assert fallback_res.status_code == 200
    fallback_body = fallback_res.json()
    assert fallback_body["career"]["is_target_career"] is False
    assert fallback_body["career"]["is_fallback_match"] is True
    assert fallback_body["career"]["user_target_career"] == "Robotics Engineer"
    assert "Robotics Engineer" in fallback_body["career"]["context_note"]

    # Explicit preview against another catalog role
    preview_res = client.get("/api/v1/skill-gap?career_slug=data-engineer")
    assert preview_res.status_code == 200
    preview_body = preview_res.json()
    assert preview_body["career"]["slug"] == "data-engineer"
    assert preview_body["career"]["is_target_career"] is False
    assert preview_body["career"]["is_fallback_match"] is False
    assert "Previewing skill gaps for Data Engineer" in preview_body["career"]["context_note"]


def test_skill_gap_validates_query_params_and_isolates_users(
    client: TestClient,
) -> None:
    # User A has strong Software Engineer skills
    _, csrf_a = _register_and_get_csrf(client, "gap.user.a@example.com")
    _complete_onboarding(client, csrf_a)
    user_a_readiness = client.get("/api/v1/skill-gap").json()["summary"][
        "overall_readiness_percentage"
    ]

    # Query validation checks
    unknown_res = client.get("/api/v1/skill-gap?career_slug=nonexistent-role")
    assert unknown_res.status_code == 404
    assert unknown_res.json()["error"]["code"] == "CAREER_ROLE_NOT_FOUND"

    bad_slug_res = client.get("/api/v1/skill-gap?career_slug=bad%20slug!")
    assert bad_slug_res.status_code == 422

    bad_priority_res = client.get("/api/v1/skill-gap?priority=Urgent")
    assert bad_priority_res.status_code == 422

    # Switch to User B with minimal skills for the same target career
    client.cookies.clear()
    _, csrf_b = _register_and_get_csrf(client, "gap.user.b@example.com")
    _complete_onboarding(
        client,
        csrf_b,
        skills=[{"name": "Python", "proficiency_level": 1}],
    )
    user_b_readiness = client.get("/api/v1/skill-gap").json()["summary"][
        "overall_readiness_percentage"
    ]

    assert user_a_readiness == 75
    assert user_b_readiness < user_a_readiness