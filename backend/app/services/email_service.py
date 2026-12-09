import json
import smtplib
import urllib.error
import urllib.request
from email.message import EmailMessage

from app.core.config import settings
from app.core.logging import get_logger

logger = get_logger(__name__)

BREVO_TRANSACTIONAL_EMAIL_URL = "https://api.brevo.com/v3/smtp/email"


def _send_via_brevo_api(
    to_email: str,
    subject: str,
    plain_text: str,
    html_body: str,
) -> None:
    payload = {
        "sender": {
            "name": settings.SMTP_FROM_NAME,
            "email": settings.SMTP_FROM_EMAIL,
        },
        "to": [{"email": to_email}],
        "subject": subject,
        "htmlContent": html_body,
        "textContent": plain_text,
    }

    request = urllib.request.Request(
        BREVO_TRANSACTIONAL_EMAIL_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "accept": "application/json",
            "api-key": settings.BREVO_API_KEY.strip(),
            "content-type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            status_code = response.getcode()
            if status_code not in (200, 201, 202):
                raise RuntimeError(f"Brevo API returned unexpected status: {status_code}")
    except urllib.error.HTTPError as exc:
        error_detail = exc.read().decode("utf-8", errors="ignore")
        logger.error(
            "Brevo API HTTP error",
            extra={"status_code": exc.code, "detail": error_detail, "to_email": to_email},
        )
        raise RuntimeError(f"Brevo API failed ({exc.code}): {error_detail}") from exc

    logger.info(
        "Email delivered via Brevo HTTPS API",
        extra={"to_email": to_email, "subject": subject},
    )


def _deliver_email(
    to_email: str,
    subject: str,
    plain_text: str,
    html_body: str,
) -> None:
    """Send an email via Brevo HTTPS API, SMTP, or log it in console mode."""
    if settings.EMAIL_MODE == "console":
        logger.info(
            "Email sent in console mode",
            extra={"to_email": to_email, "subject": subject},
        )
        print("\n" + "=" * 60)
        print("[CareerOrbit AI Email — CONSOLE MODE]")
        print(f"To:      {to_email}")
        print(f"Subject: {subject}")
        print("-" * 60)
        print(plain_text)
        print("=" * 60 + "\n")
        return

    if settings.EMAIL_MODE == "brevo_api":
        _send_via_brevo_api(to_email, subject, plain_text, html_body)
        return

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_FROM_EMAIL}>"
    msg["To"] = to_email
    msg.set_content(plain_text)
    msg.add_alternative(html_body, subtype="html")

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
        server.ehlo()
        server.starttls()
        server.ehlo()
        server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.send_message(msg)

    logger.info(
        "Email delivered via SMTP",
        extra={"to_email": to_email, "subject": subject},
    )


def send_verification_otp_email(
    to_email: str,
    otp_code: str,
    expire_minutes: int,
) -> None:
    subject = f"{otp_code} is your CareerOrbit AI verification code"
    plain_text = (
        f"Welcome to CareerOrbit AI!\n\n"
        f"Your 6-digit email verification code is: {otp_code}\n\n"
        f"This code expires in {expire_minutes} minutes.\n"
        f"If you did not create a CareerOrbit AI account, you can safely ignore this email."
    )
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #0f172a;">
      <h2 style="margin: 0 0 12px; color: #4f46e5;">Verify your CareerOrbit AI email</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        Enter the 6-digit verification code below to activate your account:
      </p>
      <div style="margin: 24px 0; padding: 18px; background: #f1f5f9; border-radius: 12px; text-align: center;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #0f172a;">{otp_code}</span>
      </div>
      <p style="font-size: 13px; color: #64748b;">
        This code expires in <strong>{expire_minutes} minutes</strong>. Never share this code with anyone.
      </p>
    </div>
    """
    _deliver_email(to_email, subject, plain_text, html_body)


def send_password_reset_otp_email(
    to_email: str,
    otp_code: str,
    expire_minutes: int,
) -> None:
    subject = f"{otp_code} is your CareerOrbit AI password reset code"
    plain_text = (
        f"We received a request to reset your CareerOrbit AI password.\n\n"
        f"Your 6-digit password reset code is: {otp_code}\n\n"
        f"This code expires in {expire_minutes} minutes.\n"
        f"If you did not request a password reset, you can safely ignore this email."
    )
    html_body = f"""
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #0f172a;">
      <h2 style="margin: 0 0 12px; color: #4f46e5;">Reset your CareerOrbit AI password</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        Use the 6-digit code below to set a new password for your account:
      </p>
      <div style="margin: 24px 0; padding: 18px; background: #f1f5f9; border-radius: 12px; text-align: center;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #0f172a;">{otp_code}</span>
      </div>
      <p style="font-size: 13px; color: #64748b;">
        This code expires in <strong>{expire_minutes} minutes</strong>. If you didn&apos;t request this, ignore this email.
      </p>
    </div>
    """
    _deliver_email(to_email, subject, plain_text, html_body)