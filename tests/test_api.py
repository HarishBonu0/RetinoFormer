"""
Unit tests for RetinaFormer FastAPI endpoints.
"""

import io
import unittest
import cv2
import numpy as np
from PIL import Image
from fastapi.testclient import TestClient
from api.app import app


def _create_synthetic_fundus_png(size: int = 256) -> io.BytesIO:
    """Builds a synthetic fundus image passing resolution, variance, and spectral checks."""
    rng = np.random.default_rng(42)
    img = rng.integers(0, 6, (size, size, 3), dtype=np.uint8)
    center = size // 2
    cv2.circle(img, (center, center), int(size * 0.44), (185, 85, 32), -1)
    cv2.circle(img, (int(size * 0.30), center), int(size * 0.07), (235, 190, 105), -1)
    cv2.line(img, (int(size * 0.30), center), (int(size * 0.72), int(size * 0.28)), (110, 25, 15), 3)
    buf = io.BytesIO()
    Image.fromarray(img).save(buf, format="PNG")
    buf.seek(0)
    return buf


class TestAPI(unittest.TestCase):

    def setUp(self):
        self.client = TestClient(app)

    def test_health_endpoint(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "healthy")
        self.assertTrue(data["model_loaded"])

    def test_predict_endpoint_valid_image(self):
        img_bytes = _create_synthetic_fundus_png()
        response = self.client.post(
            "/api/predict",
            files={"file": ("test_retina.png", img_bytes, "image/png")}
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("predicted_class", data)
        self.assertIn("confidence", data)
        self.assertIn("prediction_source", data)
        self.assertIn("heatmap_base64", data)
        self.assertIn("overlay_base64", data)
        self.assertIn("lesion_overlay_base64", data)
        self.assertTrue(data["overlay_base64"].startswith("data:image/png;base64,"))

    def test_predict_endpoint_non_fundus_rejected(self):
        # Blue sky / non-retinal image must be rejected by fundus validator
        blue_img = np.zeros((224, 224, 3), dtype=np.uint8)
        blue_img[:112, :] = [50, 130, 230]
        blue_img[112:, :] = [70, 160, 240]
        buf = io.BytesIO()
        Image.fromarray(blue_img).save(buf, format="PNG")
        buf.seek(0)

        response = self.client.post(
            "/api/predict",
            files={"file": ("sky.png", buf, "image/png")}
        )
        self.assertEqual(response.status_code, 400)

    def test_predict_endpoint_invalid_file(self):
        response = self.client.post(
            "/api/predict",
            files={"file": ("test.txt", io.BytesIO(b"not an image"), "text/plain")}
        )
        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
