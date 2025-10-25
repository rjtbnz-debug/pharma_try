from __future__ import annotations

from fastapi import Depends
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .services.notifications import NotificationService
from .services.push_provider import FCMPushProvider, LoggingPushProvider, PushProvider


if settings.FCM_SERVER_KEY:
    _push_provider: PushProvider = FCMPushProvider(
        server_key=settings.FCM_SERVER_KEY,
        endpoint=settings.FCM_ENDPOINT,
    )
else:  # pragma: no cover - default path in tests
    _push_provider = LoggingPushProvider()


def get_push_provider() -> PushProvider:
    return _push_provider


def get_notification_service(
    db: Session = Depends(get_db),
    push_provider: PushProvider = Depends(get_push_provider),
) -> NotificationService:
    return NotificationService(db, push_provider)
