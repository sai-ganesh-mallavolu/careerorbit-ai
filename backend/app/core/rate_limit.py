from collections import deque
from threading import Lock
import time

from fastapi import Request

from app.core.config import settings
from app.core.exceptions import TooManyRequestsError


class InMemoryRateLimiter:
    """Thread-safe sliding-window rate limiter for protecting auth endpoints.

    Note: Designed for single-instance development and initial deployment.
    For multi-worker or multi-instance production scaling, back this interface
    with Redis without changing route callers.
    """

    def __init__(self, max_attempts: int, window_seconds: int) -> None:
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = {}
        self._lock = Lock()

    def enforce(self, key: str) -> None:
        """Record an attempt for key or raise TooManyRequestsError if limit exceeded."""
        now = time.monotonic()
        cutoff = now - self.window_seconds

        with self._lock:
            self._prune_if_oversized(cutoff)
            bucket = self._buckets.get(key)
            if bucket is None:
                bucket = deque()
                self._buckets[key] = bucket

            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= self.max_attempts:
                raise TooManyRequestsError(
                    "Too many authentication attempts. Please wait a few minutes and try again."
                )

            bucket.append(now)

    def reset(self) -> None:
        """Clear all recorded rate-limit buckets (used in automated tests)."""
        with self._lock:
            self._buckets.clear()

    def _prune_if_oversized(self, cutoff: float) -> None:
        """Prevent unbounded memory growth if many unique keys hit the API."""
        if len(self._buckets) < 10_000:
            return
        stale_keys = [
            bucket_key
            for bucket_key, timestamps in self._buckets.items()
            if not timestamps or timestamps[-1] <= cutoff
        ]
        for bucket_key in stale_keys:
            self._buckets.pop(bucket_key, None)


def get_client_ip(request: Request) -> str:
    """Return the direct client IP address safely without trusting spoofed headers."""
    if request.client and request.client.host:
        return request.client.host[:45]
    return "unknown"


auth_rate_limiter = InMemoryRateLimiter(
    max_attempts=settings.AUTH_RATE_LIMIT_MAX_ATTEMPTS,
    window_seconds=settings.AUTH_RATE_LIMIT_WINDOW_SECONDS,
)