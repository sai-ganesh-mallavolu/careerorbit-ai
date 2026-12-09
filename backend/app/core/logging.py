import json
import logging
import sys
from datetime import datetime, timezone
from typing import Any

from app.core.config import settings

# Keys that must never appear in plain text inside structured log fields
SENSITIVE_KEY_FRAGMENTS = (
    "password",
    "secret",
    "token",
    "authorization",
    "api_key",
    "apikey",
    "cookie",
)

# Built-in Python LogRecord attributes (excluded when reading custom extra fields)
STANDARD_LOG_ATTRS = frozenset(
    {
        "name",
        "msg",
        "args",
        "levelname",
        "levelno",
        "pathname",
        "filename",
        "module",
        "exc_info",
        "exc_text",
        "stack_info",
        "lineno",
        "funcName",
        "created",
        "msecs",
        "relativeCreated",
        "thread",
        "threadName",
        "processName",
        "process",
        "message",
        "asctime",
        "taskName",
    }
)


def _redact_value(key: str, value: Any) -> Any:
    """Replace sensitive field values with [REDACTED]."""
    lower_key = key.lower()
    if any(fragment in lower_key for fragment in SENSITIVE_KEY_FRAGMENTS):
        return "[REDACTED]"
    if isinstance(value, dict):
        return {k: _redact_value(str(k), v) for k, v in value.items()}
    return value


def _extract_extra_fields(record: logging.LogRecord) -> dict[str, Any]:
    """Pull custom fields passed via logger.info(..., extra={...}) safely."""
    extra: dict[str, Any] = {}
    for key, value in record.__dict__.items():
        if key not in STANDARD_LOG_ATTRS and not key.startswith("_"):
            extra[key] = _redact_value(key, value)
    return extra


class JsonFormatter(logging.Formatter):
    """Outputs one structured JSON object per log line (used in staging/production)."""

    def format(self, record: logging.LogRecord) -> str:
        log_entry: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }

        extra = _extract_extra_fields(record)
        if extra:
            log_entry["context"] = extra

        if record.exc_info:
            log_entry["exception"] = self.formatException(record.exc_info)

        return json.dumps(log_entry, default=str)


class DevelopmentFormatter(logging.Formatter):
    """Outputs clean, human-readable structured logs for local development."""

    def format(self, record: logging.LogRecord) -> str:
        timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        base_line = (
            f"{timestamp} | {record.levelname:<8} | {record.name} | "
            f"{record.getMessage()}"
        )

        extra = _extract_extra_fields(record)
        if extra:
            context_str = " ".join(f"{k}={v}" for k, v in extra.items())
            base_line = f"{base_line} | {context_str}"

        if record.exc_info:
            base_line = f"{base_line}\n{self.formatException(record.exc_info)}"

        return base_line


def setup_logging() -> None:
    """Configure application-wide logging based on the active environment."""
    log_level = getattr(logging, settings.LOG_LEVEL, logging.INFO)

    handler = logging.StreamHandler(sys.stdout)
    handler.setLevel(log_level)

    if settings.is_development:
        handler.setFormatter(DevelopmentFormatter())
    else:
        handler.setFormatter(JsonFormatter())

    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.setLevel(log_level)
    root_logger.addHandler(handler)

    # Keep third-party framework loggers aligned without duplicate lines
    for logger_name in ("uvicorn", "uvicorn.error", "uvicorn.access"):
        framework_logger = logging.getLogger(logger_name)
        framework_logger.handlers.clear()
        framework_logger.propagate = True
        framework_logger.setLevel(log_level)


def get_logger(name: str) -> logging.Logger:
    """Return a named logger for any backend module."""
    return logging.getLogger(name)