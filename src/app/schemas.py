from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, Field
from pydantic.config import ConfigDict

from .models import DevicePlatform, NotificationStatus, NotificationType


class DeviceTokenBase(BaseModel):
    user_id: str = Field(..., min_length=1)
    platform: DevicePlatform
    token: str = Field(..., min_length=1)


class DeviceTokenCreate(DeviceTokenBase):
    pass


class DeviceTokenUpdate(BaseModel):
    active: Optional[bool] = None


class DeviceTokenResponse(DeviceTokenBase):
    id: int
    active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationBase(BaseModel):
    title: str = Field(..., min_length=1)
    body: str = Field(..., min_length=1)
    user_id: Optional[str] = None
    data: dict[str, Any] = Field(default_factory=dict)


class NotificationCreate(NotificationBase):
    type: NotificationType = NotificationType.custom
    order_id: Optional[str] = None
    stock_item_id: Optional[str] = None
    pharmacy_id: Optional[str] = None


class NotificationUpdate(BaseModel):
    title: Optional[str] = None
    body: Optional[str] = None
    data: Optional[dict[str, Any]] = None
    status: Optional[NotificationStatus] = None


class NotificationResponse(NotificationBase):
    id: int
    type: NotificationType
    status: NotificationStatus
    order_id: Optional[str] = None
    stock_item_id: Optional[str] = None
    pharmacy_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderStatusChangePayload(BaseModel):
    user_id: str
    status: str
    title: str | None = None
    message: str | None = None


class LowStockPayload(BaseModel):
    user_id: str
    threshold: int
    current_quantity: int
    title: str | None = None
    message: str | None = None


class PharmacyApprovalPayload(BaseModel):
    user_id: str
    approved: bool
    title: str | None = None
    message: str | None = None


class CustomNotificationRequest(NotificationBase):
    type: Literal[NotificationType.custom] = NotificationType.custom


class SendNotificationResponse(BaseModel):
    notification: NotificationResponse
    dispatched_to: int
