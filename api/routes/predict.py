"""
RetinaFormer API: Prediction & Inference Endpoint.
Validates uploaded fundus images, runs RetinaFormer model, and produces
clinical predictions with Grad-CAM heatmaps.
"""

from fastapi import APIRouter, File, UploadFile, HTTPException
from api.schemas import PredictionResponse
from src.inference.predictor import RetinaFormerPredictor
from src.data.validation import validate_fundus_image

router = APIRouter()

# Global predictor instance
_predictor = None


def get_predictor() -> RetinaFormerPredictor:
    global _predictor
    if _predictor is None:
        _predictor = RetinaFormerPredictor("models/hybrid/retinaformer_init.pt")
    return _predictor


@router.post("/predict", response_model=PredictionResponse)
async def predict_retina(file: UploadFile = File(...)):
    """
    Accepts a retinal fundus image file, performs validation,
    runs the RetinaFormer model, and returns predicted severity grade and heatmap.
    """
    # 1. Validate content type
    allowed_types = ["image/jpeg", "image/png", "image/jpg", "image/bmp", "image/webp"]
    if file.content_type and file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{file.content_type}'. Please upload a JPG or PNG retinal fundus image."
        )

    # 2. Read and validate file size (max 15 MB)
    contents = await file.read()
    if len(contents) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(contents) > 15 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image file exceeds maximum 15MB limit.")

    # 3. Verify that image is a genuine retinal fundus photograph (reject human faces, animals, landscapes)
    is_valid, validation_msg = validate_fundus_image(contents)
    if not is_valid:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid image input: {validation_msg}"
        )

    # 4. Run inference
    try:
        predictor = get_predictor()
        result = predictor.predict(contents, generate_explanation=True)
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Image processing failed: {str(e)}")

    return PredictionResponse(**result)
