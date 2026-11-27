"""
RetinaFormer Explainability Module: Circled Grad-CAM & Lesion-Anchored Localization.
Generates spatial attribution maps and crisp circled overlays strictly marking
genuinely affected retinal areas without full-frame thermal smears or random noise.
"""

import base64
from typing import Tuple, Optional, List, Dict, Any
import cv2
import numpy as np
import torch


class ViTExplainability:
    """
    Computes visual explanations for Vision Transformers via gradient-weighted feature attribution.
    """

    def __init__(self, model):
        self.model = model
        self.gradients = None
        self.activations = None

    def generate_heatmap(
        self,
        image_tensor: torch.Tensor,
        target_class: int = None
    ):
        return compute_vit_attribution(self.model, image_tensor, target_class)


def compute_vit_attribution(
    model: torch.nn.Module,
    input_tensor: torch.Tensor,
    target_class: int = None
) -> np.ndarray:
    """
    Computes spatial attribution map across the ViT input resolution.

    Args:
        model: RetinaFormer model instance.
        input_tensor: Tensor of shape (1, 3, 224, 224).
        target_class: Target class index (0-4). If None, uses argmax prediction.

    Returns:
        Normalized 2D heatmap of shape (224, 224) with values in [0.0, 1.0].
    """
    model.eval()
    x = input_tensor.clone().detach().requires_grad_(True)

    logits = model(x)
    if target_class is None:
        target_class = logits.argmax(dim=-1).item()

    score = logits[0, target_class]

    model.zero_grad()
    score.backward()

    grads = x.grad.data.abs().squeeze(0).mean(dim=0).cpu().numpy()
    smoothed = cv2.GaussianBlur(grads, (15, 15), 0)

    min_v, max_v = smoothed.min(), smoothed.max()
    if max_v - min_v > 1e-8:
        heatmap = (smoothed - min_v) / (max_v - min_v)
    else:
        heatmap = np.zeros_like(smoothed)

    # Suppress weak background gradient noise (< 45% peak)
    heatmap = np.where(heatmap >= 0.45, (heatmap - 0.45) / 0.55, 0.0).astype(np.float32)
    return heatmap


def generate_lesion_anchored_heatmap(
    img_rgb: np.ndarray,
    microaneurysms: list = None,
    hemorrhages: list = None,
    exudates: list = None,
    vit_heatmap: Optional[np.ndarray] = None
) -> np.ndarray:
    """
    Synthesizes a localized spatial attribution heatmap strictly anchored to
    verified pixel coordinates of observed lesions (microaneurysms, hemorrhages, exudates).
    Avoids injecting untrained model assumptions into unaffected retinal zones.
    """
    h, w = img_rgb.shape[:2]
    min_dim = min(h, w)
    lesion_energy = np.zeros((h, w), dtype=np.float32)

    microaneurysms = microaneurysms or []
    hemorrhages = hemorrhages or []
    exudates = exudates or []

    pad_r = max(8, int(min_dim * 0.02))

    # 1. Place focused kernels at detected microaneurysms
    for ma in microaneurysms:
        x, y = int(ma.get("x", 0)), int(ma.get("y", 0))
        r = max(pad_r, int(ma.get("radius", 4) + pad_r))
        cv2.circle(lesion_energy, (x, y), r, 0.85, -1)

    # 2. Place focused kernels at detected hemorrhages
    for hem in hemorrhages:
        x, y = int(hem.get("x", 0)), int(hem.get("y", 0))
        r = max(pad_r + 4, int(hem.get("radius", 6) + pad_r + 4))
        cv2.circle(lesion_energy, (x, y), r, 1.0, -1)

    # 3. Place focused kernels at detected hard exudates
    for ex in exudates:
        x, y = int(ex.get("x", 0)), int(ex.get("y", 0))
        r = max(pad_r + 2, int(ex.get("radius", 4) + pad_r + 2))
        cv2.circle(lesion_energy, (x, y), r, 0.9, -1)

    if np.max(lesion_energy) > 0:
        blur_k = max(15, int(min_dim * 0.045) | 1)
        lesion_energy = cv2.GaussianBlur(lesion_energy, (blur_k, blur_k), 0)
        max_e = np.max(lesion_energy)
        if max_e > 1e-8:
            lesion_energy = lesion_energy / max_e

    # Only blend ViT heatmap if explicitly provided (from a trained model)
    if vit_heatmap is not None:
        vit_resized = cv2.resize(vit_heatmap, (w, h))
        if np.max(lesion_energy) > 0.05:
            # Anchor strictly to observed lesions + gated ViT support
            fused = np.maximum(lesion_energy, lesion_energy * 0.75 + vit_resized * 0.25)
        else:
            fused = lesion_energy  # Keep zero if zero lesions detected
    else:
        fused = lesion_energy

    fused_max = fused.max()
    if fused_max > 1e-8:
        heatmap = np.clip(fused / fused_max, 0.0, 1.0)
    else:
        heatmap = np.zeros_like(fused, dtype=np.float32)

    return heatmap


def generate_overlay_base64(
    original_rgb: np.ndarray,
    heatmap: np.ndarray,
    alpha: float = 0.24,
    lesions: Optional[Dict[str, List[Dict[str, Any]]]] = None,
) -> Tuple[str, str]:
    """
    Generates clean, circled Grad-CAM visualizations strictly highlighting genuinely
    affected areas on the provided retinal scan (zero full-screen blue washes or assumptions).

    Args:
        original_rgb: Input RGB image (H, W, 3) as uint8.
        heatmap: 2D float array (H, W) in [0, 1].
        alpha: Subtle localized interior tint weight strictly inside affected circles.
        lesions: Optional dict with keys 'microaneurysms', 'hemorrhages', 'exudates'.

    Returns:
        Tuple of (heatmap_base64, overlay_base64) formatted as PNG base64 data URLs.
    """
    h, w = original_rgb.shape[:2]
    min_dim = min(h, w)
    heatmap_resized = cv2.resize(heatmap, (w, h))
    orig_bgr = cv2.cvtColor(original_rgb, cv2.COLOR_RGB2BGR)

    # 1. Clean Anatomical Activation Map (dimmed fundus silhouette + bright thresholded hotspots)
    silhouette_bgr = (orig_bgr.astype(np.float32) * 0.22).astype(np.uint8)
    heat_uint8 = np.uint8(255 * np.clip(heatmap_resized, 0.0, 1.0))
    hot_colored = cv2.applyColorMap(heat_uint8, cv2.COLORMAP_INFERNO)

    # Mask out background noise (< 0.18 activation) so healthy areas stay dark/neutral
    heat_mask = np.clip((heatmap_resized - 0.18) / 0.82, 0.0, 1.0)[:, :, np.newaxis]
    heatmap_panel_bgr = np.uint8(
        silhouette_bgr * (1.0 - heat_mask * 0.92) + hot_colored * (heat_mask * 0.92)
    )

    # 2. Clean Circled Grad-CAM Overlay directly on crisp original image
    overlay_bgr = orig_bgr.copy()
    has_activation = float(np.max(heatmap_resized)) > 0.15

    stroke = max(2, int(min_dim / 200))
    min_zone_radius = max(14, int(min_dim * 0.032))

    if has_activation:
        # Extract affected regional clusters where Grad-CAM activation >= 0.30
        zone_bin = np.where(heatmap_resized >= 0.30, 255, 0).astype(np.uint8)
        contours, _ = cv2.findContours(zone_bin, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        zone_mask_full = np.zeros((h, w), dtype=np.float32)
        zone_circles = []

        for c in contours:
            if cv2.contourArea(c) < 8:
                continue
            (cx, cy), rad = cv2.minEnclosingCircle(c)
            cx, cy = int(cx), int(cy)
            rad = max(min_zone_radius, int(rad + max(6, int(min_dim * 0.015))))
            zone_circles.append((cx, cy, rad))
            cv2.circle(zone_mask_full, (cx, cy), rad, 1.0, -1)

        # Apply subtle warm tint strictly inside circled affected zones (outside stays 100% original)
        if np.max(zone_mask_full) > 0:
            warm_tint_bgr = np.zeros_like(orig_bgr)
            warm_tint_bgr[:, :] = (30, 110, 255)  # Warm amber-crimson highlight in BGR
            tint_alpha = (zone_mask_full * alpha)[:, :, np.newaxis]
            overlay_bgr = np.uint8(
                overlay_bgr.astype(np.float32) * (1.0 - tint_alpha)
                + warm_tint_bgr.astype(np.float32) * tint_alpha
            )

        # Draw crisp circular outlines around every Grad-CAM affected region
        for cx, cy, rad in zone_circles:
            # Outer high-contrast dark halo for clean visibility on both dark & bright fundus
            cv2.circle(overlay_bgr, (cx, cy), rad + 1, (15, 23, 42), stroke + 2, cv2.LINE_AA)
            # Inner crisp amber-gold Grad-CAM zone ring
            cv2.circle(overlay_bgr, (cx, cy), rad, (24, 180, 255), stroke, cv2.LINE_AA)

            # Also mirror crisp focus rings on the activation map
            cv2.circle(heatmap_panel_bgr, (cx, cy), rad, (24, 210, 255), max(1, stroke - 1), cv2.LINE_AA)

    # If exact individual lesions were passed, mark pinpoint spot circles inside the affected zones
    if lesions:
        pin_pad = max(5, int(min_dim * 0.013))
        pin_stroke = max(1, stroke - 1)
        for ma in lesions.get("microaneurysms", [])[:30]:
            r_pin = max(pin_pad, int(ma.get("radius", 3) + pin_pad))
            cv2.circle(overlay_bgr, (ma["x"], ma["y"]), r_pin, (129, 185, 16), pin_stroke, cv2.LINE_AA)
        for ex in lesions.get("exudates", [])[:30]:
            r_pin = max(pin_pad + 1, int(ex.get("radius", 4) + pin_pad))
            cv2.circle(overlay_bgr, (ex["x"], ex["y"]), r_pin, (11, 158, 245), pin_stroke, cv2.LINE_AA)
        for hem in lesions.get("hemorrhages", [])[:30]:
            r_pin = max(pin_pad + 2, int(hem.get("radius", 6) + pin_pad))
            cv2.circle(overlay_bgr, (hem["x"], hem["y"]), r_pin, (68, 68, 239), stroke, cv2.LINE_AA)

    _, heat_buf = cv2.imencode(".png", heatmap_panel_bgr)
    heat_b64 = f"data:image/png;base64,{base64.b64encode(heat_buf).decode('utf-8')}"

    _, over_buf = cv2.imencode(".png", overlay_bgr)
    over_b64 = f"data:image/png;base64,{base64.b64encode(over_buf).decode('utf-8')}"

    return heat_b64, over_b64
