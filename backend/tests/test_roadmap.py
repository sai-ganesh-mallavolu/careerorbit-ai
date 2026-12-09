from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Roadmap, RoadmapTask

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


def test_roadmap_endpoints_require_authentication(client: TestClient) -> None:
    endpoints = [
        ("GET", "/api/v1/roadmap", None),
        ("POST", "/api/v1/roadmap/generate", None),
        ("PATCH", "/api/v1/roadmap/tasks/1", {"is_completed": True}),
    ]

    for method, path, body in endpoints:
        response = client.request(method, path, json=body)
        assert response.status_code == 401
        assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_roadmap_guards_before_onboarding_and_generation(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "roadmap.guard@example.com")

    # Before onboarding: GET -> 404 ROADMAP_NOT_FOUND, POST /generate -> 404 PROFILE_NOT_FOUND
    get_before = client.get("/api/v1/roadmap")
    assert get_before.status_code == 404
    assert get_before.json()["error"]["code"] == "ROADMAP_NOT_FOUND"

    gen_before = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert gen_before.status_code == 404
    assert gen_before.json()["error"]["code"] == "PROFILE_NOT_FOUND"

    # After onboarding but before generation: GET still returns 404 ROADMAP_NOT_FOUND
    _complete_onboarding(client, csrf_token)
    get_after_onboarding = client.get("/api/v1/roadmap")
    assert get_after_onboarding.status_code == 404
    assert get_after_onboarding.json()["error"]["code"] == "ROADMAP_NOT_FOUND"


def test_roadmap_mutations_enforce_csrf_protection(client: TestClient) -> None:
    _, csrf_token = _register_and_get_csrf(client, "roadmap.csrf@example.com")
    _complete_onboarding(client, csrf_token)

    # Missing CSRF on generate -> 403
    no_csrf_gen = client.post("/api/v1/roadmap/generate")
    assert no_csrf_gen.status_code == 403
    assert no_csrf_gen.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    # Generate validly to obtain a real task ID
    gen_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert gen_res.status_code == 201
    first_task_id = gen_res.json()["roadmap"]["phases"][0]["weeks"][0]["tasks"][0]["id"]

    # Missing & wrong CSRF on task toggle -> 403
    no_csrf_toggle = client.patch(
        f"/api/v1/roadmap/tasks/{first_task_id}",
        json={"is_completed": True},
    )
    assert no_csrf_toggle.status_code == 403
    assert no_csrf_toggle.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    wrong_csrf_toggle = client.patch(
        f"/api/v1/roadmap/tasks/{first_task_id}",
        headers={"X-CSRF-Token": "invalid-csrf-token"},
        json={"is_completed": True},
    )
    assert wrong_csrf_toggle.status_code == 403
    assert wrong_csrf_toggle.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"


def test_generate_and_get_roadmap_persists_structure_and_adapts_pacing(
    client: TestClient,
    db_session: Session,
) -> None:
    user_id, csrf_token = _register_and_get_csrf(client, "roadmap.pace@example.com")
    _complete_onboarding(client, csrf_token)

    # At 2-3 hours/day (150m), Software Engineer gap is 5 weeks -> 8-week accelerated plan
    gen_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert gen_res.status_code == 201
    assert gen_res.headers.get("cache-control") == "no-store"

    roadmap = gen_res.json()["roadmap"]
    first_roadmap_id = roadmap["id"]
    assert roadmap["career_slug"] == "software-engineer"
    assert roadmap["career_title"] == "Software Engineer"
    assert roadmap["title"] == "Software Engineer — 8 Week Plan"
    assert roadmap["total_weeks"] == 8
    assert roadmap["total_phases"] == 4
    assert roadmap["total_tasks_count"] == 24
    assert roadmap["completed_tasks_count"] == 0
    assert roadmap["overall_progress_percentage"] == 0
    assert roadmap["current_week"] == 1
    assert roadmap["current_phase_number"] == 1
    assert roadmap["project"]["title"] == "Build a Full-Stack Career Project"
    assert roadmap["project"]["start_week"] == 5
    assert roadmap["project"]["duration_weeks"] == 2

    # Verify initial phase and week statuses
    assert [p["status"] for p in roadmap["phases"]] == [
        "Current",
        "Upcoming",
        "Upcoming",
        "Upcoming",
    ]
    assert roadmap["phases"][0]["weeks"][0]["status"] == "In Progress"
    assert roadmap["phases"][0]["weeks"][1]["status"] == "Upcoming"

    # GET /api/v1/roadmap must return the exact persisted roadmap
    get_res = client.get("/api/v1/roadmap")
    assert get_res.status_code == 200
    assert get_res.headers.get("cache-control") == "no-store"
    assert get_res.json()["id"] == first_roadmap_id

    # Slow down daily learning pace to 30-60 minutes (45m) -> 15 est. weeks -> 16-week plan
    patch_pace = client.patch(
        "/api/v1/profile",
        headers={"X-CSRF-Token": csrf_token},
        json={"daily_learning_time": "30-60 minutes"},
    )
    assert patch_pace.status_code == 200

    regen_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert regen_res.status_code == 201
    regen_roadmap = regen_res.json()["roadmap"]
    assert regen_roadmap["id"] != first_roadmap_id
    assert regen_roadmap["total_weeks"] == 16
    assert regen_roadmap["total_tasks_count"] == 48
    assert regen_roadmap["project"]["start_week"] == 9
    assert regen_roadmap["project"]["duration_weeks"] == 4

    # Verify old roadmap was archived and only the new one is active in PostgreSQL
    db_roadmaps = list(
        db_session.scalars(
            select(Roadmap)
            .where(Roadmap.user_id == user_id)
            .order_by(Roadmap.id.asc())
        ).all()
    )
    assert len(db_roadmaps) == 2
    assert db_roadmaps[0].id == first_roadmap_id
    assert db_roadmaps[0].is_active is False
    assert db_roadmaps[1].id == regen_roadmap["id"]
    assert db_roadmaps[1].is_active is True


def test_toggle_roadmap_tasks_updates_week_phase_and_overall_progress(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "roadmap.progress@example.com")
    _complete_onboarding(client, csrf_token)

    gen_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert gen_res.status_code == 201
    phase1 = gen_res.json()["roadmap"]["phases"][0]
    week1_tasks = phase1["weeks"][0]["tasks"]
    week2_tasks = phase1["weeks"][1]["tasks"]

    # 1. Complete first task of Week 1 (1/3 week, 1/6 phase, 1/24 overall)
    t1_res = client.patch(
        f"/api/v1/roadmap/tasks/{week1_tasks[0]['id']}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": True},
    )
    assert t1_res.status_code == 200
    assert t1_res.headers.get("cache-control") == "no-store"
    t1_body = t1_res.json()
    assert t1_body["task"]["is_completed"] is True
    assert t1_body["task"]["completed_at"] is not None
    assert t1_body["week_progress_percentage"] == 33
    assert t1_body["phase_progress_percentage"] == 17
    assert t1_body["overall_progress_percentage"] == 4
    assert t1_body["current_week"] == 1

    # 2. Complete remaining tasks of Week 1 -> Week 1 hits 100%, current_week moves to 2
    for task in week1_tasks[1:]:
        res = client.patch(
            f"/api/v1/roadmap/tasks/{task['id']}",
            headers={"X-CSRF-Token": csrf_token},
            json={"is_completed": True},
        )
        assert res.status_code == 200

    mid_roadmap = client.get("/api/v1/roadmap").json()
    assert mid_roadmap["current_week"] == 2
    assert mid_roadmap["current_phase_number"] == 1
    assert mid_roadmap["completed_tasks_count"] == 3
    assert mid_roadmap["overall_progress_percentage"] == 12
    assert mid_roadmap["phases"][0]["progress_percentage"] == 50
    assert mid_roadmap["phases"][0]["status"] == "Current"
    assert mid_roadmap["phases"][0]["weeks"][0]["status"] == "Completed"
    assert mid_roadmap["phases"][0]["weeks"][1]["status"] == "In Progress"

    # 3. Complete all tasks of Week 2 -> Phase 1 completes, Phase 2 becomes Current
    for task in week2_tasks:
        res = client.patch(
            f"/api/v1/roadmap/tasks/{task['id']}",
            headers={"X-CSRF-Token": csrf_token},
            json={"is_completed": True},
        )
        assert res.status_code == 200

    after_phase1 = client.get("/api/v1/roadmap").json()
    assert after_phase1["current_week"] == 3
    assert after_phase1["current_phase_number"] == 2
    assert after_phase1["overall_progress_percentage"] == 25
    assert after_phase1["phases"][0]["status"] == "Completed"
    assert after_phase1["phases"][0]["progress_percentage"] == 100
    assert after_phase1["phases"][1]["status"] == "Current"

    # 4. Uncheck Task 1 of Week 1 -> completed_at cleared, current_week reverts to 1
    uncheck_res = client.patch(
        f"/api/v1/roadmap/tasks/{week1_tasks[0]['id']}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": False},
    )
    assert uncheck_res.status_code == 200
    uncheck_body = uncheck_res.json()
    assert uncheck_body["task"]["is_completed"] is False
    assert uncheck_body["task"]["completed_at"] is None
    assert uncheck_body["week_progress_percentage"] == 67
    assert uncheck_body["current_week"] == 1


def test_regenerate_for_different_career_archives_old_and_blocks_old_tasks(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "roadmap.switch@example.com")
    _complete_onboarding(client, csrf_token)

    first_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert first_res.status_code == 201
    old_task_id = first_res.json()["roadmap"]["phases"][0]["weeks"][0]["tasks"][0]["id"]

    # Regenerate explicitly for Data Engineer (with mixed-case & spaces)
    de_res = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_token},
        json={"career_slug": "  Data-Engineer  "},
    )
    assert de_res.status_code == 201
    de_roadmap = de_res.json()["roadmap"]
    assert de_roadmap["career_slug"] == "data-engineer"
    assert de_roadmap["career_title"] == "Data Engineer"
    assert de_roadmap["project"]["title"] == "Build an Automated ETL Data Pipeline & Warehouse"

    # Tasks from the archived roadmap can no longer be toggled
    archived_toggle = client.patch(
        f"/api/v1/roadmap/tasks/{old_task_id}",
        headers={"X-CSRF-Token": csrf_token},
        json={"is_completed": True},
    )
    assert archived_toggle.status_code == 404
    assert archived_toggle.json()["error"]["code"] == "ROADMAP_TASK_NOT_FOUND"


def test_roadmap_validation_and_cross_user_isolation(
    client: TestClient,
    db_session: Session,
) -> None:
    # User A generates a roadmap
    _, csrf_a = _register_and_get_csrf(client, "roadmap.user.a@example.com")
    _complete_onboarding(client, csrf_a)
    gen_a = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_a},
    )
    assert gen_a.status_code == 201
    user_a_task_id = gen_a.json()["roadmap"]["phases"][0]["weeks"][0]["tasks"][0]["id"]

    # Validation checks on generate & toggle
    unknown_role = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_a},
        json={"career_slug": "nonexistent-role"},
    )
    assert unknown_role.status_code == 404
    assert unknown_role.json()["error"]["code"] == "CAREER_ROLE_NOT_FOUND"

    bad_slug = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_a},
        json={"career_slug": "bad slug!"},
    )
    assert bad_slug.status_code == 422

    mass_assign_gen = client.post(
        "/api/v1/roadmap/generate",
        headers={"X-CSRF-Token": csrf_a},
        json={"user_id": 999},
    )
    assert mass_assign_gen.status_code == 422

    bad_task_id = client.patch(
        "/api/v1/roadmap/tasks/0",
        headers={"X-CSRF-Token": csrf_a},
        json={"is_completed": True},
    )
    assert bad_task_id.status_code == 422

    mass_assign_toggle = client.patch(
        f"/api/v1/roadmap/tasks/{user_a_task_id}",
        headers={"X-CSRF-Token": csrf_a},
        json={"is_completed": True, "title": "hacked"},
    )
    assert mass_assign_toggle.status_code == 422

    # Switch to User B and attempt to toggle User A's task
    client.cookies.clear()
    _, csrf_b = _register_and_get_csrf(client, "roadmap.user.b@example.com")
    _complete_onboarding(client, csrf_b)
    assert (
        client.post(
            "/api/v1/roadmap/generate",
            headers={"X-CSRF-Token": csrf_b},
        ).status_code
        == 201
    )

    cross_user_toggle = client.patch(
        f"/api/v1/roadmap/tasks/{user_a_task_id}",
        headers={"X-CSRF-Token": csrf_b},
        json={"is_completed": True},
    )
    assert cross_user_toggle.status_code == 404
    assert cross_user_toggle.json()["error"]["code"] == "ROADMAP_TASK_NOT_FOUND"

    # Verify User A's task remains untouched in PostgreSQL
    db_task_a = db_session.scalar(
        select(RoadmapTask).where(RoadmapTask.id == user_a_task_id)
    )
    assert db_task_a is not None
    assert db_task_a.is_completed is False