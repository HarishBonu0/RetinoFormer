"""
RetinaFormer Baseline CNN Model.
ResNet-50 classical deep learning architecture for comparative benchmarking against RetinaFormer.
"""

import torch
import torch.nn as nn
from torchvision.models import resnet50, ResNet50_Weights


class BaselineCNN(nn.Module):
    """
    Standard ResNet-50 baseline model for 5-class Diabetic Retinopathy classification.
    """

    def __init__(self, num_classes: int = 5, pretrained: bool = False):
        super().__init__()
        weights = ResNet50_Weights.DEFAULT if pretrained else None
        self.backbone = resnet50(weights=weights)

        # Replace classification fc head with 5-class DR classifier
        in_features = self.backbone.fc.in_features
        self.backbone.fc = nn.Linear(in_features, num_classes)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.backbone(x)
