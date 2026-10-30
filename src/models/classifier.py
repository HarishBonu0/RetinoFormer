"""
RetinaFormer Five-Class Classification Head.
Maps quantum circuit expectation measurements to 5 Diabetic Retinopathy severity grades:
0: No DR, 1: Mild DR, 2: Moderate DR, 3: Severe DR, 4: Proliferative DR.
"""

import torch
import torch.nn as nn


class ClassificationHead(nn.Module):
    """
    Classical classification head operating on quantum measurement expectation values.
    """

    def __init__(
        self,
        in_features: int = 8,
        num_classes: int = 5,
        hidden_dim: int = 32,
        dropout: float = 0.1
    ):
        super().__init__()
        self.in_features = in_features
        self.num_classes = num_classes

        self.classifier = nn.Sequential(
            nn.Linear(in_features, hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, num_classes)
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        Forward pass.
        Args:
            x: Tensor of shape (B, in_features), e.g. (B, 8).
        Returns:
            Unnormalized logits of shape (B, 5).
        """
        logits = self.classifier(x)
        return logits
