from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import NoResultFound

from ..deps import get_notification_service
from ..schemas import (
    NotificationCreate,
    NotificationResponse,
    NotificationUpdate,
    SendNotificationResponse,
)
from ..services.notifications import NotificationService

router = APIRouter(prefix="/api/v1/notifications", tags=["notifications"])


@router.get("", response_model=List[NotificationResponse])
def list_notifications(
    user_id: Optional[str] = Query(default=None),
    service: NotificationService = Depends(get_notification_service),
) -> List[NotificationResponse]:
    notifications = service.list_notifications(user_id=user_id)
    return [NotificationResponse.model_validate(notification) for notification in notifications]


@router.get("/{notification_id}", response_model=NotificationResponse)
def get_notification(
    notification_id: int,
    service: NotificationService = Depends(get_notification_service),
) -> NotificationResponse:
    try:
        notification = service.get_notification(notification_id)
    except NoResultFound as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return NotificationResponse.model_validate(notification)


@router.post("", response_model=SendNotificationResponse, status_code=status.HTTP_201_CREATED)
def create_notification(
    payload: NotificationCreate,
    service: NotificationService = Depends(get_notification_service),
) -> SendNotificationResponse:
    notification, dispatched = service.create_notification(payload)
    return SendNotificationResponse(
        notification=NotificationResponse.model_validate(notification),
        dispatched_to=dispatched,
    )


@router.patch("/{notification_id}", response_model=NotificationResponse)
def update_notification(
    notification_id: int,
    payload: NotificationUpdate,
    service: NotificationService = Depends(get_notification_service),
) -> NotificationResponse:
    try:
        notification = service.update_notification(notification_id, payload)
    except NoResultFound as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return NotificationResponse.model_validate(notification)


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_notification(
    notification_id: int,
    service: NotificationService = Depends(get_notification_service),
) -> None:
    try:
        service.delete_notification(notification_id)
    except NoResultFound as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return None
