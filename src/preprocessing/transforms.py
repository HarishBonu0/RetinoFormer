"""
RetinaFormer Preprocessing: Deterministic Transforms & Normalization.
Ensures identical, reproducible image preparation between training and inference.
"""

import cv2
import numpy as np
import torch
from torchvision import transforms


# Standard ImageNet normalization parameters used by Vision Transformers
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


def get_inference_transforms(image_size: tuple = (224, 224)):
    """
    Returns standard PyTorch transforms for inference:
    Resize -> ToTensor -> Normalize.
    """
    return transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize(image_size, interpolation=transforms.InterpolationMode.BICUBIC),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])


def get_training_transforms(image_size: tuple = (224, 224)):
    """
    Returns training transforms with clinical data augmentations:
    RandomHorizontalFlip, RandomVerticalFlip, ColorJitter, Rotation.
    """
    return transforms.Compose([
        transforms.ToPILImage(),
        transforms.Resize(image_size, interpolation=transforms.InterpolationMode.BICUBIC),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomVerticalFlip(p=0.5),
        transforms.RandomRotation(degrees=15),
        transforms.ColorJitter(brightness=0.1, contrast=0.1, saturation=0.1),
        transforms.ToTensor(),
        transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
    ])


def preprocess_fundus_image(
    image: np.ndarray,
    image_size: tuple = (224, 224),
    enable_clahe: bool = True,
    is_training: bool = False
) -> torch.Tensor:
    """
    End-to-end preprocessing pipeline for a single fundus image.
    Validates dimensions, crops circular disk, applies CLAHE, and normalizes into a tensor.

    Args:
        image: RGB image numpy array (H, W, 3).
        image_size: Target (height, width).
        enable_clahe: Whether to apply CLAHE enhancement.
        is_training: Whether to use training augmentations.

    Returns:
        PyTorch FloatTensor of shape (3, H, W).
    """
    if image is None:
        raise ValueError("Input image cannot be None")

    if not isinstance(image, np.ndarray):
        raise TypeError(f"Expected numpy.ndarray, got {type(image)}")

    if len(image.shape) != 3 or image.shape[2] != 3:
        raise ValueError(f"Expected 3-channel RGB image (H, W, 3), got shape {image.shape}")

    # 1. Contrast enhancement via CLAHE
    if enable_clahe:
        from src.preprocessing.clahe import apply_clahe
        image = apply_clahe(image)

    # 2. PyTorch tensor transformation
    transform = get_training_transforms(image_size) if is_training else get_inference_transforms(image_size)
    tensor = transform(image)

    return tensor
