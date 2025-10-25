from __future__ import annotations

import enum
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, Boolean, Column, DateTime, Enum, Integer, String
from sqlalchemy.sql import func

from .database import Base


class TimestampMixin:
    """Reusable mixin providing created/updated timestamps."""

    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )


class DevicePlatform(str, enum.Enum):
    android = "android"
    ios = "ios"
    web = "web"


class NotificationStatus(str, enum.Enum):
    pending = "pending"
    sent = "sent"
    failed = "failed"


class NotificationType(str, enum.Enum):
    custom = "custom"
    order_status = "order_status"
    low_stock = "low_stock"
    pharmacy_approval = "pharmacy_approval"


class DeviceToken(TimestampMixin, Base):
    __tablename__ = "device_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, nullable=False, index=True)
    platform = Column(Enum(DevicePlatform), nullable=False)
    token = Column(String, nullable=False, unique=True, index=True)
    active = Column(Boolean, nullable=False, default=True)

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<DeviceToken id={self.id} user={self.user_id} platform={self.platform}>"


class Notification(TimestampMixin, Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(String, nullable=True, index=True)
    title = Column(String, nullable=False)
    body = Column(String, nullable=False)
    data = Column(JSON, nullable=False, default=dict)
    type = Column(Enum(NotificationType), nullable=False)
    status = Column(Enum(NotificationStatus), nullable=False, default=NotificationStatus.pending)
    order_id = Column(String, nullable=True)
    stock_item_id = Column(String, nullable=True)
    pharmacy_id = Column(String, nullable=True)
    error_message = Column(String, nullable=True)

    def mark_sent(self) -> None:
        self.status = NotificationStatus.sent
        self.error_message = None

    def mark_failed(self, error: str) -> None:
        self.status = NotificationStatus.failed
        self.error_message = error

    def as_payload(self) -> dict[str, Any]:
        payload = {
            "title": self.title,
            "body": self.body,
            "data": self.data or {},
        }
        return payload

    def __repr__(self) -> str:  # pragma: no cover - debug helper
        return f"<Notification id={self.id} type={self.type} status={self.status}>"
