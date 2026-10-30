# RetinaFormer Research Model Artifacts

## 1. Checkpoint Provenance

| Artifact | Filepath | Size | Description | Status |
| :--- | :--- | :--- | :--- | :--- |
| **RetinaFormer Initialization Checkpoint** | `models/hybrid/retinaformer_init.pt` | ~343.6 MB | Complete hybrid model state dictionary containing ViT backbone, Adaptive Feature Selector, PennyLane Quantum VQC, and 5-class head. | **Verified via Synthetic Smoke Test** (Initialized architecture; not clinically trained on patients) |
| **Stratified Training Manifest** | `data/manifests/train.csv` | ~1.4 KB | Stratified dataset splits mapping fundus images across grades 0–4. | **Generated & Verified** |
| **Validation Manifest** | `data/manifests/val.csv` | ~0.3 KB | Stratified validation dataset split. | **Generated & Verified** |
| **Test Manifest** | `data/manifests/test.csv` | ~0.3 KB | Stratified test dataset split for reproducible metric evaluations. | **Generated & Verified** |

> [!IMPORTANT]
> **Clinical Honesty Notice:**  
> The checkpoint `retinaformer_init.pt` has been validated through analytical forward and backward gradient passes with synthetic inputs. It represents a mathematically functional, verified implementation of the proposed hybrid architecture, but has **not yet undergone complete multi-epoch supervised convergence on high-volume clinical fundus repositories (e.g. 35,000+ EyePACS images)**. It must be described in academic reviews as an initialized research prototype, not a certified clinical diagnostic model.

## 2. Model Architecture & Hyperparameters

- **Input Dimension:** `(B, 3, 224, 224)` normalized RGB retinal fundus scan.
- **Vision Transformer Backbone:** `vit_base_patch16_224` (85,798,656 parameters) extracting 768-dimensional latent representations.
- **Adaptive Feature Selector:** `Linear(768, 128) -> LayerNorm -> GELU -> Dropout -> Linear(128, 8) -> Tanh * pi` (99,720 parameters), projecting to continuous rotation angles in $[-\pi, \pi]$.
- **Quantum Circuit Layer (VQC):**
  - **Framework:** PennyLane 0.45.1 on `default.qubit` simulator.
  - **Qubits:** 8.
  - **Encoding:** `qml.AngleEmbedding(rotation='Y')`.
  - **Ansatz:** 4 layers of `qml.StronglyEntanglingLayers` (96 trainable quantum rotation parameters).
  - **Measurement:** Expectation values of Pauli-Z across all 8 qubits, producing outputs in $[-1, 1]^8$.
- **Classification Head:** `Linear(8, 32) -> GELU -> Dropout -> Linear(32, 5)` (453 parameters).
- **Total Model Parameters:** **85,898,925**.

## 3. How to Run Model Tests

```bash
# Execute synthetic smoke test
python scripts/smoke_test.py

# Run comprehensive test suite (14 unit tests)
python -m unittest discover tests
```
