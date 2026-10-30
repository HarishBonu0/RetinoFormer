"""
Unit tests for RetinaFormer model architecture and components.
"""

import unittest
import torch
from src.models.transformer import ViTFeatureExtractor
from src.models.feature_selector import AdaptiveFeatureSelector
from src.models.classifier import ClassificationHead
from src.models.retinaformer import RetinaFormer


class TestModels(unittest.TestCase):

    def test_feature_selector_shape(self):
        selector = AdaptiveFeatureSelector(in_features=768, out_features=8)
        x = torch.randn(3, 768)
        out = selector(x)
        self.assertEqual(out.shape, (3, 8))
        # Scaled by pi: should be bounded within [-pi, pi]
        self.assertTrue((out >= -3.15).all() and (out <= 3.15).all())

    def test_classifier_head_shape(self):
        head = ClassificationHead(in_features=8, num_classes=5)
        x = torch.randn(4, 8)
        logits = head(x)
        self.assertEqual(logits.shape, (4, 5))

    def test_retinaformer_end_to_end_forward(self):
        model = RetinaFormer(pretrained_vit=False, n_qubits=8, n_quantum_layers=2)
        dummy_img = torch.randn(2, 3, 224, 224)
        logits, aux = model(dummy_img, return_aux=True)

        self.assertEqual(logits.shape, (2, 5))
        self.assertEqual(aux["vit_features"].shape, (2, 768))
        self.assertEqual(aux["quantum_angles"].shape, (2, 8))
        self.assertEqual(aux["quantum_measurements"].shape, (2, 8))


if __name__ == "__main__":
    unittest.main()
