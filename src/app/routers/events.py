from __future__ import annotations

from fastapi import APIRouter, Depends, status

from ..deps import get_notification_service
from ..schemas import (
    LowStockPayload,
    NotificationResponse,
    OrderStatusChangePayload,
    PharmacyApprovalPayload,
    SendNotificationResponse,
)
from ..services.notifications import NotificationService

router = APIRouter(prefix="/api/v1/events", tags=["events"])


@router.post(
    "/orders/{order_id}/status",
    response_model=SendNotificationResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def order_status_change(
    order_id: str,
    payload: OrderStatusChangePayload,
    service: NotificationService = Depends(get_notification_service),
) -> SendNotificationResponse:
    notification, dispatched = service.notify_order_status_change(order_id, payload)
    return SendNotificationResponse(
        notification=NotificationResponse.model_validate(notification),
        dispatched_to=dispatched,
    )


@router.post(
    "/inventory/{stock_item_id}/low-stock",
    response_model=SendNotificationResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def low_stock_alert(
    stock_item_id: str,
    payload: LowStockPayload,
    service: NotificationService = Depends(get_notification_service),
) -> SendNotificationResponse:
    notification, dispatched = service.notify_low_stock(stock_item_id, payload)
    return SendNotificationResponse(
        notification=NotificationResponse.model_validate(notification),
        dispatched_to=dispatched,
    )


@router.post(
    "/pharmacies/{pharmacy_id}/approval",
    response_model=SendNotificationResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def pharmacy_approval(
    pharmacy_id: str,
    payload: PharmacyApprovalPayload,
    service: NotificationService = Depends(get_notification_service),
) -> SendNotificationResponse:
    notification, dispatched = service.notify_pharmacy_approval(pharmacy_id, payload)
    return SendNotificationResponse(
        notification=NotificationResponse.model_validate(notification),
        dispatched_to=dispatched,
    )
