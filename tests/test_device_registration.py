from __future__ import annotations

from fastapi.testclient import TestClient


def test_register_device_persists_token(client: TestClient) -> None:
    payload = {"user_id": "user-123", "platform": "ios", "token": "token-xyz"}

    response = client.post("/api/v1/devices", json=payload)
    assert response.status_code == 201
    body = response.json()
    assert body["user_id"] == "user-123"
    assert body["token"] == "token-xyz"
    assert body["active"] is True

    list_response = client.get("/api/v1/devices", params={"user_id": "user-123"})
    assert list_response.status_code == 200
    devices = list_response.json()
    assert len(devices) == 1
    assert devices[0]["token"] == "token-xyz"
    assert devices[0]["platform"] == "ios"


def test_device_re_registration_updates_existing_record(client: TestClient) -> None:
    payload = {"user_id": "user-abc", "platform": "android", "token": "token-123"}
    client.post("/api/v1/devices", json=payload)

    updated_payload = {"user_id": "user-abc", "platform": "android", "token": "token-123"}
    response = client.post("/api/v1/devices", json=updated_payload)
    assert response.status_code == 201

    devices = client.get("/api/v1/devices", params={"user_id": "user-abc"}).json()
    assert len(devices) == 1
    assert devices[0]["token"] == "token-123"
