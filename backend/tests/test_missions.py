from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import select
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


def test_missions_endpoints_require_authentication(client: TestClient) -> None:
    endpoints = [
        ("GET", "/api/v1/missions", None),
        ("POST", "/api/v1/missions/regenerate", None),
        ("PATCH", "/api/v1/missions/1", {"is_completed": True}),
    ]

    for method, path, body in endpoints:
        response = client.request(method, path, json=body)
        assert response.status_code == 401
        assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_missions_require_completed_onboarding_profile(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "missions.guard@example.com")

    get_res = client.get("/api/v1/missions")
    assert get_res.status_code == 404
    assert get_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"

    regen_res = client.post(
        "/api/v1/missions/regenerate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert regen_res.status_code == 404
    assert regen_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"


def test_missions_mutations_enforce_csrf_protection(client: TestClient) -> None:
    _, csrf_token = _register_and_get_csrf(client, "missions.csrf@example.com")
    _complete_onboarding(client, csrf_token)

    missions_res = client.get("/api/v1/missions")
    assert missions_res.status_code == 200
    first_mission_id = missions_res.json()["missions"][0]["id"]

    # Missing CSRF on regenerate -> 403
    no_csrf_regen = client.post("/api/v1/missions/regenerate")
    assert no_csrf_regen.status_code == 403
    assert no_csrf_regen.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    # Missing & wrong CSRF on toggle -> 403
    no_csrf_toggle = client.patch(
        f"/api/v1/missions/{first_mission_id}",
        json={"is_completed": True},
    )
    assert no_csrf_toggle.status_code == 403
    assert no_csrf_toggle.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    wrong_csrf_toggle = client.patch(
        f"/api/v1/missions/{first_mission_id}",
        headers={"X-CSRF-Token": "invalid-csrf-token"},
        json={"is_completed": True},
    )
    assert wrong_csrf_toggle.status_code == 403
    assert wrong_csrf_toggle.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"


def test_get_missions_auto_generates_idempotently_and_adapts_to_daily_pace(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "missions.pace@example.com")
    _complete_onboarding(client, csrf_token)

    # First GET auto-generates 4 missions for 2-3 hours (150 min) budget
    first_res = client.get("/api/v1/missions")
    assert first_res.status_code == 200
    assert first_res.headers.get("cache-control") == "no-store"

    body = first_res.json()
    assert body["summary"]["total_count"] == 4
    assert body["summary"]["completed_count"] == 0
    assert body["summary"]["remaining_count"] == 4
    assert body["summary"]["completion_percentage"] == 0
    assert body["summary"]["total_minutes"] == 150
    assert len(body["missions"]) == 4
    assert all(m["roadmap_task_id"] is None for m in body["missions"])
    assert len(body["upcoming"]) == 3
    assert len(body["streak"]["last_7_days"]) == 7
    assert body["streak"]["current_streak_days"] == 0
    assert body["connection"]["career_title"] == "Software Engineer"
    assert len(body["connection"]["focus_items"]) >= 2

    first_ids = [m["id"] for m in body["missions"]]

    # Second GET on the same day must be idempotent (exact same mission IDs)
    second_res = client.get("/api/v1/missions")
    assert second_res.status_code == 200
    assert [m["id"] for m in second_res.json()["missions"]] == first_ids

    # Reduce daily learning pace to 30-60 minutes (45m) and regenerate -> 2 missions (45m)
    pace_res = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={"daily_learning_time": "30-60 minutes"},
    )
    assert pace_res.status_code == 200

    regen_res = client.post(
        "/api/v1/missions/regenerate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert regen_res.status_code == 200
    assert regen_res.headers.get("cache-control") == "no-store"

    regen_data = regen_res.json()["data"]
    assert regen_data["summary"]["total_count"] == 2
    assert regen_data["summary"]["total_minutes"] == 45
    assert [m["id"] for m in regen_data["missions"]] != first_ids


def test_missions_link_to_active_roadmap_and_sync_completion(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "missions.sync@example.com")
    _complete_onboarding(client, csrf_token)

    # Generate an active roadmap first
    roadmap_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert roadmap_res.status_code == 201
    roadmap = roadmap_res.json()["roadmap"]
    first_roadmap_task_id = roadmap["phases"][0]["weeks"][0]["tasks"][0]["id"]

    # Daily missions should pull directly from the active roadmap's pending tasks
    missions_res = client.get("/api/v1/missions")
    assert missions_res.status_code == 200
    missions = missions_res.json()["missions"]
    assert missions[0]["roadmap_task_id"] == first_roadmap_task_id

    # Mark first mission as completed -> should also complete the linked roadmap task
    toggle_on = client.patch(
        f"/api/v1/missions/{missions[0]['id']}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": True},
    )
    assert toggle_on.status_code == 200
    assert toggle_on.headers.get("cache-control") == "no-store"
    on_body = toggle_on.json()
    assert on_body["mission"]["is_completed"] is True
    assert on_body["mission"]["completed_at"] is not None
    assert on_body["summary"]["completed_count"] == 1
    assert on_body["summary"]["completion_percentage"] == 25
    assert on_body["streak"]["current_streak_days"] == 1
    assert on_body["streak"]["completed_today"] is True

    synced_roadmap = client.get("/api/v1/roadmap").json()
    assert synced_roadmap["completed_tasks_count"] == 1
    assert (
        synced_roadmap["phases"][0]["weeks"][0]["tasks"][0]["is_completed"] is True
    )

    # Uncheck the mission -> linked roadmap task and streak revert cleanly
    toggle_off = client.patch(
        f"/api/v1/missions/{missions[0]['id']}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": False},
    )
    assert toggle_off.status_code == 200
    off_body = toggle_off.json()
    assert off_body["mission"]["is_completed"] is False
    assert off_body["mission"]["completed_at"] is None
    assert off_body["summary"]["completed_count"] == 0
    assert off_body["streak"]["current_streak_days"] == 0
    assert off_body["streak"]["completed_today"] is False

    reverted_roadmap = client.get("/api/v1/roadmap").json()
    assert reverted_roadmap["completed_tasks_count"] == 0
    assert (
        reverted_roadmap["phases"][0]["weeks"][0]["tasks"][0]["is_completed"] is False
    )


def test_streak_calculation_tracks_consecutive_days_and_longest_history(
    client: TestClient,
    db_session: Session,
) -> None:
    user_id, csrf_token = _register_and_get_csrf(client, "missions.streak@example.com")
    _complete_onboarding(client, csrf_token)

    today = datetime.now(timezone.utc).date()
    now = datetime.now(timezone.utc)

    # Seed historical completed days:
    # 1) Older 4-day streak (10, 9, 8, 7 days ago) -> longest = 4
    # 2) Active 2-day streak leading into today (2 days ago, yesterday)
    historical_offsets = (10, 9, 8, 7, 2, 1)
    for offset in historical_offsets:
        past_date = today - timedelta(days=offset)
        db_session.add(
            DailyMission(
                user_id=user_id,
                roadmap_task_id=None,
                mission_date=past_date,
                title=f"Historical Mission -{offset}d",
                description="Completed historical mission for streak verification.",
                category="Practice",
                skill_name="Python",
                priority="High",
                duration_minutes=30,
                order_index=1,
                is_completed=True,
                completed_at=now - timedelta(days=offset),
            )
        )
    db_session.commit()

    before_today = client.get("/api/v1/missions").json()
    assert before_today["streak"]["current_streak_days"] == 2
    assert before_today["streak"]["longest_streak_days"] == 4
    assert before_today["streak"]["completed_today"] is False

    last_7 = before_today["streak"]["last_7_days"]
    assert len(last_7) == 7
    assert last_7[-1]["is_today"] is True
    assert last_7[-1]["has_completed_mission"] is False
    assert last_7[-2]["has_completed_mission"] is True
    assert last_7[-3]["has_completed_mission"] is True

    # Completing one mission today extends the active streak to 3 days
    first_mission_id = before_today["missions"][0]["id"]
    toggle_res = client.patch(
        f"/api/v1/missions/{first_mission_id}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": True},
    )
    assert toggle_res.status_code == 200
    after_today = toggle_res.json()["streak"]
    assert after_today["current_streak_days"] == 3
    assert after_today["longest_streak_days"] == 4
    assert after_today["completed_today"] is True
    assert after_today["last_7_days"][-1]["has_completed_mission"] is True


def test_missions_validation_and_cross_user_isolation(
    client: TestClient,
    db_session: Session,
) -> None:
    # User A generates today's missions
    _, csrf_a = _register_and_get_csrf(client, "missions.user.a@example.com")
    _complete_onboarding(client, csrf_a)
    user_a_mission_id = client.get("/api/v1/missions").json()["missions"][0]["id"]

    # Path & payload validation checks
    bad_id_res = client.patch(
        "/api/v1/missions/0",
        headers={"X-CSRF-Token": csrf_a},
        json={"is_completed": True},
    )
    assert bad_id_res.status_code == 422

    mass_assign_res = client.patch(
        f"/api/v1/missions/{user_a_mission_id}",
        headers={"X-CSRF-Token": csrf_a},
        json={"is_completed": True, "user_id": 999},
    )
    assert mass_assign_res.status_code == 422

    missing_res = client.patch(
        "/api/v1/missions/999999",
        headers={"X-CSRF-Token": csrf_a},
        json={"is_completed": True},
    )
    assert missing_res.status_code == 404
    assert missing_res.json()["error"]["code"] == "MISSION_NOT_FOUND"

    # Switch to User B and attempt to toggle User A's mission
    client.cookies.clear()
    _, csrf_b = _register_and_get_csrf(client, "missions.user.b@example.com")
    _complete_onboarding(client, csrf_b)
    assert client.get("/api/v1/missions").status_code == 200

    cross_user_res = client.patch(
        f"/api/v1/missions/{user_a_mission_id}",
        headers={"X-CSRF-Token": csrf_b},
        json={"is_completed": True},
    )
    assert cross_user_res.status_code == 404
    assert cross_user_res.json()["error"]["code"] == "MISSION_NOT_FOUND"

    # Verify User A's mission remains untouched in PostgreSQL
    db_mission_a = db_session.scalar(
        select(DailyMission).where(DailyMission.id == user_a_mission_id)
    )
    assert db_mission_a is not None
    assert db_mission_a.is_completed is False