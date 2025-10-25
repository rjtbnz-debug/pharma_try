from __future__ import annotations

from typing import Dict, Iterable, Tuple

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Order, Product
from app.schemas import OrderResponse


def aggregate_quantities(pairs: Iterable[Tuple[int, int]]) -> Dict[int, int]:
    aggregated: Dict[int, int] = {}
    for product_id, quantity in pairs:
        aggregated[product_id] = aggregated.get(product_id, 0) + quantity
    return aggregated


def ensure_products_exist(
    db: Session, product_quantities: Dict[int, int]
) -> Dict[int, Product]:
    if not product_quantities:
        return {}
    products = (
        db.execute(select(Product).where(Product.id.in_(product_quantities.keys())))
        .scalars()
        .all()
    )
    if len(products) != len(product_quantities):
        raise HTTPException(status_code=404, detail="One or more products were not found")
    return {product.id: product for product in products}


def ensure_stock_levels(products: Dict[int, Product], product_quantities: Dict[int, int]) -> None:
    for product_id, quantity in product_quantities.items():
        product = products[product_id]
        if quantity > product.stock:
            raise HTTPException(
                status_code=400,
                detail=f"Requested quantity for product {product.sku} exceeds available stock",
            )


def load_order(db: Session, order_id: int) -> Order:
    order = (
        db.execute(
            select(Order)
            .options(selectinload(Order.items), selectinload(Order.audits))
            .where(Order.id == order_id)
        )
        .scalar_one_or_none()
    )
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


def to_order_response(order: Order) -> OrderResponse:
    return OrderResponse.model_validate(order)
