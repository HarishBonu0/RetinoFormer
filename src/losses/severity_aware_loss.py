"""
RetinaFormer Severity-Aware Loss Function.
Combines Cross-Entropy with an ordinal distance penalty matrix approximating
Quadratic Weighted Kappa (QWK) to heavily penalize distant misclassifications
(e.g. predicting Grade 0 for a Grade 4 patient is much worse than Grade 3).
"""

import torch
import torch.nn as nn
import torch.nn.functional as F


class SeverityAwareLoss(nn.Module):
    """
    Loss = CrossEntropy + alpha * Ordinal_Penalty.
    The penalty matrix corresponds to (i - j)^2 / (num_classes - 1)^2.
    """

    def __init__(self, num_classes: int = 5, alpha: float = 0.5):
        super().__init__()
        self.num_classes = num_classes
        self.alpha = alpha

        # Precompute normalized quadratic penalty matrix (5 x 5)
        # P[i, j] = ((i - j) / 4) ** 2
        matrix = torch.zeros(num_classes, num_classes)
        for i in range(num_classes):
            for j in range(num_classes):
                matrix[i, j] = ((i - j) / (num_classes - 1)) ** 2
        self.register_buffer("penalty_matrix", matrix)

    def forward(self, logits: torch.Tensor, targets: torch.Tensor) -> torch.Tensor:
        """
        Args:
            logits: Unnormalized logits of shape (B, num_classes).
            targets: Class indices of shape (B).
        """
        ce_loss = F.cross_entropy(logits, targets)

        # Probabilities from softmax
        probs = F.softmax(logits, dim=-1)

        # Compute ordinal distance expectation for each sample
        # targets_one_hot: (B, num_classes)
        targets_one_hot = F.one_hot(targets, num_classes=self.num_classes).float()
        # Cost per class: (B, num_classes) = targets_one_hot @ penalty_matrix
        sample_costs = torch.matmul(targets_one_hot, self.penalty_matrix)
        # Expected penalty: dot product with predicted probabilities
        qwk_penalty = torch.sum(probs * sample_costs, dim=-1).mean()

        total_loss = ce_loss + self.alpha * qwk_penalty
        return total_loss
