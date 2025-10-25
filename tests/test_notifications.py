from __future__ import annotations

from fastapi.testclient import TestClient

from tests.conftest import StubPushProvider


def register_device(client: TestClient, user_id: str, token: str, platform: str = "ios") -> None:
    client.post(
        "/api/v1/devices",
        json={"user_id": user_id, "token": token, "platform": platform},
    )


def test_order_status_change_enqueues_notification_with_payload(
    client: TestClient, push_provider: StubPushProvider
) -> None:
    register_device(client, "user-1", "token-order")

    response = client.post(
        "/api/v1/events/orders/ORD-100/status",
        json={"user_id": "user-1", "status": "shipped"},
    )

    assert response.status_code == 202
    body = response.json()
    assert body["notification"]["type"] == "order_status"
    assert body["notification"]["data"]["order_id"] == "ORD-100"
    assert body["notification"]["status"] == "sent"
    assert body["dispatched_to"] == 1

    assert len(push_provider.sent_payloads) == 1
    pushed = push_provider.sent_payloads[0]
    assert pushed.token == "token-order"
    assert pushed.data["order_id"] == "ORD-100"
    assert pushed.data["status"] == "shipped"
    assert pushed.notification_id == body["notification"]["id"]

    list_response = client.get("/api/v1/notifications")
    notifications = list_response.json()
    assert len(notifications) == 1
    assert notifications[0]["order_id"] == "ORD-100"


def test_low_stock_alert_includes_inventory_context(
    client: TestClient, push_provider: StubPushProvider
) -> None:
    register_device(client, "inventory-user", "token-low", "android")

    response = client.post(
        "/api/v1/events/inventory/ITEM-9/low-stock",
        json={"user_id": "inventory-user", "threshold": 5, "current_quantity": 2},
    )

    assert response.status_code == 202
    payload = response.json()
    assert payload["notification"]["type"] == "low_stock"
    assert payload["notification"]["data"]["stock_item_id"] == "ITEM-9"
    assert payload["notification"]["data"]["threshold"] == 5
    assert payload["notification"]["data"]["current_quantity"] == 2
    assert payload["dispatched_to"] == 1

    assert len(push_provider.sent_payloads) == 1
    pushed = push_provider.sent_payloads[0]
    assert pushed.data["stock_item_id"] == "ITEM-9"
    assert pushed.data["threshold"] == 5
    assert pushed.data["current_quantity"] == 2
    assert pushed.notification_id == payload["notification"]["id"]


def test_pharmacy_approval_event_builds_contextual_message(
    client: TestClient, push_provider: StubPushProvider
) -> None:
    register_device(client, "pharmacy-user", "token-pharmacy", "web")

    response = client.post(
        "/api/v1/events/pharmacies/PH-88/approval",
        json={"user_id": "pharmacy-user", "approved": True},
    )

    assert response.status_code == 202
    body = response.json()
    assert body["notification"]["type"] == "pharmacy_approval"
    assert body["notification"]["data"]["pharmacy_id"] == "PH-88"
    assert body["notification"]["data"]["approved"] is True

    assert len(push_provider.sent_payloads) == 1
    pushed = push_provider.sent_payloads[0]
    assert pushed.data["pharmacy_id"] == "PH-88"
    assert pushed.data["approved"] is True
    assert pushed.notification_id == body["notification"]["id"]
