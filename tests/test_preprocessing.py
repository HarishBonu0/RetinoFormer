"""
Unit tests for RetinaFormer preprocessing module.
"""

import unittest
import numpy as np
import torch

from src.preprocessing.clahe import apply_clahe, circular_crop
from src.preprocessing.transforms import preprocess_fundus_image, get_inference_transforms


class TestPreprocessing(unittest.TestCase):

    def setUp(self):
        # Create a synthetic 3-channel image
        self.img = np.zeros((100, 100, 3), dtype=np.uint8)
        self.img[20:80, 20:80] = [180, 70, 20]

    def test_apply_clahe_shape_and_dtype(self):
        enhanced = apply_clahe(self.img)
        self.assertEqual(enhanced.shape, self.img.shape)
        self.assertEqual(enhanced.dtype, np.uint8)

    def test_apply_clahe_invalid_input(self):
        with self.assertRaises(ValueError):
            apply_clahe(None)

    def test_circular_crop(self):
        cropped = circular_crop(self.img, tolerance=10)
        self.assertLessEqual(cropped.shape[0], self.img.shape[0])
        self.assertLessEqual(cropped.shape[1], self.img.shape[1])

    def test_preprocess_fundus_image_tensor_output(self):
        tensor = preprocess_fundus_image(self.img, image_size=(224, 224), enable_clahe=True)
        self.assertIsInstance(tensor, torch.Tensor)
        self.assertEqual(tensor.shape, (3, 224, 224))
        self.assertEqual(tensor.dtype, torch.float32)


if __name__ == "__main__":
    unittest.main()
