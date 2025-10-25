"""Domain-specific helpers for managing medicine inventory and batch status."""

from __future__ import annotations

import os
from datetime import date, timedelta
from typing import Any, Dict

from sqlalchemy.orm import Session

from ..models import Batch, Medicine


NEAR_EXPIRY_DAYS = int(os.getenv("NEAR_EXPIRY_DAYS", "30"))


def refresh_batch_flag(batch: Batch) -> None:
    """Update the near-expiry flag for a single batch."""
    threshold_date = date.today() + timedelta(days=NEAR_EXPIRY_DAYS)
    batch.is_near_expiry = batch.expiry_date <= threshold_date


def flag_near_expiry_batches(db: Session, *, commit: bool = False) -> int:
    """Recompute near-expiry flags for all batches.

    Returns the count of batches marked as near expiry.
    """
    batches = db.query(Batch).all()
    count = 0
    for batch in batches:
        refresh_batch_flag(batch)
        if batch.is_near_expiry:
            count += 1
    if commit:
        db.commit()
    return count


def medicine_snapshot(medicine: Medicine) -> Dict[str, Any]:
    """Serialize a medicine model into a summary dictionary for responses."""
    total_stock = sum(batch.quantity for batch in medicine.batches)
    low_stock_threshold = medicine.low_stock_threshold or 0
    is_low_stock = low_stock_threshold > 0 and total_stock <= low_stock_threshold
    has_near_expiry = any(batch.is_near_expiry for batch in medicine.batches)

    return {
        "id": medicine.id,
        "name": medicine.name,
        "description": medicine.description,
        "category": medicine.category,
        "low_stock_threshold": medicine.low_stock_threshold,
        "image_path": medicine.image_path,
        "total_stock": total_stock,
        "is_low_stock": is_low_stock,
        "has_near_expiry_batches": has_near_expiry,
        "created_at": medicine.created_at,
        "updated_at": medicine.updated_at,
        "batches": medicine.batches,
    }
