"""
RetinaFormer Training CLI Entry Point.
"""

import argparse
import torch
from src.models.retinaformer import RetinaFormer
from src.data.dataloader import create_dataloaders
from src.data.manifest import create_stratified_manifest
from src.training.trainer import RetinaFormerTrainer


def main():
    parser = argparse.ArgumentParser(description="Train or Smoke-Test RetinaFormer Hybrid Model")
    parser.add_argument("--epochs", type=int, default=2, help="Number of training epochs")
    parser.add_argument("--batch-size", type=int, default=4, help="Batch size")
    parser.add_argument("--lr", type=float, default=1e-4, help="Learning rate")
    parser.add_argument("--smoke-test", action="store_true", default=True, help="Run smoke test")
    args = parser.parse_args()

    print("Initializing RetinaFormer Model (ViT + PCA + VQC)...")
    model = RetinaFormer(pretrained_vit=False)
    summary = model.get_parameter_summary()
    print(f"Total Parameters: {summary['total_parameters']:,} (Quantum VQC: {summary['quantum_vqc_parameters']})")

    print("Generating stratified manifest...")
    create_stratified_manifest(samples_per_grade=6)
    loaders = create_dataloaders("data/manifests/train.csv", "data/manifests/val.csv", batch_size=args.batch_size)

    trainer = RetinaFormerTrainer(model, epochs=args.epochs, lr=args.lr)

    print(f"Starting training for {args.epochs} epoch(s)...")
    for ep in range(1, args.epochs + 1):
        loss = trainer.train_epoch(loaders["train"])
        val_metrics = trainer.evaluate(loaders["val"])
        print(f"Epoch {ep}/{args.epochs} - Train Loss: {loss:.4f} | Val Acc: {val_metrics['accuracy']:.4f} | Val QWK: {val_metrics['qwk']:.4f}")

    ckpt_path = trainer.save_checkpoint("retinaformer_checkpoint.pt", epoch=args.epochs, metrics=val_metrics, is_smoke_test=args.smoke_test)
    print(f"Checkpoint successfully saved to: {ckpt_path}")


if __name__ == "__main__":
    main()
