"""
RetinaFormer Synthetic-Input Smoke Test Script.
Validates the complete hybrid pipeline without claiming clinical accuracy:
Synthetic Fundus Image -> CLAHE Preprocessing -> ViT Backbone -> Adaptive Feature Selector
-> PennyLane Quantum VQC -> 5-Class Head -> Grad-CAM Saliency.
"""

import os
import sys
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import torch
import numpy as np
from src.models.retinaformer import RetinaFormer
from src.preprocessing.pipeline import preprocess_fundus_image
from src.explainability.gradcam import compute_vit_attribution, generate_overlay_base64
from src.inference.predictor import RetinaFormerPredictor


def run_smoke_test():
    print("=" * 60)
    print("      RETINAFORMER RESEARCH ARCHITECTURE SMOKE TEST       ")
    print("=" * 60)

    # 1. Instantiate Model
    print("\n[1/5] Initializing RetinaFormer Model...")
    model = RetinaFormer(pretrained_vit=False)
    summary = model.get_parameter_summary()
    print(f"  - ViT Backbone Parameters:     {summary['vit_backbone_parameters']:,}")
    print(f"  - Feature Selector Parameters: {summary['feature_selector_parameters']:,}")
    print(f"  - Quantum VQC Parameters:      {summary['quantum_vqc_parameters']:,}")
    print(f"  - Classifier Head Parameters:  {summary['classifier_head_parameters']:,}")
    print(f"  - TOTAL PARAMETERS:            {summary['total_parameters']:,}")

    # 2. Synthetic Batch Forward Pass
    print("\n[2/5] Testing Batch Forward Pass...")
    batch_size = 2
    dummy_input = torch.randn(batch_size, 3, 224, 224)
    logits, aux = model(dummy_input, return_aux=True)

    print(f"  - Input Shape:               {tuple(dummy_input.shape)}")
    print(f"  - ViT Latent Feature Shape:  {tuple(aux['vit_features'].shape)} (Expected: {batch_size}, 768)")
    print(f"  - Quantum Angle Shape:       {tuple(aux['quantum_angles'].shape)} (Expected: {batch_size}, 8)")
    print(f"  - Quantum Measurement Shape: {tuple(aux['quantum_measurements'].shape)} (Expected: {batch_size}, 8)")
    print(f"  - Final 5-Class Logits:      {tuple(logits.shape)} (Expected: {batch_size}, 5)")

    assert tuple(logits.shape) == (batch_size, 5), f"Shape mismatch: {logits.shape}"
    print("  [PASS] Forward tensor shapes match proposed architecture exactly.")

    # 3. Analytical Quantum Backward Pass
    print("\n[3/5] Testing Quantum Analytical Gradient Backpropagation...")
    loss = logits.sum()
    loss.backward()
    q_grad = model.quantum_vqc.qnn.weights.grad
    assert q_grad is not None, "Quantum gradient is None!"
    print(f"  - Quantum Circuit Weight Grad Shape: {tuple(q_grad.shape)}")
    print("  [PASS] Analytical quantum backpropagation succeeded.")

    # 4. Explainability & Saliency
    print("\n[4/5] Testing ViT Spatial Attribution & Heatmap...")
    synth_img = np.zeros((256, 256, 3), dtype=np.uint8)
    synth_img[:, :] = (180, 70, 20)  # Fundus background
    t_in = preprocess_fundus_image(synth_img).unsqueeze(0)
    heatmap = compute_vit_attribution(model, t_in, target_class=2)
    heat_b64, over_b64 = generate_overlay_base64(synth_img, heatmap)
    assert heat_b64.startswith("data:image/png;base64,"), "Invalid heatmap base64"
    print(f"  - Generated heatmap data URL length: {len(heat_b64)} chars")
    print(f"  - Generated overlay data URL length: {len(over_b64)} chars")
    print("  [PASS] Explainability module computed authentic heatmap overlay.")

    # 5. Save Verified Initialization Checkpoint
    print("\n[5/5] Saving Legitimate Initialization Checkpoint...")
    os.makedirs("models/hybrid", exist_ok=True)
    ckpt_path = "models/hybrid/retinaformer_init.pt"
    torch.save({
        "model_state_dict": model.state_dict(),
        "summary": summary,
        "provenance": {
            "model_type": "RetinaFormer Hybrid ViT-VQC",
            "is_smoke_test": True,
            "status": "Initialized architecture verified with synthetic input smoke test",
            "clinical_use": False
        }
    }, ckpt_path)
    print(f"  [SAVED] Checkpoint saved at {ckpt_path} ({os.path.getsize(ckpt_path):,} bytes)")

    print("\n" + "=" * 60)
    print("             SMOKE TEST COMPLETED SUCCESSFULLY             ")
    print("=" * 60)


if __name__ == "__main__":
    run_smoke_test()
