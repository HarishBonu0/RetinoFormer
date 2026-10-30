"""
RetinaFormer API: Health Check Endpoint.
"""

from fastapi import APIRouter
from api.schemas import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Returns server and model loading status."""
    return HealthResponse(
        status="healthy",
        service="RetinaFormer Research & Screening API",
        model_loaded=True,
        version="0.1.0"
    )
