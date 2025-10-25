from __future__ import annotations

from typing import Optional, Tuple

from sqlalchemy import select
from sqlalchemy.exc import NoResultFound
from sqlalchemy.orm import Session

from ..models import (
    DeviceToken,
    Notification,
    NotificationStatus,
    NotificationType,
)
from ..schemas import (
    DeviceTokenCreate,
    DeviceTokenUpdate,
    LowStockPayload,
    NotificationCreate,
    NotificationUpdate,
    OrderStatusChangePayload,
    PharmacyApprovalPayload,
)
from .push_provider import PushPayload, PushProvider


class NotificationService:
    """Service encapsulating notification workflows and integrations."""

    def __init__(self, db: Session, push_provider: PushProvider) -> None:
        self.db = db
        self.push_provider = push_provider

    # ------------------------------------------------------------------
    # Device tokens
    # ------------------------------------------------------------------

    def register_device(self, payload: DeviceTokenCreate) -> DeviceToken:
        stmt = select(DeviceToken).where(DeviceToken.token == payload.token)
        existing = self.db.scalars(stmt).first()
        if existing:
            existing.user_id = payload.user_id
            existing.platform = payload.platform
            existing.active = True
            self.db.commit()
            self.db.refresh(existing)
            return existing

        device = DeviceToken(
            user_id=payload.user_id,
            platform=payload.platform,
            token=payload.token,
            active=True,
        )
        self.db.add(device)
        self.db.commit()
        self.db.refresh(device)
        return device

    def update_device(self, device_id: int, payload: DeviceTokenUpdate) -> DeviceToken:
        device = self._get_device(device_id)
        if payload.active is not None:
            device.active = payload.active
        self.db.commit()
        self.db.refresh(device)
        return device

    def list_devices(self, user_id: Optional[str] = None) -> list[DeviceToken]:
        stmt = select(DeviceToken)
        if user_id:
            stmt = stmt.where(DeviceToken.user_id == user_id)
        return list(self.db.scalars(stmt))

    def delete_device(self, device_id: int) -> None:
        device = self._get_device(device_id)
        self.db.delete(device)
        self.db.commit()

    def _get_device(self, device_id: int) -> DeviceToken:
        stmt = select(DeviceToken).where(DeviceToken.id == device_id)
        device = self.db.scalars(stmt).first()
        if not device:
            raise NoResultFound(f"DeviceToken id={device_id} not found")
        return device

    # ------------------------------------------------------------------
    # Notifications CRUD
    # ------------------------------------------------------------------

    def list_notifications(self, user_id: Optional[str] = None) -> list[Notification]:
        stmt = select(Notification).order_by(Notification.created_at.desc())
        if user_id:
            stmt = stmt.where(Notification.user_id == user_id)
        return list(self.db.scalars(stmt))

    def get_notification(self, notification_id: int) -> Notification:
        stmt = select(Notification).where(Notification.id == notification_id)
        notification = self.db.scalars(stmt).first()
        if not notification:
            raise NoResultFound(f"Notification id={notification_id} not found")
        return notification

    def create_notification(self, payload: NotificationCreate) -> Tuple[Notification, int]:
        notification = Notification(
            user_id=payload.user_id,
            title=payload.title,
            body=payload.body,
            data=payload.data or {},
            type=payload.type,
            status=NotificationStatus.pending,
            order_id=payload.order_id,
            stock_item_id=payload.stock_item_id,
            pharmacy_id=payload.pharmacy_id,
        )
        self.db.add(notification)
        self.db.commit()
        self.db.refresh(notification)
        dispatched = self._dispatch(notification)
        return notification, dispatched

    def update_notification(self, notification_id: int, payload: NotificationUpdate) -> Notification:
        notification = self.get_notification(notification_id)
        if payload.title is not None:
            notification.title = payload.title
        if payload.body is not None:
            notification.body = payload.body
        if payload.data is not None:
            notification.data = payload.data
        if payload.status is not None:
            notification.status = payload.status
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def delete_notification(self, notification_id: int) -> None:
        notification = self.get_notification(notification_id)
        self.db.delete(notification)
        self.db.commit()

    # ------------------------------------------------------------------
    # Domain event helpers
    # ------------------------------------------------------------------

    def notify_order_status_change(
        self, order_id: str, payload: OrderStatusChangePayload
    ) -> Tuple[Notification, int]:
        data = {
            "order_id": order_id,
            "status": payload.status,
        }
        notification_payload = NotificationCreate(
            user_id=payload.user_id,
            title=payload.title or "Order status update",
            body=payload.message or f"Order {order_id} is now {payload.status}.",
            type=NotificationType.order_status,
            order_id=order_id,
            data=data,
        )
        return self.create_notification(notification_payload)

    def notify_low_stock(
        self, stock_item_id: str, payload: LowStockPayload
    ) -> Tuple[Notification, int]:
        data = {
            "stock_item_id": stock_item_id,
            "threshold": payload.threshold,
            "current_quantity": payload.current_quantity,
        }
        notification_payload = NotificationCreate(
            user_id=payload.user_id,
            title=payload.title or "Low stock alert",
            body=payload.message
            or f"Inventory item {stock_item_id} is below threshold ({payload.current_quantity} remaining).",
            type=NotificationType.low_stock,
            stock_item_id=stock_item_id,
            data=data,
        )
        return self.create_notification(notification_payload)

    def notify_pharmacy_approval(
        self, pharmacy_id: str, payload: PharmacyApprovalPayload
    ) -> Tuple[Notification, int]:
        data = {
            "pharmacy_id": pharmacy_id,
            "approved": payload.approved,
        }
        status_fragment = "approved" if payload.approved else "rejected"
        notification_payload = NotificationCreate(
            user_id=payload.user_id,
            title=payload.title or "Pharmacy approval update",
            body=payload.message or f"Pharmacy {pharmacy_id} has been {status_fragment}.",
            type=NotificationType.pharmacy_approval,
            pharmacy_id=pharmacy_id,
            data=data,
        )
        return self.create_notification(notification_payload)

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _dispatch(self, notification: Notification) -> int:
        if not notification.user_id:
            notification.mark_failed("Notification has no user target")
            self.db.commit()
            return 0

        stmt = select(DeviceToken).where(
            DeviceToken.user_id == notification.user_id, DeviceToken.active.is_(True)
        )
        tokens = list(self.db.scalars(stmt))
        if not tokens:
            notification.mark_failed("No active device tokens for user")
            self.db.commit()
            return 0

        payloads = [
            PushPayload(
                token=token.token,
                title=notification.title,
                body=notification.body,
                data=notification.data or {},
                notification_id=notification.id,
            )
            for token in tokens
        ]

        try:
            self.push_provider.send(payloads)
            notification.mark_sent()
            dispatched = len(payloads)
        except Exception as exc:  # pragma: no cover - network failure
            notification.mark_failed(str(exc))
            dispatched = 0
        self.db.commit()
        return dispatched
