"""Routes that manage batch-level operations within the medicine catalog."""

from __future__ import annotations

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from ..cache import CatalogCache, get_catalog_cache
from ..database import get_db
from ..models import Batch, Medicine
from ..schemas import BatchCreate, BatchResponse, BatchStockAdjustment, BatchUpdate
from ..services.inventory import refresh_batch_flag


medicine_batches_router = APIRouter(prefix="/medicines/{medicine_id}/batches", tags=["batches"])
batch_router = APIRouter(prefix="/batches", tags=["batches"])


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


def _load_batch(db: Session, batch_id: int) -> Batch:
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    if batch is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Batch not found")
    return batch


@medicine_batches_router.post("", response_model=BatchResponse, status_code=status.HTTP_201_CREATED)
def create_batch(
    medicine_id: int,
    payload: BatchCreate,
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> BatchResponse:
    _ = _load_medicine(db, medicine_id)

    batch = Batch(
        medicine_id=medicine_id,
        batch_number=payload.batch_number,
        expiry_date=payload.expiry_date,
        quantity=payload.quantity,
    )
    refresh_batch_flag(batch)
    db.add(batch)

    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Batch number already exists for this medicine",
        ) from exc

    db.refresh(batch)
    _invalidate_cache(cache)
    return BatchResponse.from_orm(batch)


@medicine_batches_router.get("", response_model=List[BatchResponse])
def list_batches(
    medicine_id: int,
    db: Session = Depends(get_db),
) -> List[BatchResponse]:
    medicine = _load_medicine(db, medicine_id)
    for batch in medicine.batches:
        refresh_batch_flag(batch)
    return [BatchResponse.from_orm(batch) for batch in medicine.batches]


@batch_router.put("/{batch_id}", response_model=BatchResponse)
def update_batch(
    batch_id: int,
    payload: BatchUpdate,
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> BatchResponse:
    batch = _load_batch(db, batch_id)

    if payload.batch_number is not None:
        batch.batch_number = payload.batch_number
    if payload.expiry_date is not None:
        batch.expiry_date = payload.expiry_date
    if payload.quantity is not None:
        batch.quantity = payload.quantity

    refresh_batch_flag(batch)

    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Batch number already exists for this medicine",
        ) from exc

    db.refresh(batch)
    _invalidate_cache(cache)
    return BatchResponse.from_orm(batch)


@batch_router.delete("/{batch_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_batch(
    batch_id: int,
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> None:
    batch = _load_batch(db, batch_id)
    db.delete(batch)
    _invalidate_cache(cache)


@batch_router.post("/{batch_id}/adjust-stock", response_model=BatchResponse)
def adjust_stock(
    batch_id: int,
    payload: BatchStockAdjustment,
    db: Session = Depends(get_db),
    cache: CatalogCache = Depends(get_catalog_cache),
) -> BatchResponse:
    batch = _load_batch(db, batch_id)
    try:
        batch.adjust_quantity(payload.adjustment)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    refresh_batch_flag(batch)
    db.flush()
    db.refresh(batch)
    _invalidate_cache(cache)
    return BatchResponse.from_orm(batch)
