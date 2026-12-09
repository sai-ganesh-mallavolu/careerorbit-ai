import hashlib
import hmac
import secrets

from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from app.core.config import settings

# OWASP-aligned Argon2id configuration (memory-hard, resistant to GPU/side-channel attacks)
_password_hasher = PasswordHasher(
    time_cost=3,
    memory_cost=65536,  # 64 MiB
    parallelism=4,
    hash_len=32,
    salt_len=16,
    type=Type.ID,
)

# Precomputed dummy hash used during login when an email does not exist,
# so response timing does not reveal whether an account exists.
_DUMMY_PASSWORD_HASH = _password_hasher.hash("careerorbit-timing-protection-dummy")


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against a stored Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError, VerificationError):
        return False


def verify_dummy_password(plain_password: str) -> None:
    """Run Argon2id verification against a dummy hash to equalize login timing."""
    verify_password(plain_password, _DUMMY_PASSWORD_HASH)


def password_needs_rehash(password_hash: str) -> bool:
    """Check if an existing hash should be upgraded to current Argon2id parameters."""
    try:
        return _password_hasher.check_needs_rehash(password_hash)
    except InvalidHashError:
        return True


def generate_secure_token(num_bytes: int = 32) -> str:
    """Generate a URL-safe cryptographically secure random token."""
    return secrets.token_urlsafe(num_bytes)


def generate_numeric_otp(length: int = 6) -> str:
    """Generate a cryptographically secure zero-padded numeric OTP."""
    return f"{secrets.randbelow(10 ** length):0{length}d}"


def hash_session_token(raw_token: str) -> str:
    """Create an HMAC-SHA256 digest of a raw session token for safe DB storage."""
    secret_key = settings.SECRET_KEY.strip()
    if len(secret_key) < 32:
        raise RuntimeError(
            "SECRET_KEY must be configured with at least 32 characters in .env."
        )
    return hmac.new(
        key=secret_key.encode("utf-8"),
        msg=raw_token.encode("utf-8"),
        digestmod=hashlib.sha256,
    ).hexdigest()


def hash_otp_code(user_id: int, purpose: str, otp_code: str) -> str:
    """Bind an OTP to user_id and purpose using HMAC-SHA256 before DB storage."""
    secret_key = settings.SECRET_KEY.strip()
    if len(secret_key) < 32:
        raise RuntimeError(
            "SECRET_KEY must be configured with at least 32 characters in .env."
        )
    payload = f"{user_id}:{purpose}:{otp_code.strip()}"
    return hmac.new(
        key=secret_key.encode("utf-8"),
        msg=payload.encode("utf-8"),
        digestmod=hashlib.sha256,
    ).hexdigest()


def constant_time_compare(value_a: str, value_b: str) -> bool:
    """Compare two secrets/tokens in constant time to prevent timing attacks."""
    return hmac.compare_digest(value_a, value_b)