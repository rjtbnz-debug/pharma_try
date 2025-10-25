"""Routes responsible for medicine-level operations and catalog retrieval."""

from __future__ import annotations

import os
import secrets
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from ..cache import CatalogCache, get_catalog_cache
from ..database import get_db
from ..models import Medicine
from ..schemas import (
    BatchResponse,
    ImageUploadResponse,
    MedicineCreate,
    MedicineResponse,
    MedicineSummaryResponse,
    MedicineUpdate,
)
from ..services.inventory import medicine_snapshot


router = APIRouter()

BASE_DIR = Path(__file__).resolve().parents[2]
DEFAULT_STORAGE_DIR = BASE_DIR / "storage" / "images"
STORAGE_DIR = Path(os.getenv("IMAGE_STORAGE_DIR", DEFAULT_STORAGE_DIR))
STORAGE_DIR.mkdir(parents=True, exist_ok=True)


def _invalidate_cache(cache: CatalogCache) -> None:
    cache.invalidate_all()


def _load_medicine(db: Session, medicine_id: int) -> Medicine:
    medicine = (
        db.query(Medicine)
        .options(selectinload(Medicine.batches))
        .filter(Medicine.id == medicine_id)
        .first()
    )
    if medicine is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medicine not found")
    return medicine


def _serialize_medicine(medicine: Medicine) -> MedicineResponse:
    snapshot = medicine_snapshot(medicine)
    batches = [BatchResponse.from_orm(batch) for batch in snapshot["batches"]]
    return MedicineResponse(
        id=snapshot["id"],
        name=snapshot["name"],
        description=snapshot["description"],
        category=snapshot["category"],
        low_stock_threshold=snapshot["low_stock_threshold"],
        image_path=snapshot["image_path"],
        total_stock=snapshot["total_stock"],
        is_low_stock=snapshot["is_low_stock"],
        has_near_expiry_batches=snapshot["has_near_expiry_batches"],
        created_at=snapshot["created_at"],
        updated_at=snapshot["updated_at"],
        batches=batches,
    )


def _serialize_summary(medicine: Medicine) -> MedicineSummaryResponse:
    snapshot = medicine_snapshot(medicine)
    return MedicineSummaryResponse(
        id=snapshot["id"],
        name=snapshot["name"],
        category=snapshot["category"],
        total_stock=snapshot["total_stock"],
        is_low_stock=snapshot["is_low_stock"],
        has_near_expiry_batches=snapshot["has_near_expiry_batches"],
        image_path=snapshot["image_path"],
    )


@router.post("", response_model=MedicineResponse, status_code=status.HTTP_201_CREATED)
def create_medicine(
    payload: MedicineCreate,
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> MedicineResponse:
    medicine = Medicine(
        name=payload.name,
        description=payload.description,
        category=payload.category,
        low_stock_threshold=payload.low_stock_threshold or 0,
    )
    db.add(medicine)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Medicine name already exists") from exc

    db.refresh(medicine)
    _invalidate_cache(cache)
    return _serialize_medicine(medicine)


@router.get("", response_model=List[MedicineSummaryResponse])
def list_medicines(
    search: Optional[str] = None,
    category: Optional[str] = None,
    availability: Optional[str] = None,
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> List[MedicineSummaryResponse]:
    cache_key = cache.build_key(search=search, category=category, availability=availability)
    cached = cache.get_catalog(cache_key)
    if cached is not None:
        return cached

    query = db.query(Medicine).options(selectinload(Medicine.batches))

    if search:
        ilike = f"%{search}%"
        query = query.filter(Medicine.name.ilike(ilike))

    if category:
        query = query.filter(Medicine.category == category)

    medicines = query.order_by(Medicine.name.asc()).all()

    if availability:
        availability = availability.lower()
        if availability not in {"available", "out_of_stock"}:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid availability filter")
        if availability == "available":
            medicines = [m for m in medicines if m.total_stock > 0]
        else:
            medicines = [m for m in medicines if m.total_stock <= 0]

    results = [_serialize_summary(medicine).dict() for medicine in medicines]
    cache.set_catalog(cache_key, results)
    return results


@router.get("/{medicine_id}", response_model=MedicineResponse)
def retrieve_medicine(
    medicine_id: int,
    db: Session = Depends(get_db),
) -> MedicineResponse:
    medicine = _load_medicine(db, medicine_id)
    return _serialize_medicine(medicine)


@router.put("/{medicine_id}", response_model=MedicineResponse)
def update_medicine(
    medicine_id: int,
    payload: MedicineUpdate,
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> MedicineResponse:
    medicine = _load_medicine(db, medicine_id)

    if payload.name is not None:
        medicine.name = payload.name
    if payload.description is not None:
        medicine.description = payload.description
    if payload.category is not None:
        medicine.category = payload.category
    if payload.low_stock_threshold is not None:
        medicine.low_stock_threshold = payload.low_stock_threshold

    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Medicine name already exists") from exc

    db.refresh(medicine)
    _invalidate_cache(cache)
    return _serialize_medicine(medicine)


@router.delete("/{medicine_id}", response_model=None, status_code=status.HTTP_204_NO_CONTENT)
def delete_medicine(
    medicine_id: int,
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> None:
    medicine = db.query(Medicine).filter(Medicine.id == medicine_id).first()
    if medicine is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medicine not found")

    if medicine.image_path:
        image_path = Path(medicine.image_path)
        if not image_path.is_absolute():
            image_path = STORAGE_DIR / image_path.name
        if image_path.exists():
            image_path.unlink()

    db.delete(medicine)
    _invalidate_cache(cache)


@router.post("/{medicine_id}/image", response_model=ImageUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_medicine_image(
    medicine_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> ImageUploadResponse:
    medicine = _load_medicine(db, medicine_id)

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only image uploads are supported")

    suffix = Path(file.filename or "image").suffix or ".png"
    filename = f"{medicine_id}_{secrets.token_hex(8)}{suffix}"
    destination = STORAGE_DIR / filename

    content = await file.read()
    destination.write_bytes(content)

    # Remove the previous image if it exists.
    if medicine.image_path and medicine.image_path != filename:
        old_path = Path(medicine.image_path)
        if not old_path.is_absolute():
            old_path = STORAGE_DIR / old_path.name
        if old_path.exists():
            old_path.unlink()

    medicine.image_path = filename
    db.flush()
    db.refresh(medicine)
    _invalidate_cache(cache)

    return ImageUploadResponse(medicine_id=medicine.id, image_path=filename)
