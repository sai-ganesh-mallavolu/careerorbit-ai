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


def test_career_twin_endpoints_require_authentication(client: TestClient) -> None:
    endpoints = [
        ("GET", "/api/v1/career-twin", None),
        (
            "POST",
            "/api/v1/career-twin/simulate",
            {
                "daily_learning_minutes": 90,
                "horizon_weeks": 12,
                "consistency_percentage": 80,
            },
        ),
    ]

    for method, path, body in endpoints:
        response = client.request(method, path, json=body)
        assert response.status_code == 401
        assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_career_twin_returns_404_before_onboarding_completed(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "twin.guard@example.com")

    get_res = client.get("/api/v1/career-twin")
    assert get_res.status_code == 404
    assert get_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"

    sim_res = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_token},
        json={"daily_learning_minutes": 90, "horizon_weeks": 8, "consistency_percentage": 75},
    )
    assert sim_res.status_code == 404
    assert sim_res.json()["error"]["code"] == "PROFILE_NOT_FOUND"


def test_career_twin_simulate_enforces_csrf_protection(client: TestClient) -> None:
    _, csrf_token = _register_and_get_csrf(client, "twin.csrf@example.com")
    _complete_onboarding(client, csrf_token)

    payload = {
        "daily_learning_minutes": 120,
        "horizon_weeks": 10,
        "consistency_percentage": 85,
    }

    no_csrf = client.post("/api/v1/career-twin/simulate", json=payload)
    assert no_csrf.status_code == 403
    assert no_csrf.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

    wrong_csrf = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": "invalid-csrf-token"},
        json=payload,
    )
    assert wrong_csrf.status_code == 403
    assert wrong_csrf.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"


def test_get_career_twin_returns_scenarios_skill_projections_and_growth_factors(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "twin.scenarios@example.com")
    _complete_onboarding(client, csrf_token)

    response = client.get("/api/v1/career-twin")
    assert response.status_code == 200
    assert response.headers.get("cache-control") == "no-store"

    body = response.json()
    assert body["career_slug"] == "software-engineer"
    assert body["career_title"] == "Software Engineer"
    assert body["current_score"] == 44
    assert body["daily_learning_minutes"] == 150
    assert body["default_scenario_id"] == "steady"
    assert "not a hiring guarantee" in body["disclaimer"]

    scenarios = {item["id"]: item for item in body["scenarios"]}
    assert list(scenarios.keys()) == ["current", "steady", "focused"]

    current = scenarios["current"]
    steady = scenarios["steady"]
    focused = scenarios["focused"]

    assert current["projected_score"] == 44
    assert current["score_delta"] == 0
    assert current["improvement_label"] == "+0"
    assert current["timeline_weeks"] == 0
    assert current["timeline_label"] == "Today"

    assert steady["projected_score"] > current["projected_score"]
    assert steady["score_delta"] == steady["projected_score"] - current["projected_score"]
    assert steady["improvement_label"] == f"+{steady['score_delta']}"

    assert focused["projected_score"] >= steady["projected_score"]
    assert focused["timeline_weeks"] >= steady["timeline_weeks"]

    # Skill projections remain monotonic across scenarios
    projections = body["skill_projections"]
    assert len(projections) == 5
    for item in projections:
        assert item["current_level"] <= item["steady_level"] <= item["focused_level"]
        assert item["steady_delta"] == item["steady_level"] - item["current_level"]
        assert item["focused_delta"] == item["focused_level"] - item["current_level"]

    # Growth factors mirror Orbit Score weights (45 + 25 + 20 + 10 = 100)
    factors = body["growth_factors"]
    assert len(factors) == 4
    assert sum(f["weight_percentage"] for f in factors) == 100


def test_simulate_custom_scenario_supports_custom_pace_and_career_switch(
    client: TestClient,
) -> None:
    _, csrf_token = _register_and_get_csrf(client, "twin.simulate@example.com")
    _complete_onboarding(client, csrf_token)

    low_effort_res = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_token},
        json={
            "daily_learning_minutes": 30,
            "horizon_weeks": 2,
            "consistency_percentage": 50,
        },
    )
    assert low_effort_res.status_code == 200
    assert low_effort_res.headers.get("cache-control") == "no-store"
    low_body = low_effort_res.json()

    high_effort_res = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_token},
        json={
            "daily_learning_minutes": 180,
            "horizon_weeks": 16,
            "consistency_percentage": 95,
        },
    )
    assert high_effort_res.status_code == 200
    high_body = high_effort_res.json()

    assert high_body["career_slug"] == "software-engineer"
    assert high_body["projected_score"] > low_body["projected_score"]
    assert high_body["score_delta"] > 0
    assert high_body["timeline_label"] == "16 weeks"
    assert len(high_body["assumptions"]) >= 3

    # Preview an alternative career role without mutating the user's saved target career
    de_res = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_token},
        json={
            "career_slug": "  Data-Engineer  ",
            "daily_learning_minutes": 120,
            "horizon_weeks": 12,
            "consistency_percentage": 85,
        },
    )
    assert de_res.status_code == 200
    de_body = de_res.json()
    assert de_body["career_slug"] == "data-engineer"
    assert de_body["career_title"] == "Data Engineer"
    assert de_body["projected_score"] >= de_body["current_score"]
    assert len(de_body["skill_projections"]) > 0

    # Confirm user's actual target career remained Software Engineer
    after_get = client.get("/api/v1/career-twin").json()
    assert after_get["career_slug"] == "software-engineer"


def test_career_twin_validation_and_cross_user_isolation(
    client: TestClient,
) -> None:
    # User A builds roadmap + completes a mission
    _, csrf_a = _register_and_get_csrf(client, "twin.user.a@example.com")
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

    # Validation checks on /simulate
    unknown_role = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_a},
        json={"career_slug": "nonexistent-role"},
    )
    assert unknown_role.status_code == 404
    assert unknown_role.json()["error"]["code"] == "CAREER_ROLE_NOT_FOUND"

    bad_slug = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_a},
        json={"career_slug": "bad slug!"},
    )
    assert bad_slug.status_code == 422

    bad_horizon = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_a},
        json={"horizon_weeks": 0},
    )
    assert bad_horizon.status_code == 422

    bad_consistency = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_a},
        json={"consistency_percentage": 150},
    )
    assert bad_consistency.status_code == 422

    mass_assign = client.post(
        "/api/v1/career-twin/simulate",
        headers={"X-CSRF-Token": csrf_a},
        json={"user_id": 999},
    )
    assert mass_assign.status_code == 422

    user_a_twin = client.get("/api/v1/career-twin").json()

    # Switch to User B with lower skills and no roadmap/missions
    client.cookies.clear()
    _, csrf_b = _register_and_get_csrf(client, "twin.user.b@example.com")
    _complete_onboarding(
        client,
        csrf_b,
        skills=[{"name": "Python", "proficiency_level": 1}],
        target_career="Data Engineer",
    )
    user_b_twin = client.get("/api/v1/career-twin").json()

    assert user_a_twin["career_slug"] == "software-engineer"
    assert user_b_twin["career_slug"] == "data-engineer"
    assert user_a_twin["current_score"] > user_b_twin["current_score"]