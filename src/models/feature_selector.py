"""
RetinaFormer Adaptive Feature Selection & Dimensionality Reduction.
Reduces high-dimensional ViT features (768-dim) to the quantum circuit input dimension (e.g. 8 or 16),
mapping components into continuous rotation angles within [-pi, pi].
"""

import os
import joblib
import numpy as np
import torch
import torch.nn as nn
from sklearn.decomposition import PCA


class AdaptiveFeatureSelector(nn.Module):
    """
    Adaptive feature selector with both a trainable neural projection layer
    and support for fitted Principal Component Analysis (PCA).
    """

    def __init__(
        self,
        in_features: int = 768,
        out_features: int = 8,
        hidden_dim: int = 128,
        dropout: float = 0.1
    ):
        super().__init__()
        self.in_features = in_features
        self.out_features = out_features

        # Trainable adaptive projection head
        self.projection = nn.Sequential(
            nn.Linear(in_features, hidden_dim),
            nn.LayerNorm(hidden_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, out_features),
            nn.Tanh()  # Normalized to [-1, 1]
        )

        self.pca_model: Optional[PCA] = None

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        Forward pass.
        Args:
            x: Tensor of shape (B, in_features), e.g. (B, 768).
        Returns:
            Reduced features scaled by pi into [-pi, pi] for quantum angle encoding.
            Shape: (B, out_features), e.g. (B, 8).
        """
        if x.size(-1) != self.in_features:
            raise ValueError(f"Expected input dimension {self.in_features}, got {x.size(-1)}")

        # Trainable projection
        reduced = self.projection(x)
        # Scale Tanh output [-1, 1] to [-pi, pi] for quantum rotation gates
        scaled_angles = reduced * np.pi
        return scaled_angles

    def fit_pca(self, feature_matrix: np.ndarray, save_path: str = "models/pca/pca_16.pkl"):
        """
        Fits classical PCA on extracted training ViT features and persists the model.
        """
        self.pca_model = PCA(n_components=self.out_features, random_state=42)
        self.pca_model.fit(feature_matrix)
        os.makedirs(os.path.dirname(save_path), exist_ok=True)
        joblib.dump(self.pca_model, save_path)
        return self.pca_model

    def transform_pca(self, x: torch.Tensor) -> torch.Tensor:
        """
        Applies fitted classical PCA to input features.
        """
        if self.pca_model is None:
            raise RuntimeError("PCA model has not been fitted yet. Call fit_pca first.")
        arr = x.detach().cpu().numpy()
        projected = self.pca_model.transform(arr)
        # Normalize and convert to PyTorch tensor
        norm_proj = np.tanh(projected) * np.pi
        return torch.tensor(norm_proj, dtype=torch.float32, device=x.device)
