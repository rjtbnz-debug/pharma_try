from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.exc import NoResultFound

from ..deps import get_notification_service
from ..schemas import DeviceTokenCreate, DeviceTokenResponse, DeviceTokenUpdate
from ..services.notifications import NotificationService

router = APIRouter(prefix="/api/v1/devices", tags=["devices"])


@router.post("", response_model=DeviceTokenResponse, status_code=status.HTTP_201_CREATED)
def register_device(
    payload: DeviceTokenCreate,
    service: NotificationService = Depends(get_notification_service),
) -> DeviceTokenResponse:
    device = service.register_device(payload)
    return DeviceTokenResponse.model_validate(device)


@router.get("", response_model=List[DeviceTokenResponse])
def list_devices(
    user_id: Optional[str] = Query(default=None),
    service: NotificationService = Depends(get_notification_service),
) -> List[DeviceTokenResponse]:
    devices = service.list_devices(user_id=user_id)
    return [DeviceTokenResponse.model_validate(device) for device in devices]


@router.patch("/{device_id}", response_model=DeviceTokenResponse)
def update_device(
    device_id: int,
    payload: DeviceTokenUpdate,
    service: NotificationService = Depends(get_notification_service),
) -> DeviceTokenResponse:
    try:
        device = service.update_device(device_id, payload)
    except NoResultFound as exc:  # pragma: no cover - defensive path
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return DeviceTokenResponse.model_validate(device)


@router.delete("/{device_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_device(
    device_id: int,
    service: NotificationService = Depends(get_notification_service),
) -> Response:
    try:
        service.delete_device(device_id)
    except NoResultFound as exc:  # pragma: no cover - defensive path
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
