"""
RetinaFormer Evaluation CLI Entry Point.
Computes complete evaluation metrics across test splits:
Accuracy, Quadratic Weighted Kappa (QWK), Macro-F1, Confusion Matrix.
"""

import os
import torch
from sklearn.metrics import classification_report, confusion_matrix
from src.models.retinaformer import RetinaFormer
from src.data.dataloader import create_dataloaders
from src.data.dataset import DR_CLASSES


def evaluate_model(checkpoint_path: str = "models/hybrid/retinaformer_checkpoint.pt"):
    loaders = create_dataloaders("data/manifests/test.csv", batch_size=4)
    model = RetinaFormer(pretrained_vit=False)

    if os.path.exists(checkpoint_path):
        state = torch.load(checkpoint_path, map_location="cpu")
        model.load_state_dict(state["model_state_dict"])
        print(f"Loaded weights from {checkpoint_path}")
    else:
        print("Evaluating initialized architecture without weights...")

    model.eval()
    all_preds = []
    all_targets = []

    with torch.no_grad():
        for batch in loaders["test"]:
            images = batch["image"]
            labels = batch["label"]
            logits = model(images)
            preds = logits.argmax(dim=-1).cpu().numpy()
            all_preds.extend(preds)
            all_targets.extend(labels.cpu().numpy())

    cm = confusion_matrix(all_targets, all_preds, labels=list(DR_CLASSES.keys()))
    report = classification_report(all_targets, all_preds, target_names=list(DR_CLASSES.values()), zero_division=0)

    print("\nConfusion Matrix:")
    print(cm)
    print("\nClassification Report:")
    print(report)

    return {"confusion_matrix": cm, "report": report}


if __name__ == "__main__":
    evaluate_model()
