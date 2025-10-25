from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, PositiveInt, constr


class OrderItemCreate(BaseModel):
    product_id: int
    quantity: PositiveInt


class OrderCreate(BaseModel):
    items: List[OrderItemCreate] = Field(..., description="Items the pharmacy wants to order")


class RejectionRequest(BaseModel):
    reason: constr(min_length=1, strip_whitespace=True) = Field(
        ..., description="Reason provided by the admin when rejecting an order"
    )


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_id: int
    product_name: str
    quantity: int


class OrderAuditResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    action: str
    detail: Optional[str]
    actor_role: str
    occurred_at: datetime


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pharmacy_id: str
    status: str
    rejection_reason: Optional[str]
    items: List[OrderItemResponse]
    audit_trail: List[OrderAuditResponse]
    created_at: datetime
    updated_at: datetime


class ProductCreate(BaseModel):
    name: str
    sku: str
    stock: PositiveInt = Field(..., description="Initial stock level for the product")


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sku: str
    stock: int
    created_at: datetime
    updated_at: datetime
