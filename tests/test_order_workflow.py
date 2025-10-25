from __future__ import annotations

from collections.abc import Generator
from typing import Callable

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app import models


@pytest.fixture()
def session_factory() -> Generator[Callable[[], Session], None, None]:
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    try:
        yield TestingSessionLocal
    finally:
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(session_factory: Callable[[], Session]) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture()
def db_session(session_factory: Callable[[], Session]) -> Generator[Session, None, None]:
    session = session_factory()
    try:
        yield session
    finally:
        session.close()


def _pharmacy_headers(pharmacy_id: str) -> dict[str, str]:
    return {"X-Role": "pharmacy", "X-Pharmacy-ID": pharmacy_id}


def _admin_headers() -> dict[str, str]:
    return {"X-Role": "admin"}


def _create_product(session: Session, name: str, sku: str, stock: int) -> models.Product:
    product = models.Product(name=name, sku=sku, stock=stock)
    session.add(product)
    session.commit()
    session.refresh(product)
    return product


def _get_stock(session_factory: Callable[[], Session], product_id: int) -> int:
    session = session_factory()
    try:
        product = session.get(models.Product, product_id)
        assert product is not None
        return product.stock
    finally:
        session.close()


def test_pharmacy_cart_submission_creates_pending_order(
    client: TestClient, db_session: Session
) -> None:
    product = _create_product(db_session, "Pain Reliever", "PR-001", 25)

    response = client.post(
        "/pharmacy/orders",
        json={"items": [{"product_id": product.id, "quantity": 3}]},
        headers=_pharmacy_headers("pharmacy-1"),
    )

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "pending"
    assert body["pharmacy_id"] == "pharmacy-1"
    assert body["items"] == [
        {
            "product_id": product.id,
            "product_name": "Pain Reliever",
            "quantity": 3,
        }
    ]
    assert body["audit_trail"][0]["action"] == "created"


def test_pharmacy_cart_submission_rejects_when_stock_insufficient(
    client: TestClient, db_session: Session
) -> None:
    product = _create_product(db_session, "Cough Syrup", "CS-100", 2)

    response = client.post(
        "/pharmacy/orders",
        json={"items": [{"product_id": product.id, "quantity": 5}]},
        headers=_pharmacy_headers("pharmacy-2"),
    )

    assert response.status_code == 400
    assert "exceeds available stock" in response.json()["detail"]


def test_admin_approval_deducts_stock_and_blocks_reapproval(
    client: TestClient,
    db_session: Session,
    session_factory: Callable[[], Session],
) -> None:
    product = _create_product(db_session, "Antibiotic", "AB-200", 10)

    order_response = client.post(
        "/pharmacy/orders",
        json={"items": [{"product_id": product.id, "quantity": 4}]},
        headers=_pharmacy_headers("pharmacy-3"),
    )
    order_id = order_response.json()["id"]

    approve_response = client.post(
        f"/admin/orders/{order_id}/approve",
        headers=_admin_headers(),
    )

    assert approve_response.status_code == 200
    approved_order = approve_response.json()
    assert approved_order["status"] == "approved"
    assert _get_stock(session_factory, product.id) == 6

    # Attempt to approve again should be blocked
    second_attempt = client.post(
        f"/admin/orders/{order_id}/approve",
        headers=_admin_headers(),
    )
    assert second_attempt.status_code == 409


def test_admin_pack_requires_approved_status(
    client: TestClient, db_session: Session
) -> None:
    product = _create_product(db_session, "Vaccine", "VC-010", 8)
    order_response = client.post(
        "/pharmacy/orders",
        json={"items": [{"product_id": product.id, "quantity": 2}]},
        headers=_pharmacy_headers("pharmacy-4"),
    )
    order_id = order_response.json()["id"]

    pack_response = client.post(
        f"/admin/orders/{order_id}/pack",
        headers=_admin_headers(),
    )

    assert pack_response.status_code == 409


def test_admin_rejects_order_with_reason_and_pharmacy_can_view(
    client: TestClient, db_session: Session
) -> None:
    product = _create_product(db_session, "Thermometer", "TH-050", 5)
    order_response = client.post(
        "/pharmacy/orders",
        json={"items": [{"product_id": product.id, "quantity": 1}]},
        headers=_pharmacy_headers("pharmacy-5"),
    )
    order_id = order_response.json()["id"]

    reject_response = client.post(
        f"/admin/orders/{order_id}/reject",
        json={"reason": "Out of stock"},
        headers=_admin_headers(),
    )

    assert reject_response.status_code == 200
    assert reject_response.json()["status"] == "rejected"
    assert reject_response.json()["rejection_reason"] == "Out of stock"

    fetch_response = client.get(
        f"/pharmacy/orders/{order_id}",
        headers=_pharmacy_headers("pharmacy-5"),
    )
    assert fetch_response.status_code == 200
    body = fetch_response.json()
    assert body["status"] == "rejected"
    assert body["audit_trail"][-1]["action"] == "rejected"


def test_pharmacy_reorder_creates_new_pending_order(
    client: TestClient,
    db_session: Session,
    session_factory: Callable[[], Session],
) -> None:
    product = _create_product(db_session, "Bandages", "BD-001", 12)
    first_order = client.post(
        "/pharmacy/orders",
        json={"items": [{"product_id": product.id, "quantity": 5}]},
        headers=_pharmacy_headers("pharmacy-6"),
    ).json()

    # Approve to deduct stock before reorder
    client.post(
        f"/admin/orders/{first_order['id']}/approve",
        headers=_admin_headers(),
    )

    reorder_response = client.post(
        f"/pharmacy/orders/{first_order['id']}/reorder",
        headers=_pharmacy_headers("pharmacy-6"),
    )

    assert reorder_response.status_code == 201
    new_order = reorder_response.json()
    assert new_order["status"] == "pending"
    assert new_order["id"] != first_order["id"]
    assert len(new_order["audit_trail"]) == 1
    assert new_order["audit_trail"][0]["action"] == "reordered"

    # Stock should have been deducted once during approval
    assert _get_stock(session_factory, product.id) == 7


def test_admin_actions_reject_requests_from_non_admins(client: TestClient, db_session: Session) -> None:
    product = _create_product(db_session, "Stethoscope", "ST-007", 3)
    order_id = client.post(
        "/pharmacy/orders",
        json={"items": [{"product_id": product.id, "quantity": 1}]},
        headers=_pharmacy_headers("pharmacy-7"),
    ).json()["id"]

    unauthorized_response = client.post(
        f"/admin/orders/{order_id}/approve",
        headers=_pharmacy_headers("pharmacy-7"),
    )

    assert unauthorized_response.status_code == 403
