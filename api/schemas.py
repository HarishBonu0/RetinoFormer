"""
RetinaFormer API Schemas & Data Contracts.
"""

from typing import Optional, Dict, List, Any
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str = Field(..., description="Server status")
    service: str = Field(..., description="Service name")
    model_loaded: bool = Field(..., description="Whether RetinaFormer model is loaded")
    version: str = Field(..., description="API version")


class PredictionResponse(BaseModel):
    predicted_class: int = Field(..., ge=0, le=4, description="Diabetic Retinopathy Grade (0-4)")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Prediction confidence score")
    grade_label: str = Field(..., description="Clinical label for the predicted grade")
    message: str = Field(..., description="Clinical observation and visual findings")
    next_step: str = Field(..., description="Recommended medical follow-up actions")
    prediction_source: str = Field(
        "google_vision_ai",
        description="Source of prediction, e.g. 'google_vision_ai'"
    )
    heatmap_base64: Optional[str] = Field(None, description="Base64 encoded Grad-CAM lesion heatmap")
    overlay_base64: Optional[str] = Field(None, description="Base64 encoded heatmap blended on fundus image")
    lesion_overlay_base64: Optional[str] = Field(None, description="Base64 encoded image with annotated dark spots & lesions")
    clahe_base64: Optional[str] = Field(None, description="Base64 encoded green-channel CLAHE contrast image")
    dark_spots_total: Optional[int] = Field(0, description="Total count of dark spots detected")
    microaneurysms_count: Optional[int] = Field(0, description="Total count of microaneurysms")
    hemorrhages_count: Optional[int] = Field(0, description="Total count of retinal hemorrhages")
    exudates_count: Optional[int] = Field(0, description="Total count of hard exudates")
    macular_threat: Optional[str] = Field("Preserved Foveal Zone", description="Assessment of macular threat")
    quadrant_distribution: Optional[Dict[str, int]] = Field(None, description="Lesion counts per retinal quadrant")
    next_organ_at_risk: Optional[Dict[str, Any]] = Field(None, description="Systemic microvascular organ predicted next at risk")
    detected_lesions: Optional[List[Dict[str, Any]]] = Field(None, description="Spatial coordinates of detected lesions")
    is_mock: bool = Field(False, description="Flag indicating if output is a simulated demonstration")
