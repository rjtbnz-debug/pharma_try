"""Pydantic schemas defining the API surface for the medicine catalog app."""

from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field, validator


class BatchBase(BaseModel):
    batch_number: str = Field(..., max_length=120)
    expiry_date: date
    quantity: int = Field(..., ge=0)


class BatchCreate(BatchBase):
    pass


class BatchUpdate(BaseModel):
    batch_number: Optional[str] = Field(None, max_length=120)
    expiry_date: Optional[date] = None
    quantity: Optional[int] = Field(None, ge=0)


class BatchStockAdjustment(BaseModel):
    adjustment: int = Field(..., description="Positive or negative stock delta")

    @validator("adjustment")
    def non_zero(cls, value: int) -> int:
        if value == 0:
            raise ValueError("Adjustment must be non-zero")
        return value


class BatchResponse(BaseModel):
    id: int
    medicine_id: int
    batch_number: str
    expiry_date: date
    quantity: int
    is_near_expiry: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True


class MedicineBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    category: Optional[str] = Field(None, max_length=120)
    low_stock_threshold: Optional[int] = Field(0, ge=0)


class MedicineCreate(MedicineBase):
    pass


class MedicineUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    category: Optional[str] = Field(None, max_length=120)
    low_stock_threshold: Optional[int] = Field(None, ge=0)


class MedicineResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    category: Optional[str]
    low_stock_threshold: int
    image_path: Optional[str]
    total_stock: int
    is_low_stock: bool
    has_near_expiry_batches: bool
    created_at: datetime
    updated_at: datetime
    batches: List[BatchResponse]

    class Config:
        orm_mode = True


class MedicineSummaryResponse(BaseModel):
    id: int
    name: str
    category: Optional[str]
    total_stock: int
    is_low_stock: bool
    has_near_expiry_batches: bool
    image_path: Optional[str]

    class Config:
        orm_mode = True


class ImageUploadResponse(BaseModel):
    medicine_id: int
    image_path: str


class StatusResponse(BaseModel):
    detail: str
