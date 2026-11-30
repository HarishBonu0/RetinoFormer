# RetinaFormer

Hybrid Quantum-Classical Vision Transformer, Retinal Biomarker Quantification, and Interactive 3D Clinical Visualization Platform for Diabetic Retinopathy Screening.

---

## Architecture Overview

RetinaFormer combines classical Vision Transformer feature extraction, parameterized variational quantum circuits, computer-vision lesion localization, and interactive WebGL anatomical rendering across three layers:

1. **Deep Learning & Quantum Classification (`src/models/`)**
   - **Vision Transformer Backbone**: `vit_base_patch16_224` (`timm`) extracting 768-dimensional spatial representations from `224x224` CLAHE-normalized fundus scans (85,798,656 parameters).
   - **Adaptive Feature Selector**: Projection head (`Linear(768, 128) -> LayerNorm -> GELU -> Dropout(0.2) -> Linear(128, 8) -> Tanh * pi`, 99,720 parameters) bounding representations to `[-pi, pi]` for qubit encoding.
   - **Variational Quantum Circuit (VQC)**: 8-qubit PennyLane `default.qubit` layer wrapped via `qml.qnn.TorchLayer` using `AngleEmbedding(rotation='Y')`, 4 layers of `StronglyEntanglingLayers` (96 trainable quantum parameters), and Pauli-Z expectation measurement.
   - **Classification Head**: 5-class head (`Linear(8, 32) -> GELU -> Dropout -> Linear(32, 5)`, 453 parameters) predicting International Clinical Diabetic Retinopathy (ICDR) Grades 0-4. Total parameters: **85,898,925**.
   - **Severity-Aware Training (`src/losses/`, `src/training/`)**: Includes ordinal penalty weighting and a ResNet-50 `BaselineCNN` comparator (`src/models/baseline/cnn.py`).

2. **Computer Vision Lesion Quantification & Circled Grad-CAM (`src/explainability/`)**
   - **Fundus Spectral Validation Guard (`src/data/validation.py`)**: Enforces minimum resolution (`>= 120x120`), aspect ratio (`<= 2.2`), dynamic exposure bounds, and Red/Blue choroidal spectral balance to reject non-fundus inputs.
   - **Lesion Detector (`src/explainability/lesion_detector.py`)**: Interior FOV mask erosion (`4.5%` border exclusion), multi-scale tubular morphological vessel tree exclusion, large-kernel optic disc masking, annular ring local contrast scoring, and shape filtering (`aspect_ratio`, `solidity`, `circularity`) to separate microaneurysms, dot/blot hemorrhages, and hard exudates without vessel false positives.
   - **Circled Grad-CAM (`src/explainability/gradcam.py`)**: Anchors thermal activation strictly to verified lesion clusters (suppressing untrained ViT gradient noise when fine-tuned weights are absent) and overlays crisp circular focus rings around genuinely affected areas.

3. **FastAPI Service & Interactive 3D Web Application (`api/`, `frontend/`)**
   - **Inference API (`api/`)**: Exposes `GET /api/health` and `POST /api/predict` returning structured predictions (`PredictionResponse` schema), lesion coordinates (`detected_lesions`), 4-quadrant lesion spread, systemic organ risk estimates (`next_organ_at_risk`), and Base64 visualizations.
   - **Frontend Platform (`frontend/`)**: React 18 + Vite single-page application featuring:
     - **Grad-CAM Comparison Viewer (`GradCAMViewer.jsx`)**: Split-slider comparison across original scan, color-coded circled lesions, Grad-CAM affected circles, isolated activation spots, and CLAHE green-channel views.
     - **Interactive 3D Eye Explorer (`EyeExplorerPage.jsx`, `EyeModel3D.jsx`)**: React Three Fiber ocular cutaway with concave posterior retina UV texture projection and 3D lesion pins synchronized with uploaded scans.
     - **Interactive 3D Body Anatomy Explorer (`BodyExplorerPage.jsx`, `frontend/src/components/anatomy/`)**: Multi-layer 3D anatomy system (`human_body.glb` translucent skin shell paired with procedural brain, eyes, heart, lungs, liver, kidneys, pancreas, stomach, intestines, vascular tree, nervous pathways, and skeleton) linking observed retinal biomarkers to systemic microvascular risk dossiers.
     - **Offline/Cloud Fallback CV (`frontend/src/services/api.js`)**: Client-side Canvas CV analyzer (local ring contrast subtraction + 8-direction vessel continuity rejection) plus optional Google Gemini Vision XAI and Supabase record archiving (`supabase_schema.sql`), alongside a Leaflet + Overpass API specialist locator (`SpecialistPage.jsx`).

---

## Model Provenance & Clinical Scope

`models/hybrid/retinaformer_init.pt` is an architecture-verified initialization checkpoint (`scripts/smoke_test.py`) validating forward tensor dimensions and analytical quantum gradient backpropagation. Until full multi-epoch clinical convergence weights (e.g., EyePACS / APTOS 2019) are supplied, `RetinaFormerPredictor` anchors diagnostic grading and spatial localization strictly to quantitative image biomarker extraction rather than uncalibrated random classifier outputs. This software is intended strictly for research and decision-support education and does not constitute medical diagnosis.

---

## Directory Structure

```text
RetinaFormer/
├── api/                         # FastAPI application, Pydantic schemas, REST routes
│   ├── routes/                  # /api/health and /api/predict endpoints
│   ├── app.py                   # CORS middleware and router mounting
│   └── schemas.py               # Typed response contracts
├── configs/                     # Training and architecture YAML specifications
├── data/manifests/              # Stratified dataset split manifests (train/val/test CSVs)
├── frontend/                    # React 18 + Vite + Three.js web platform
│   ├── public/models/           # 3D anatomical outer body asset (human_body.glb)
│   └── src/
│       ├── components/          # UI modules, GradCAMViewer, EyeModel3D, anatomy/
│       ├── data/                # Curated regional specialist reference dataset
│       ├── i18n/                # Localization bundles (en, hi, te)
│       ├── pages/               # Analyze, Result, EyeExplorer, BodyExplorer, Specialist, History
│       └── services/            # Unified API/Gemini/Client-CV orchestrator and Supabase client
├── models/hybrid/               # Local checkpoint directory (gitignored .pt weights)
├── scripts/smoke_test.py        # End-to-end architecture & quantum gradient verification
├── src/
│   ├── data/                    # Fundus validator, manifest builder, PyTorch Dataset/DataLoader
│   ├── explainability/          # Quantitative lesion detector and circled Grad-CAM engine
│   ├── inference/               # Unified RetinaFormerPredictor orchestrator
│   ├── losses/                  # Severity-aware ordinal cross-entropy loss
│   ├── models/                  # ViT backbone, AdaptiveFeatureSelector, QuantumVQC, BaselineCNN
│   ├── preprocessing/           # Circular crop, CLAHE equalization, torchvision transforms
│   └── training/                # Training loop, QWK evaluation, and CLI scripts
├── tests/                       # Unit and API integration test suite
├── requirements.txt             # Python runtime dependencies
├── supabase_schema.sql          # PostgreSQL + RLS schema for scan history archiving
└── vercel.json                  # Production SPA rewrite configuration
```

---

## Setup and Running Locally

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Backend API

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate

pip install -r requirements.txt
python -m uvicorn api.app:app --host 0.0.0.0 --port 8000
```

Verify health check:
```bash
curl http://localhost:8000/api/health
```

### 2. Frontend Application

```bash
cd frontend
cp .env.example .env
npm install
npm run dev -- --host 0.0.0.0 --port 3000
```

Open `http://localhost:3000` in a browser. The Vite dev server proxies `/api` requests cleanly or accepts `VITE_API_URL` in `frontend/.env`.

### Environment Variables (`frontend/.env`)
- `VITE_API_URL`: FastAPI backend base URL (optional on localhost; falls back to client-side CV when unset or unreachable).
- `VITE_GEMINI_API_KEY` / `VITE_GEMINI_API_KEY_VISION`: Optional Gemini Vision XAI narrative key.
- `VITE_MAPTILER_API_KEY`: Map tile provider key for the specialist locator.
- `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`: Optional Supabase project credentials for patient scan history (`supabase_schema.sql`).

---

## Testing and Verification

Run all Python unit and API endpoint tests:
```bash
python -m unittest discover -s tests -p "test_*.py" -v
```

Verify architecture tensors and quantum backpropagation:
```bash
python scripts/smoke_test.py
```

Verify frontend production build:
```bash
cd frontend
npm run build
```

---

## API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/` | `GET` | Service metadata and endpoint directory |
| `/api/health` | `GET` | Health status and model load confirmation |
| `/api/predict` | `POST` | Multipart fundus image (`file`) returning ICDR grade, lesion counts, normalized coordinates, systemic risk correlation, and Base64 circled overlays |

---

## License

MIT License. See [LICENSE](LICENSE).
