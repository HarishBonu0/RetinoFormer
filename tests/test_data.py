"""
Unit tests for RetinaFormer dataset loading and fundus image validation.
"""

import unittest
import cv2
import numpy as np
import pandas as pd

from src.data.dataset import RetinaDataset, DR_CLASSES
from src.data.validation import validate_fundus_image


class TestDataPipeline(unittest.TestCase):

    def test_validate_fundus_accepts_valid_retinal_array(self):
        img = np.zeros((256, 256, 3), dtype=np.uint8)
        cv2.circle(img, (128, 128), 112, (185, 85, 32), -1)
        cv2.circle(img, (80, 128), 20, (235, 190, 105), -1)
        is_valid, _ = validate_fundus_image(img)
        self.assertTrue(is_valid)

    def test_validate_fundus_rejects_low_resolution(self):
        small_img = np.full((64, 64, 3), 120, dtype=np.uint8)
        is_valid, reason = validate_fundus_image(small_img)
        self.assertFalse(is_valid)
        self.assertIn("too low", reason.lower())

    def test_validate_fundus_rejects_non_retinal_blue_image(self):
        sky = np.zeros((224, 224, 3), dtype=np.uint8)
        sky[:112] = [40, 140, 230]
        sky[112:] = [70, 170, 240]
        is_valid, reason = validate_fundus_image(sky)
        self.assertFalse(is_valid)
        self.assertIn("non-fundus", reason.lower())

    def test_retina_dataset_manifest_iteration(self):
        df = pd.DataFrame({
            "image_id": ["synth_0", "synth_2"],
            "diagnosis": [0, 2],
        })
        ds = RetinaDataset(df, image_size=(224, 224), enable_clahe=True, is_training=False)
        self.assertEqual(len(ds), 2)
        sample = ds[1]
        self.assertIn("image", sample)
        self.assertEqual(sample["image"].shape, (3, 224, 224))
        self.assertEqual(int(sample["label"]), 2)
        self.assertIn(int(sample["label"]), DR_CLASSES)


if __name__ == "__main__":
    unittest.main()
