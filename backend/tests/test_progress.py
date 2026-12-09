from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import DailyMission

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


def test_progress_requires_authentication(client: TestClient) -> None:
    response = client.get("/api/v1/progress")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_progress_returns_404_before_onboarding_completed(
    client: TestClient,
) -> None:
    _register_and_get_csrf(client, "progress.guard@example.com")

    response = client.get("/api/v1/progress")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "PROFILE_NOT_FOUND"


def test_progress_baseline_after_onboarding_before_roadmap_or_missions(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "progress.baseline@example.com")
    _complete_onboarding(client, csrf_token)

    response = client.get("/api/v1/progress")
    assert response.status_code == 200
    assert response.headers.get("cache-control") == "no-store"

    body = response.json()

    # Baseline Orbit Score = 75*0.45 (skill readiness) + 100*0.10 (profile completeness) = 44
    assert body["overview"]["career_slug"] == "software-engineer"
    assert body["overview"]["career_title"] == "Software Engineer"
    assert body["overview"]["orbit_score"] == 44
    assert body["overview"]["points_gained"] == 0
    assert body["overview"]["roadmap_progress_percentage"] == 0
    assert body["overview"]["completed_missions_count"] == 0
    assert body["overview"]["total_learning_minutes"] == 0
    assert body["overview"]["current_streak_days"] == 0

    breakdown = body["score_breakdown"]
    assert breakdown["baseline_score"] == 44
    assert breakdown["skill_readiness_score"] == 75
    assert breakdown["roadmap_progress_score"] == 0
    assert breakdown["consistency_score"] == 0
    assert breakdown["profile_completeness_score"] == 100

    # Empty roadmap/activity sections handled gracefully
    assert body["weekly_progress"] == []
    assert body["recent_activity"] == []
    assert body["roadmap_tab"]["has_active_roadmap"] is False
    assert body["roadmap_tab"]["phases"] == []

    # Milestones 01 & 02 completed; 03 & 04 upcoming
    assert [m["status"] for m in body["milestones"]] == [
        "Completed",
        "Completed",
        "Upcoming",
        "Upcoming",
    ]

    # Skills tab populated from skill gap analysis
    assert body["skills_tab"]["overall_readiness_percentage"] == 75
    assert body["skills_tab"]["ready_skills_count"] == 3
    assert body["skills_tab"]["total_skills_count"] == 5
    assert body["skills_tab"]["priority_focus_skill"] == "Data Structures & Algorithms"
    assert body["skills_tab"]["strongest_skill"] is not None


def test_progress_live_orbit_score_and_deduplicated_activity_feed(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "progress.live@example.com")
    _complete_onboarding(client, csrf_token)

    # 1. Generate 8-week roadmap (24 tasks)
    roadmap_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert roadmap_res.status_code == 201
    roadmap = roadmap_res.json()["roadmap"]

    # 2. Fetch today's 4 missions (linked to the first 4 roadmap tasks: W1 T1..T3, W2 T1)
    missions_res = client.get("/api/v1/missions")
    assert missions_res.status_code == 200
    missions = missions_res.json()["missions"]
    assert len(missions) == 4
    first_mission = missions[0]
    assert first_mission["roadmap_task_id"] is not None

    # 3. Complete Mission 1 (30 min) -> automatically syncs Week 1 Task 1
    toggle_mission_res = client.patch(
        f"/api/v1/missions/{first_mission['id']}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": True},
    )
    assert toggle_mission_res.status_code == 200

    # 4. Complete an unlinked roadmap task directly (Week 2, Task 2)
    unlinked_task = roadmap["phases"][0]["weeks"][1]["tasks"][1]
    toggle_task_res = client.patch(
        f"/api/v1/roadmap/tasks/{unlinked_task['id']}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": True},
    )
    assert toggle_task_res.status_code == 200

    # 5. Fetch live progress analytics
    progress = client.get("/api/v1/progress").json()

    # Overview & Orbit Score (2/24 roadmap = 8%, 1/4 missions = 25%, 1-day streak -> consistency 21 -> Orbit 50)
    assert progress["overview"]["orbit_score"] == 50
    assert progress["overview"]["points_gained"] == 6
    assert progress["overview"]["roadmap_progress_percentage"] == 8
    assert progress["overview"]["completed_roadmap_tasks_count"] == 2
    assert progress["overview"]["total_roadmap_tasks_count"] == 24
    assert progress["overview"]["completed_missions_count"] == 1
    assert progress["overview"]["total_missions_count"] == 4
    assert progress["overview"]["mission_completion_percentage"] == 25
    assert progress["overview"]["total_learning_minutes"] == 30
    assert progress["overview"]["current_streak_days"] == 1

    # Weekly progress chart shows 6-week window with W1 and W2 at 33%
    assert len(progress["weekly_progress"]) == 6
    assert progress["weekly_progress"][0]["short_label"] == "W1"
    assert progress["weekly_progress"][0]["progress_percentage"] == 33
    assert progress["weekly_progress"][1]["short_label"] == "W2"
    assert progress["weekly_progress"][1]["progress_percentage"] == 33

    # Recent activity deduplicates the synced roadmap task (2 items total, not 3)
    activity = progress["recent_activity"]
    assert len(activity) == 2
    sources = {item["source"] for item in activity}
    assert sources == {"mission", "roadmap_task"}
    assert all(item["relative_time"] == "Today" for item in activity)

    # Roadmap tab & milestones updated
    assert progress["roadmap_tab"]["has_active_roadmap"] is True
    assert progress["roadmap_tab"]["total_weeks"] == 8
    assert progress["roadmap_tab"]["current_phase_title"] == "Foundation"
    assert len(progress["roadmap_tab"]["phases"]) == 4
    assert progress["milestones"][2]["status"] == "Current"


def test_progress_recalculates_when_skills_and_streak_grow(
    client: TestClient,
    db_session: Session,
) -> None:
    user_id, csrf_token = _register_and_get_csrf(client, "progress.growth@example.com")
    profile = _complete_onboarding(client, csrf_token)

    before = client.get("/api/v1/progress").json()
    assert before["overview"]["orbit_score"] == 44

    # Seed 2 previous consecutive days of completed missions
    today = datetime.now(timezone.utc).date()
    now = datetime.now(timezone.utc)
    for offset in (2, 1):
        db_session.add(
            DailyMission(
                user_id=user_id,
                roadmap_task_id=None,
                mission_date=today - timedelta(days=offset),
                title=f"Past Study Mission -{offset}d",
                description="Completed historical mission.",
                category="Practice",
                skill_name="DSA",
                priority="High",
                duration_minutes=40,
                order_index=1,
                is_completed=True,
                completed_at=now - timedelta(days=offset),
            )
        )
    db_session.commit()

    # Complete one mission today -> 3-day active streak
    today_missions = client.get("/api/v1/missions").json()["missions"]
    assert (
        client.patch(
            f"/api/v1/missions/{today_missions[0]['id']}",
            headers={"X-CSRF-Token": csrf_token},
            json={"is_completed": True},
        ).status_code
        == 200
    )

    # Close all Software Engineer skill gaps: DSA 3 -> 5 and add System Design at 3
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

    after = client.get("/api/v1/progress").json()
    assert after["skills_tab"]["overall_readiness_percentage"] == 100
    assert after["skills_tab"]["ready_skills_count"] == 5
    assert after["skills_tab"]["priority_focus_skill"] is None
    assert after["consistency_tab"]["streak"]["current_streak_days"] == 3
    assert after["consistency_tab"]["streak"]["longest_streak_days"] == 3
    assert after["consistency_tab"]["completed_missions_count"] == 3
    assert after["consistency_tab"]["total_learning_minutes"] == 110
    assert after["overview"]["orbit_score"] > before["overview"]["orbit_score"]


def test_progress_isolates_analytics_per_user(client: TestClient) -> None:
    # User A builds roadmap + completes a mission
    _, csrf_a = _register_and_get_csrf(client, "progress.user.a@example.com")
    _complete_onboarding(client, csrf_a)
    assert (
        client.post(
            "/api/v1/roadmap/generate",
            headers={"X-CSRF-Token": csrf_a},
        ).status_code
        == 201
    )
    mission_a_id = client.get("/api/v1/missions").json()["missions"][0]["id"]
    assert (
        client.patch(
            f"/api/v1/missions/{mission_a_id}",
            headers={"X-CSRF-Token": csrf_a},
            json={"is_completed": True},
        ).status_code
        == 200
    )
    user_a_progress = client.get("/api/v1/progress").json()

    # Switch to User B with minimal skills and no roadmap/missions
    client.cookies.clear()
    _, csrf_b = _register_and_get_csrf(client, "progress.user.b@example.com")
    _complete_onboarding(
        client,
        csrf_b,
        skills=[{"name": "Python", "proficiency_level": 1}],
    )
    user_b_progress = client.get("/api/v1/progress").json()

    assert user_a_progress["overview"]["completed_missions_count"] == 1
    assert user_a_progress["roadmap_tab"]["has_active_roadmap"] is True

    assert user_b_progress["overview"]["completed_missions_count"] == 0
    assert user_b_progress["overview"]["total_learning_minutes"] == 0
    assert user_b_progress["roadmap_tab"]["has_active_roadmap"] is False
    assert user_b_progress["recent_activity"] == []
    assert user_b_progress["overview"]["orbit_score"] < user_a_progress["overview"]["orbit_score"]