"""
RetinaFormer FastAPI Server Application.
Provides RESTful inference endpoints for diabetic retinopathy screening and research.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import health, predict

app = FastAPI(
    title="RetinaFormer AI Platform API",
    description="Hybrid Vision Transformer & Quantum VQC Diabetic Retinopathy Screening API",
    version="0.1.0"
)

# CORS configuration allowing requests from the Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routes
app.include_router(health.router, prefix="/api", tags=["Health"])
app.include_router(predict.router, prefix="/api", tags=["Inference"])


@app.get("/")
def root():
    return {
        "service": "RetinaFormer AI API",
        "documentation": "/docs",
        "health_check": "/api/health",
        "predict_endpoint": "/api/predict"
    }
