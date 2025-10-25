from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, List, Protocol

import requests


@dataclass(slots=True)
class PushPayload:
    """Internal representation for push notification payloads."""

    token: str
    title: str
    body: str
    data: dict
    notification_id: int


class PushProvider(Protocol):
    """Protocol that concrete push notification providers must follow."""

    def send(self, payloads: Iterable[PushPayload]) -> None:
        ...


class FCMPushProvider:
    """Push provider implementation using Firebase Cloud Messaging."""

    def __init__(self, server_key: str, endpoint: str = "https://fcm.googleapis.com/fcm/send") -> None:
        if not server_key:
            raise ValueError("FCM server key must be provided")
        self.server_key = server_key
        self.endpoint = endpoint

    def send(self, payloads: Iterable[PushPayload]) -> None:
        headers = {
            "Authorization": f"key={self.server_key}",
            "Content-Type": "application/json",
        }
        for payload in payloads:
            body = {
                "to": payload.token,
                "notification": {
                    "title": payload.title,
                    "body": payload.body,
                },
                "data": {
                    **payload.data,
                    "notification_id": payload.notification_id,
                },
            }
            response = requests.post(self.endpoint, headers=headers, json=body, timeout=5)
            response.raise_for_status()


class LoggingPushProvider:
    """No-op push provider that simply records payloads for observability or tests."""

    def __init__(self) -> None:
        self.sent_payloads: List[PushPayload] = []

    def send(self, payloads: Iterable[PushPayload]) -> None:
        for payload in payloads:
            self.sent_payloads.append(payload)
