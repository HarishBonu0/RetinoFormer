"""
RetinaFormer Vision Transformer (ViT) Backbone.
Extracts high-level semantic and spatial representations (768-dim) from fundus scans.
"""

import torch
import torch.nn as nn
import timm


class ViTFeatureExtractor(nn.Module):
    """
    Vision Transformer feature extractor based on vit_base_patch16_224.
    Extracts the 768-dimensional latent representation corresponding to the [CLS] token.
    """

    def __init__(
        self,
        backbone_name: str = "vit_base_patch16_224",
        pretrained: bool = False,
        feature_dim: int = 768
    ):
        super().__init__()
        self.backbone_name = backbone_name
        self.feature_dim = feature_dim

        # Instantiate timm model with num_classes=0 to output the pooled 768-dim representation
        self.backbone = timm.create_model(
            backbone_name,
            pretrained=pretrained,
            num_classes=0
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        Forward pass.
        Args:
            x: Input tensor of shape (B, 3, 224, 224).
        Returns:
            Extracted features of shape (B, 768).
        """
        if x.dim() != 4 or x.size(1) != 3:
            raise ValueError(f"Expected input of shape (B, 3, H, W), got {x.shape}")
        features = self.backbone(x)
        return features

    def forward_features_and_tokens(self, x: torch.Tensor):
        """
        Extracts both the pooled [CLS] representation and the spatial patch tokens
        for attention maps and Grad-CAM explainability.
        """
        # timm forward_features returns patch tokens + cls token
        tokens = self.backbone.forward_features(x)
        return tokens
