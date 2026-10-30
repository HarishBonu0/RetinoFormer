"""
Unit tests for RetinaFormer FastAPI endpoints.
"""

import io
import unittest
from PIL import Image
from fastapi.testclient import TestClient
from api.app import app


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
        # Create a small valid test PNG in memory
        img = Image.new("RGB", (64, 64), color=(180, 70, 20))
        img_bytes = io.BytesIO()
        img.save(img_bytes, format="PNG")
        img_bytes.seek(0)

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

    def test_predict_endpoint_invalid_file(self):
        # Text file instead of image
        response = self.client.post(
            "/api/predict",
            files={"file": ("test.txt", io.BytesIO(b"not an image"), "text/plain")}
        )
        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
