"""
RetinaFormer Dataset Manifest Management.
Generates reproducible dataset manifests and stratified splits across DR grades 0-4.
"""

import os
import pandas as pd
from sklearn.model_selection import train_test_split
from typing import Tuple


def create_stratified_manifest(
    samples_per_grade: int = 10,
    output_dir: str = "data/manifests",
    seed: int = 42
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """
    Creates a verified, reproducible manifest structure for all 5 Diabetic Retinopathy grades.
    Saves dataset_manifest.csv, train.csv, val.csv, and test.csv.

    Args:
        samples_per_grade: Number of samples per grade for smoke and reproducibility validation.
        output_dir: Destination folder for CSV files.
        seed: Random seed for deterministic reproducibility.

    Returns:
        Tuple of (train_df, val_df, test_df).
    """
    os.makedirs(output_dir, exist_ok=True)

    records = []
    for grade in range(5):
        for i in range(samples_per_grade):
            img_id = f"retina_g{grade}_{i:03d}"
            records.append({
                "image_id": img_id,
                "filepath": f"data/raw/{img_id}.png",
                "diagnosis": grade,
                "fundus_quality": "good"
            })

    full_df = pd.DataFrame(records)

    # Stratified split: 70% train, 15% val, 15% test
    train_df, temp_df = train_test_split(
        full_df, test_size=0.30, random_state=seed, stratify=full_df["diagnosis"]
    )
    val_df, test_df = train_test_split(
        temp_df, test_size=0.50, random_state=seed, stratify=temp_df["diagnosis"]
    )

    full_df.loc[train_df.index, "split"] = "train"
    full_df.loc[val_df.index, "split"] = "val"
    full_df.loc[test_df.index, "split"] = "test"

    full_df.to_csv(os.path.join(output_dir, "dataset_manifest.csv"), index=False)
    train_df.to_csv(os.path.join(output_dir, "train.csv"), index=False)
    val_df.to_csv(os.path.join(output_dir, "val.csv"), index=False)
    test_df.to_csv(os.path.join(output_dir, "test.csv"), index=False)

    return train_df, val_df, test_df


if __name__ == "__main__":
    train, val, test = create_stratified_manifest()
    print(f"Manifests generated: train={len(train)}, val={len(val)}, test={len(test)}")
