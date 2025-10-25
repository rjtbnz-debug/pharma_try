from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.common import (
    aggregate_quantities,
    ensure_products_exist,
    ensure_stock_levels,
    load_order,
    to_order_response,
)
from app.database import get_db
from app.dependencies import require_admin
from app.models import OrderAudit, OrderStatus, Product
from app.schemas import OrderResponse, ProductCreate, ProductResponse, RejectionRequest

router = APIRouter(prefix="/admin", tags=["admin"])


def _record_audit(db: Session, order_id: int, action: str, detail: str) -> None:
    db.add(OrderAudit(order_id=order_id, action=action, actor_role="admin", detail=detail))


@router.post("/products", response_model=ProductResponse, status_code=201)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _: str = Depends(require_admin),
) -> ProductResponse:
    product = Product(name=payload.name, sku=payload.sku, stock=payload.stock)
    db.add(product)
    try:
        db.commit()
    except IntegrityError as exc:  # pragma: no cover - defensive, exercised in integration
        db.rollback()
        raise HTTPException(status_code=400, detail="SKU must be unique") from exc

    db.refresh(product)
    return ProductResponse.model_validate(product)


@router.post("/orders/{order_id}/approve", response_model=OrderResponse)
def approve_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: str = Depends(require_admin),
) -> OrderResponse:
    order = load_order(db, order_id)

    if order.status != OrderStatus.PENDING.value:
        raise HTTPException(status_code=409, detail="Only pending orders can be approved")

    aggregated = aggregate_quantities((item.product_id, item.quantity) for item in order.items)
    products = ensure_products_exist(db, aggregated)
    ensure_stock_levels(products, aggregated)

    try:
        for product_id, quantity in aggregated.items():
            products[product_id].stock -= quantity
        order.status = OrderStatus.APPROVED.value
        order.rejection_reason = None
        _record_audit(db, order.id, "approved", "Order approved")
        db.commit()
    except Exception:  # pragma: no cover - defensive rollback
        db.rollback()
        raise

    order = load_order(db, order.id)
    return to_order_response(order)


@router.post("/orders/{order_id}/reject", response_model=OrderResponse)
def reject_order(
    order_id: int,
    payload: RejectionRequest,
    db: Session = Depends(get_db),
    _: str = Depends(require_admin),
) -> OrderResponse:
    order = load_order(db, order_id)

    if order.status != OrderStatus.PENDING.value:
        raise HTTPException(status_code=409, detail="Only pending orders can be rejected")

    order.status = OrderStatus.REJECTED.value
    order.rejection_reason = payload.reason
    _record_audit(db, order.id, "rejected", payload.reason)

    try:
        db.commit()
    except Exception:  # pragma: no cover - defensive rollback
        db.rollback()
        raise

    order = load_order(db, order.id)
    return to_order_response(order)


@router.post("/orders/{order_id}/pack", response_model=OrderResponse)
def pack_order(
    order_id: int,
    db: Session = Depends(get_db),
    _: str = Depends(require_admin),
) -> OrderResponse:
    order = load_order(db, order_id)

    if order.status != OrderStatus.APPROVED.value:
        raise HTTPException(status_code=409, detail="Only approved orders can be packed")

    order.status = OrderStatus.PACKED.value
    _record_audit(db, order.id, "packed", "Order packed and ready for delivery")

    try:
        db.commit()
    except Exception:  # pragma: no cover - defensive rollback
        db.rollback()
        raise

    order = load_order(db, order.id)
    return to_order_response(order)
