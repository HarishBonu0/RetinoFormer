"""
Unit tests for RetinaFormer lesion localization and circled Grad-CAM explainability.
"""

import unittest
import cv2
import numpy as np

from src.explainability.lesion_detector import detect_retinal_biomarkers
from src.explainability.gradcam import generate_lesion_anchored_heatmap, generate_overlay_base64


class TestExplainability(unittest.TestCase):

    def _make_clean_fundus(self) -> np.ndarray:
        img = np.zeros((400, 400, 3), dtype=np.uint8)
        cv2.circle(img, (200, 200), 185, (185, 85, 35), -1)
        cv2.circle(img, (115, 200), 28, (240, 195, 110), -1)
        cv2.line(img, (115, 200), (270, 100), (110, 25, 15), 4)
        cv2.line(img, (115, 200), (270, 300), (110, 25, 15), 4)
        return img

    def test_healthy_fundus_zero_false_positives(self):
        healthy = self._make_clean_fundus()
        res = detect_retinal_biomarkers(healthy)
        self.assertEqual(res["clinical_grade"], 0)
        self.assertEqual(res["microaneurysms_count"], 0)
        self.assertEqual(res["hemorrhages_count"], 0)
        self.assertEqual(res["exudates_count"], 0)

    def test_lesion_localization_and_circled_gradcam(self):
        dr = self._make_clean_fundus()
        cv2.circle(dr, (250, 160), 4, (75, 12, 8), -1)     # Microaneurysm
        cv2.circle(dr, (240, 240), 10, (65, 10, 8), -1)    # Hemorrhage
        cv2.circle(dr, (210, 190), 5, (245, 235, 145), -1) # Hard exudate

        res = detect_retinal_biomarkers(dr)
        self.assertGreaterEqual(res["microaneurysms_count"], 1)
        self.assertGreaterEqual(res["hemorrhages_count"], 1)
        self.assertGreaterEqual(res["exudates_count"], 1)

        # Verify coordinates align with planted lesions
        ma_hit = any(abs(m["x"] - 250) <= 3 and abs(m["y"] - 160) <= 3 for m in res["microaneurysms"])
        hem_hit = any(abs(h["x"] - 240) <= 5 and abs(h["y"] - 240) <= 5 for h in res["hemorrhages"])
        ex_hit = any(abs(e["x"] - 210) <= 4 and abs(e["y"] - 190) <= 4 for e in res["exudates"])
        self.assertTrue(ma_hit)
        self.assertTrue(hem_hit)
        self.assertTrue(ex_hit)

        heatmap = generate_lesion_anchored_heatmap(
            dr,
            microaneurysms=res["microaneurysms"],
            hemorrhages=res["hemorrhages"],
            exudates=res["exudates"],
            vit_heatmap=None,
        )
        self.assertEqual(heatmap.shape, (400, 400))
        self.assertGreater(float(heatmap.max()), 0.5)

        heat_b64, over_b64 = generate_overlay_base64(dr, heatmap, lesions=res)
        self.assertTrue(heat_b64.startswith("data:image/png;base64,"))
        self.assertTrue(over_b64.startswith("data:image/png;base64,"))


if __name__ == "__main__":
    unittest.main()
