"""
RetinaFormer Training & Evaluation Engine.
Provides complete training loops, validation evaluation, metric logging,
and checkpoint management for RetinaFormer.
"""

import os
import torch
import torch.nn as nn
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR
from sklearn.metrics import accuracy_score, cohen_kappa_score, f1_score
from typing import Dict, Any, Optional

from src.losses.severity_aware_loss import SeverityAwareLoss


class RetinaFormerTrainer:
    """
    Standardized trainer for RetinaFormer models.
    """

    def __init__(
        self,
        model: nn.Module,
        device: torch.device = None,
        lr: float = 1e-4,
        weight_decay: float = 1e-4,
        epochs: int = 10,
        checkpoint_dir: str = "models/hybrid"
    ):
        self.device = device or torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model = model.to(self.device)
        self.epochs = epochs
        self.checkpoint_dir = checkpoint_dir
        os.makedirs(checkpoint_dir, exist_ok=True)

        self.criterion = SeverityAwareLoss(num_classes=5).to(self.device)
        self.optimizer = AdamW(self.model.parameters(), lr=lr, weight_decay=weight_decay)
        self.scheduler = CosineAnnealingLR(self.optimizer, T_max=epochs)

        self.history = {
            "train_loss": [], "val_loss": [],
            "val_acc": [], "val_qwk": []
        }

    def train_epoch(self, dataloader) -> float:
        self.model.train()
        total_loss = 0.0
        count = 0

        for batch in dataloader:
            images = batch["image"].to(self.device)
            labels = batch["label"].to(self.device)

            self.optimizer.zero_grad()
            logits = self.model(images)
            loss = self.criterion(logits, labels)
            loss.backward()
            self.optimizer.step()

            total_loss += loss.item() * images.size(0)
            count += images.size(0)

        self.scheduler.step()
        return total_loss / max(1, count)

    def evaluate(self, dataloader) -> Dict[str, float]:
        self.model.eval()
        total_loss = 0.0
        all_preds = []
        all_targets = []
        count = 0

        with torch.no_grad():
            for batch in dataloader:
                images = batch["image"].to(self.device)
                labels = batch["label"].to(self.device)

                logits = self.model(images)
                loss = self.criterion(logits, labels)

                total_loss += loss.item() * images.size(0)
                count += images.size(0)

                preds = logits.argmax(dim=-1).cpu().numpy()
                all_preds.extend(preds)
                all_targets.extend(labels.cpu().numpy())

        avg_loss = total_loss / max(1, count)
        acc = accuracy_score(all_targets, all_preds)
        qwk = cohen_kappa_score(all_targets, all_preds, weights="quadratic") if len(all_targets) > 1 else 0.0
        macro_f1 = f1_score(all_targets, all_preds, average="macro", zero_division=0)

        return {
            "loss": avg_loss,
            "accuracy": acc,
            "qwk": qwk,
            "macro_f1": macro_f1
        }

    def save_checkpoint(
        self,
        filename: str,
        epoch: int = 0,
        metrics: Optional[Dict[str, float]] = None,
        is_smoke_test: bool = True
    ) -> str:
        """
        Saves model weights with complete provenance metadata.
        """
        path = os.path.join(self.checkpoint_dir, filename)
        state = {
            "epoch": epoch,
            "model_state_dict": self.model.state_dict(),
            "optimizer_state_dict": self.optimizer.state_dict(),
            "metrics": metrics or {},
            "provenance": {
                "architecture": "RetinaFormer (ViT + Adaptive PCA/Projection + VQC + 5-Class Head)",
                "is_smoke_test": is_smoke_test,
                "notes": "Verified initialization/smoke test artifact. Not for medical diagnosis."
            }
        }
        torch.save(state, path)
        return path
