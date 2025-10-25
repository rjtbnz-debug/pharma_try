from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.common import (
    aggregate_quantities,
    ensure_products_exist,
    ensure_stock_levels,
    load_order,
    to_order_response,
)
from app.database import get_db
from app.dependencies import get_pharmacy_identity
from app.models import Order, OrderAudit, OrderItem, OrderStatus
from app.schemas import OrderCreate, OrderResponse

router = APIRouter(prefix="/pharmacy", tags=["pharmacy"])


@router.post("/orders", response_model=OrderResponse, status_code=201)
def submit_cart(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    pharmacy_id: str = Depends(get_pharmacy_identity),
) -> OrderResponse:
    if not payload.items:
        raise HTTPException(status_code=400, detail="Orders must contain at least one item")

    aggregated = aggregate_quantities(
        (item.product_id, item.quantity) for item in payload.items
    )
    products = ensure_products_exist(db, aggregated)
    ensure_stock_levels(products, aggregated)

    order = Order(pharmacy_id=pharmacy_id, status=OrderStatus.PENDING.value)
    db.add(order)
    db.flush()

    for product_id, quantity in aggregated.items():
        product = products[product_id]
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=product.id,
                quantity=quantity,
                product_name=product.name,
            )
        )

    db.add(
        OrderAudit(
            order_id=order.id,
            action="created",
            actor_role="pharmacy",
            detail=f"Order submitted by pharmacy {pharmacy_id}",
        )
    )

    db.commit()

    order = load_order(db, order.id)
    return to_order_response(order)


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    db: Session = Depends(get_db),
    pharmacy_id: str = Depends(get_pharmacy_identity),
) -> OrderResponse:
    order = load_order(db, order_id)
    if order.pharmacy_id != pharmacy_id:
        raise HTTPException(status_code=404, detail="Order not found")
    return to_order_response(order)


@router.post("/orders/{order_id}/reorder", response_model=OrderResponse, status_code=201)
def reorder(
    order_id: int,
    db: Session = Depends(get_db),
    pharmacy_id: str = Depends(get_pharmacy_identity),
) -> OrderResponse:
    previous_order = load_order(db, order_id)
    if previous_order.pharmacy_id != pharmacy_id:
        raise HTTPException(status_code=404, detail="Order not found")

    aggregated = aggregate_quantities(
        (item.product_id, item.quantity) for item in previous_order.items
    )
    products = ensure_products_exist(db, aggregated)
    ensure_stock_levels(products, aggregated)

    new_order = Order(pharmacy_id=pharmacy_id, status=OrderStatus.PENDING.value)
    db.add(new_order)
    db.flush()

    for product_id, quantity in aggregated.items():
        product = products[product_id]
        db.add(
            OrderItem(
                order_id=new_order.id,
                product_id=product.id,
                quantity=quantity,
                product_name=product.name,
            )
        )

    db.add(
        OrderAudit(
            order_id=new_order.id,
            action="reordered",
            actor_role="pharmacy",
            detail=f"Reordered from order {order_id}",
        )
    )

    db.commit()

    new_order = load_order(db, new_order.id)
    return to_order_response(new_order)
