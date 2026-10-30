"""
Unit tests for RetinaFormer inference pipeline.
"""

import unittest
import numpy as np
from src.inference.predictor import RetinaFormerPredictor


class TestInference(unittest.TestCase):

    def setUp(self):
        self.predictor = RetinaFormerPredictor("models/hybrid/retinaformer_init.pt")
        # Synthetic fundus image
        self.synth_img = np.zeros((200, 200, 3), dtype=np.uint8)
        self.synth_img[:, :] = [180, 70, 20]

    def test_predictor_output_contract(self):
        result = self.predictor.predict(self.synth_img, generate_explanation=True)

        self.assertIn("predicted_class", result)
        self.assertIn("confidence", result)
        self.assertIn("grade_label", result)
        self.assertIn("prediction_source", result)
        self.assertIn("message", result)
        self.assertIn("next_step", result)

        self.assertGreaterEqual(result["predicted_class"], 0)
        self.assertLessEqual(result["predicted_class"], 4)
        self.assertGreaterEqual(result["confidence"], 0.0)
        self.assertLessEqual(result["confidence"], 1.0)

        # Explainability output contract
        self.assertIsNotNone(result["heatmap_base64"])
        self.assertTrue(result["heatmap_base64"].startswith("data:image/png;base64,"))
        self.assertIsNotNone(result["overlay_base64"])
        self.assertTrue(result["overlay_base64"].startswith("data:image/png;base64,"))


if __name__ == "__main__":
    unittest.main()
