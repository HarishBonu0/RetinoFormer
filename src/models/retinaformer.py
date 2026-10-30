"""
RetinaFormer Integrated Hybrid Architecture.
Connects:
Vision Transformer (ViT) -> Adaptive Feature Selector -> Quantum VQC Layer -> 5-Class Classifier.
"""

from typing import Dict, Tuple, Union
import torch
import torch.nn as nn
import torch.nn.functional as F

from src.models.transformer import ViTFeatureExtractor
from src.models.feature_selector import AdaptiveFeatureSelector
from src.models.quantum_layer import QuantumVQC
from src.models.classifier import ClassificationHead


class RetinaFormer(nn.Module):
    """
    Proposed RetinaFormer Hybrid Quantum-Classical Vision Transformer model for Diabetic Retinopathy screening.
    """

    def __init__(
        self,
        backbone_name: str = "vit_base_patch16_224",
        pretrained_vit: bool = False,
        vit_dim: int = 768,
        n_qubits: int = 8,
        n_quantum_layers: int = 4,
        num_classes: int = 5
    ):
        super().__init__()
        self.vit_dim = vit_dim
        self.n_qubits = n_qubits
        self.num_classes = num_classes

        # 1. Vision Transformer Backbone
        self.vit = ViTFeatureExtractor(
            backbone_name=backbone_name,
            pretrained=pretrained_vit,
            feature_dim=vit_dim
        )

        # 2. Adaptive Feature Selector (768 -> n_qubits)
        self.feature_selector = AdaptiveFeatureSelector(
            in_features=vit_dim,
            out_features=n_qubits
        )

        # 3. Variational Quantum Circuit (8 qubits, 4 layers)
        self.quantum_vqc = QuantumVQC(
            n_qubits=n_qubits,
            n_layers=n_quantum_layers
        )

        # 4. Classical 5-Class Classification Head
        self.classifier = ClassificationHead(
            in_features=n_qubits,
            num_classes=num_classes
        )

    def forward(
        self,
        x: torch.Tensor,
        return_aux: bool = False
    ) -> Union[torch.Tensor, Tuple[torch.Tensor, Dict[str, torch.Tensor]]]:
        """
        End-to-end forward pass:
        Fundus Image (B, 3, 224, 224) -> ViT (B, 768) -> Feature Selection (B, 8)
        -> Quantum VQC (B, 8) -> Classification Head (B, 5).
        """
        # Step 1: ViT Backbone feature extraction
        vit_features = self.vit(x)

        # Step 2: Adaptive dimensionality reduction to qubit rotation angles [-pi, pi]
        quantum_angles = self.feature_selector(vit_features)

        # Step 3: Variational Quantum Circuit execution
        quantum_measurements = self.quantum_vqc(quantum_angles)

        # Step 4: Classical classification head
        logits = self.classifier(quantum_measurements)

        if return_aux:
            aux = {
                "vit_features": vit_features,
                "quantum_angles": quantum_angles,
                "quantum_measurements": quantum_measurements,
            }
            return logits, aux

        return logits

    def predict_proba(self, x: torch.Tensor) -> torch.Tensor:
        """Computes normalized class probabilities using Softmax."""
        logits = self.forward(x, return_aux=False)
        return F.softmax(logits, dim=-1)

    def get_parameter_summary(self) -> dict:
        """Calculates exact parameter counts across classical and quantum modules."""
        vit_params = sum(p.numel() for p in self.vit.parameters())
        selector_params = sum(p.numel() for p in self.feature_selector.parameters())
        quantum_params = sum(p.numel() for p in self.quantum_vqc.parameters())
        classifier_params = sum(p.numel() for p in self.classifier.parameters())
        total = vit_params + selector_params + quantum_params + classifier_params

        return {
            "vit_backbone_parameters": vit_params,
            "feature_selector_parameters": selector_params,
            "quantum_vqc_parameters": quantum_params,
            "classifier_head_parameters": classifier_params,
            "total_parameters": total,
            "n_qubits": self.n_qubits,
            "num_classes": self.num_classes
        }
