"""
Retinal Fundus Image Validation Module for RetinaFormer.
Distinguishes valid ophthalmic fundus photographs from arbitrary non-retinal images
(human faces, portraits, pets, outdoor scenes, documents, noise).
"""

from typing import Tuple, Union
import numpy as np
import cv2


def validate_fundus_image(
    image_input: Union[bytes, np.ndarray, str]
) -> Tuple[bool, str]:
    """
    Validates whether an input image possesses the physical, dimensional, and
    spectral characteristics of a human retinal fundus photograph.

    Returns:
        (is_valid: bool, reason_message: str)
    """
    # 1. Decode to numpy RGB image
    img_rgb = None
    if isinstance(image_input, bytes):
        if len(image_input) == 0:
            return False, "Uploaded file is empty (0 bytes)."
        if len(image_input) < 2048:
            return False, "Uploaded file is too small or corrupted (under 2KB)."
        nparr = np.frombuffer(image_input, np.uint8)
        img_bgr = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img_bgr is None:
            return False, "Could not decode image bytes into a valid pixel format."
        img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    elif isinstance(image_input, np.ndarray):
        img_rgb = image_input
    elif isinstance(image_input, str):
        img_bgr = cv2.imread(image_input)
        if img_bgr is None:
            return False, f"Could not read image from path: {image_input}"
        img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
    else:
        return False, "Unsupported image input type."

    # 2. Dimensions check
    h, w = img_rgb.shape[:2]
    if h < 120 or w < 120:
        return False, f"Image resolution too low ({w}x{h}). Retinal microvascular grading requires at least 120x120 pixels."

    # 3. Aspect ratio check
    aspect = max(h, w) / max(min(h, w), 1)
    if aspect > 2.2:
        return False, f"Extreme aspect ratio ({aspect:.1f}:1). Retinal fundus photographs are circular or square-frame."

    # 4. Color Spectrum & Retinal Biometrics Analysis
    r = img_rgb[:, :, 0].astype(float)
    g = img_rgb[:, :, 1].astype(float)
    b = img_rgb[:, :, 2].astype(float)

    mean_r, mean_g, mean_b = np.mean(r), np.mean(g), np.mean(b)
    std_r, std_g, std_b = np.std(r), np.std(g), np.std(b)

    # Blank / Uniform color rejection
    if std_r < 6 and std_g < 6 and std_b < 6:
        return False, "Image appears uniformly solid or blank."

    if mean_r < 12 and mean_g < 12 and mean_b < 12:
        return False, "Image is pitch black with zero exposure."

    if mean_r > 245 and mean_g > 245 and mean_b > 245:
        return False, "Image is overexposed or a blank white document."

    # Retinal Fundus Spectral Distribution:
    # Retinal fundus tissue has intense choroidal vascularization (Red dominant).
    # The Retinal Pigment Epithelium (RPE) and melanin heavily absorb Blue light.
    # Non-retinal images (faces, sky, clothing, animals, interiors) have high Blue content.
    blue_to_red = mean_b / max(mean_r, 1e-4)

    if mean_b > 115 or blue_to_red > 0.70:
        return False, (
            f"Non-fundus spectral profile detected (Blue/Red ratio: {blue_to_red:.2f}, Mean Blue: {mean_b:.1f}). "
            "Please upload an ophthalmic fundus image showing the retina, optic disc, and blood vessels."
        )

    # Red channel must be the dominant spectrum
    if mean_r < mean_g and mean_r < mean_b:
        return False, "Red spectrum is not dominant. Characteristic of non-retinal subject."

    return True, "Valid retinal fundus photograph"
