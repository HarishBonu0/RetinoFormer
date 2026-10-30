"""
RetinaFormer Preprocessing: CLAHE and Contrast Enhancement.
Implements Contrast Limited Adaptive Histogram Equalization (CLAHE)
specifically tailored for retinal fundus photography.
"""

import cv2
import numpy as np


def apply_clahe(image: np.ndarray, clip_limit: float = 2.0, tile_grid_size: tuple = (8, 8)) -> np.ndarray:
    """
    Apply CLAHE to a retinal fundus image.
    In ophthalmological image processing, applying CLAHE to the green channel
    or the Luminance (L) channel in LAB color space provides maximum contrast
    for microvascular lesions (microaneurysms, hemorrhages, exudates).

    Args:
        image: RGB or BGR image as numpy array (uint8).
        clip_limit: Threshold for contrast limiting.
        tile_grid_size: Size of grid for histogram equalization.

    Returns:
        Enhanced RGB image with preserved color balance and accentuated lesions.
    """
    if image is None or image.size == 0:
        raise ValueError("Invalid image: empty or None")

    if len(image.shape) == 2:
        clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)
        return clahe.apply(image)

    # Convert to LAB color space to equalize Luminance without altering chromaticity
    lab = cv2.cvtColor(image, cv2.COLOR_RGB2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab)

    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)
    l_equalized = clahe.apply(l_channel)

    lab_equalized = cv2.merge((l_equalized, a_channel, b_channel))
    enhanced_rgb = cv2.cvtColor(lab_equalized, cv2.COLOR_LAB2RGB)

    return enhanced_rgb


def circular_crop(image: np.ndarray, tolerance: int = 7) -> np.ndarray:
    """
    Circular crop to remove black background borders commonly present in fundus scans
    (Graham / Kaggle APTOS competition method).

    Args:
        image: RGB image as numpy array.
        tolerance: Pixel intensity threshold to consider as background.

    Returns:
        Tightly cropped image centered on the fundus disk.
    """
    gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    mask = gray > tolerance

    # If mask is too small or uniform, return original image
    if np.sum(mask) == 0:
        return image

    coords = np.argwhere(mask)
    y0, x0 = coords.min(axis=0)
    y1, x1 = coords.max(axis=0) + 1

    cropped = image[y0:y1, x0:x1]
    return cropped
