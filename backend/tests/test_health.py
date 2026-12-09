from collections.abc import Generator

from fastapi.testclient import TestClient
from sqlalchemy.exc import SQLAlchemyError

from app.db.database import get_db
from app.main import app


def test_root_endpoint(client: TestClient) -> None:
    response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {
        "message": "CareerOrbit AI Backend is running!",
    }


def test_health_check_connected(client: TestClient) -> None:
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["app"] == "CareerOrbit AI"
    assert data["database"] == "connected"


def test_health_check_database_failure_returns_503_safely(
    client: TestClient,
) -> None:
    class FailingSession:
        def execute(self, *args, **kwargs):
            raise SQLAlchemyError("Simulated internal DB error details")

    def override_get_db() -> Generator[FailingSession, None, None]:
        yield FailingSession()

    app.dependency_overrides[get_db] = override_get_db
    try:
        response = client.get("/api/v1/health")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    data = response.json()
    assert data["status"] == "degraded"
    assert data["database"] == "disconnected"
    # Ensure internal exception details are never leaked to clients
    assert "Simulated internal DB error details" not in response.text


def test_not_found_returns_consistent_error_format(
    client: TestClient,
) -> None:
    response = client.get("/api/v1/does-not-exist")

    assert response.status_code == 404
    assert response.json() == {
        "error": {
            "code": "HTTP_404",
            "message": "Not Found",
        }
    }


def test_cors_allows_configured_frontend_origin(
    client: TestClient,
) -> None:
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert response.headers.get("access-control-allow-credentials") == "true"