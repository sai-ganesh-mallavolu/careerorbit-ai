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


def test_dashboard_requires_authentication(client: TestClient) -> None:
    response = client.get("/api/v1/dashboard")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_dashboard_returns_404_before_onboarding_completed(
    client: TestClient,
) -> None:
    _register_and_get_csrf(client, "dashboard.guard@example.com")

    response = client.get("/api/v1/dashboard")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "PROFILE_NOT_FOUND"


def test_dashboard_baseline_after_onboarding_auto_generates_missions(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "dashboard.baseline@example.com")
    _complete_onboarding(client, csrf_token)

    response = client.get("/api/v1/dashboard")
    assert response.status_code == 200
    assert response.headers.get("cache-control") == "no-store"

    body = response.json()

    # User greeting summary
    assert body["user"]["full_name"] == "Sai Ganesh"
    assert body["user"]["first_name"] == "Sai"
    assert body["user"]["avatar_initial"] == "S"
    assert body["user"]["today_date"] is not None

    # Orbit Score card (baseline = 75*0.45 + 100*0.10 = 44)
    orbit = body["orbit_score"]
    assert orbit["orbit_score"] == 44
    assert orbit["points_gained"] == 0
    assert orbit["status_label"] == "Good progress"
    assert "Data Structures & Algorithms" in orbit["status_tip"]
    assert [m["label"] for m in orbit["metrics"]] == [
        "Skill Readiness",
        "Roadmap Progress",
        "Daily Consistency",
        "Profile Completeness",
    ]
    assert [m["value"] for m in orbit["metrics"]] == [75, 0, 0, 100]

    # Career Goal card (no roadmap generated yet)
    goal = body["career_goal"]
    assert goal["career_slug"] == "software-engineer"
    assert goal["career_title"] == "Software Engineer"
    assert goal["has_active_roadmap"] is False
    assert goal["roadmap_progress_percentage"] == 0
    assert goal["current_week"] is None
    assert goal["total_weeks"] == 0
    assert goal["weeks_remaining"] == 0

    # Skill Gap overview (top 4 skills, open gaps first)
    gaps = body["skill_gap_overview"]
    assert gaps["overall_readiness_percentage"] == 75
    assert gaps["open_gaps_count"] == 2
    assert len(gaps["skills"]) == 4

    # Today's Missions card (auto-generated 4 missions for 2-3 hours pace)
    missions_card = body["missions_card"]
    assert missions_card["current_streak_days"] == 0
    assert missions_card["summary"]["total_count"] == 4
    assert missions_card["summary"]["completed_count"] == 0
    assert len(missions_card["missions"]) == 4

    # Career Journey milestones
    assert [step["status"] for step in body["journey_steps"]] == [
        "Completed",
        "Completed",
        "Upcoming",
        "Upcoming",
    ]


def test_dashboard_updates_live_after_roadmap_and_mission_completion(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "dashboard.live@example.com")
    _complete_onboarding(client, csrf_token)

    # 1. Generate active 8-week roadmap (24 tasks)
    roadmap_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert roadmap_res.status_code == 201

    # 2. First dashboard fetch auto-generates 4 roadmap-linked missions
    before = client.get("/api/v1/dashboard").json()
    assert before["career_goal"]["has_active_roadmap"] is True
    assert before["career_goal"]["total_weeks"] == 8
    assert before["career_goal"]["current_week"] == 1
    assert before["career_goal"]["weeks_remaining"] == 7
    assert before["career_goal"]["current_phase_title"] == "Foundation"
    assert before["journey_steps"][2]["status"] == "Current"

    first_mission = before["missions_card"]["missions"][0]
    assert first_mission["roadmap_task_id"] is not None

    # 3. Complete Mission 1 directly -> syncs linked roadmap task & streak
    toggle_res = client.patch(
        f"/api/v1/missions/{first_mission['id']}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": True},
    )
    assert toggle_res.status_code == 200

    # 4. Re-fetch dashboard and verify live Orbit Score, roadmap, and mission updates
    after = client.get("/api/v1/dashboard").json()
    assert after["orbit_score"]["orbit_score"] == 49
    assert after["orbit_score"]["points_gained"] == 5
    assert after["career_goal"]["roadmap_progress_percentage"] == 4
    assert after["missions_card"]["current_streak_days"] == 1
    assert after["missions_card"]["summary"]["completed_count"] == 1
    assert after["missions_card"]["summary"]["completion_percentage"] == 25
    assert after["missions_card"]["missions"][0]["is_completed"] is True


def test_dashboard_isolates_data_per_user(client: TestClient) -> None:
    # User A builds roadmap and completes a mission
    _, csrf_a = _register_and_get_csrf(client, "dashboard.user.a@example.com")
    _complete_onboarding(client, csrf_a, full_name="Sai Ganesh")
    assert (
        client.post(
            "/api/v1/roadmap/generate",
            headers={"X-CSRF-Token": csrf_a},
        ).status_code
        == 201
    )
    dash_a_before = client.get("/api/v1/dashboard").json()
    mission_a_id = dash_a_before["missions_card"]["missions"][0]["id"]
    assert (
        client.patch(
            f"/api/v1/missions/{mission_a_id}",
            headers={"X-CSRF-Token": csrf_a},
            json={"is_completed": True},
        ).status_code
        == 200
    )
    dash_a = client.get("/api/v1/dashboard").json()

    # Switch to User B with a different profile, target career, and no roadmap
    client.cookies.clear()
    _, csrf_b = _register_and_get_csrf(client, "dashboard.user.b@example.com")
    _complete_onboarding(
        client,
        csrf_b,
        full_name="Ananya Rao",
        skills=[{"name": "Python", "proficiency_level": 1}],
        target_career="Data Engineer",
    )
    dash_b = client.get("/api/v1/dashboard").json()

    assert dash_a["user"]["first_name"] == "Sai"
    assert dash_a["career_goal"]["career_slug"] == "software-engineer"
    assert dash_a["career_goal"]["has_active_roadmap"] is True
    assert dash_a["missions_card"]["summary"]["completed_count"] == 1

    assert dash_b["user"]["first_name"] == "Ananya"
    assert dash_b["user"]["avatar_initial"] == "A"
    assert dash_b["career_goal"]["career_slug"] == "data-engineer"
    assert dash_b["career_goal"]["has_active_roadmap"] is False
    assert dash_b["missions_card"]["summary"]["completed_count"] == 0
    assert dash_b["orbit_score"]["orbit_score"] < dash_a["orbit_score"]["orbit_score"]