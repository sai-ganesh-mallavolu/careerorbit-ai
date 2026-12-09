from fastapi.testclient import TestClient

from app.services import email_service

STRONG_PASSWORD = "CareerOrbit#2026"


def register_and_verify_user(
    client: TestClient,
    email: str,
    password: str = STRONG_PASSWORD,
) -> tuple[int, str]:
    """Register a user, capture the 6-digit verification OTP, verify email, and return (user_id, csrf_token)."""
    captured: dict[str, str] = {}
    original_sender = email_service.send_verification_otp_email

    def _capture_otp(to_email: str, otp_code: str, expire_minutes: int) -> None:
        captured["otp_code"] = otp_code
        original_sender(to_email, otp_code, expire_minutes)

    email_service.send_verification_otp_email = _capture_otp  # type: ignore[assignment]
    try:
        reg_res = client.post(
            "/api/v1/auth/register",
            json={"email": email, "password": password},
        )
        assert reg_res.status_code == 201, reg_res.text
    finally:
        email_service.send_verification_otp_email = original_sender  # type: ignore[assignment]

    otp_code = captured.get("otp_code")
    assert otp_code is not None and len(otp_code) == 6

    verify_res = client.post(
        "/api/v1/auth/verify-email",
        json={"email": email, "otp_code": otp_code},
    )
    assert verify_res.status_code == 200, verify_res.text
    body = verify_res.json()
    return body["user"]["id"], body["csrf_token"]