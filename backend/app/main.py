from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.api.v1.router import api_v1_router
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import get_logger, setup_logging
from app.db.database import engine
from app.services.admin_service import ensure_admin_user

# Initialize structured logging before creating the app
setup_logging()
logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Handle application startup and graceful shutdown."""
    logger.info(
        "Starting CareerOrbit AI backend",
        extra={
            "environment": settings.ENVIRONMENT,
            "version": settings.APP_VERSION,
            "api_prefix": settings.API_V1_PREFIX,
        },
    )
    try:
        with Session(engine) as db:
            ensure_admin_user(db)
    except Exception as exc:
        logger.warning(
            "Skipped admin bootstrap check during startup",
            extra={"error": str(exc)},
        )

    yield
    logger.info("Shutting down CareerOrbit AI backend")
    engine.dispose()


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    docs_url="/docs" if not settings.is_production else None,
    redoc_url="/redoc" if not settings.is_production else None,
    openapi_url="/openapi.json" if not settings.is_production else None,
    lifespan=lifespan,
)

# Register application-wide exception handlers
register_exception_handlers(app)

# Configure CORS with explicit allowlists (supports future HTTP-only cookies)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "X-CSRF-Token",
        "X-Requested-With",
    ],
)

# Mount versioned API routes (/api/v1/...)
app.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)


@app.get("/", tags=["Root"])
def read_root() -> dict[str, str]:
    return {
        "message": "CareerOrbit AI Backend is running!",
    }