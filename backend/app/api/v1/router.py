from fastapi import APIRouter

from app.api.v1.admin import router as admin_router
from app.api.v1.auth import router as auth_router
from app.api.v1.career_twin import router as career_twin_router
from app.api.v1.careers import router as careers_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.health import router as health_router
from app.api.v1.missions import router as missions_router
from app.api.v1.onboarding import router as onboarding_router
from app.api.v1.profile import router as profile_router
from app.api.v1.profile import skills_router
from app.api.v1.progress import router as progress_router
from app.api.v1.roadmap import router as roadmap_router
from app.api.v1.skill_gap import router as skill_gap_router

api_v1_router = APIRouter()

api_v1_router.include_router(health_router)
api_v1_router.include_router(auth_router)
api_v1_router.include_router(admin_router)
api_v1_router.include_router(onboarding_router)
api_v1_router.include_router(profile_router)
api_v1_router.include_router(skills_router)
api_v1_router.include_router(careers_router)
api_v1_router.include_router(skill_gap_router)
api_v1_router.include_router(roadmap_router)
api_v1_router.include_router(missions_router)
api_v1_router.include_router(progress_router)
api_v1_router.include_router(career_twin_router)
api_v1_router.include_router(dashboard_router)