"""
RetinaFormer DataLoader Utility.
Constructs train, validation, and test PyTorch DataLoaders with reproducible shuffling and batching.
"""

from typing import Dict, Optional, Union
import pandas as pd
from torch.utils.data import DataLoader

from src.data.dataset import RetinaDataset


def create_dataloaders(
    train_manifest: Union[str, pd.DataFrame],
    val_manifest: Optional[Union[str, pd.DataFrame]] = None,
    test_manifest: Optional[Union[str, pd.DataFrame]] = None,
    batch_size: int = 16,
    num_workers: int = 0,
    image_size: tuple = (224, 224),
    enable_clahe: bool = True
) -> Dict[str, DataLoader]:
    """
    Creates PyTorch DataLoaders for train, val, and test partitions.
    """
    loaders = {}

    train_ds = RetinaDataset(
        manifest=train_manifest,
        image_size=image_size,
        enable_clahe=enable_clahe,
        is_training=True
    )
    loaders["train"] = DataLoader(
        train_ds,
        batch_size=batch_size,
        shuffle=True,
        num_workers=num_workers,
        drop_last=False
    )

    if val_manifest is not None:
        val_ds = RetinaDataset(
            manifest=val_manifest,
            image_size=image_size,
            enable_clahe=enable_clahe,
            is_training=False
        )
        loaders["val"] = DataLoader(
            val_ds,
            batch_size=batch_size,
            shuffle=False,
            num_workers=num_workers
        )

    if test_manifest is not None:
        test_ds = RetinaDataset(
            manifest=test_manifest,
            image_size=image_size,
            enable_clahe=enable_clahe,
            is_training=False
        )
        loaders["test"] = DataLoader(
            test_ds,
            batch_size=batch_size,
            shuffle=False,
            num_workers=num_workers
        )

    return loaders
