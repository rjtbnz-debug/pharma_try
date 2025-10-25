"""SQLAlchemy models for the medicine catalog domain."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from .database import Base


class Medicine(Base):
    __tablename__ = "medicines"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(120), nullable=True)
    low_stock_threshold = Column(Integer, nullable=False, default=0)
    image_path = Column(String(512), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    batches = relationship(
        "Batch",
        back_populates="medicine",
        cascade="all, delete-orphan",
        passive_deletes=True,
        lazy="selectin",
    )

    @property
    def total_stock(self) -> int:
        return sum(batch.quantity for batch in self.batches)

    @property
    def has_near_expiry_batches(self) -> bool:
        return any(batch.is_near_expiry for batch in self.batches)

    @property
    def is_low_stock(self) -> bool:
        threshold = self.low_stock_threshold or 0
        if threshold <= 0:
            return False
        return self.total_stock <= threshold


class Batch(Base):
    __tablename__ = "batches"
    __table_args__ = (
        UniqueConstraint("medicine_id", "batch_number", name="uq_batch_per_medicine"),
    )

    id = Column(Integer, primary_key=True, index=True)
    medicine_id = Column(Integer, ForeignKey("medicines.id", ondelete="CASCADE"), nullable=False, index=True)
    batch_number = Column(String(120), nullable=False)
    expiry_date = Column(Date, nullable=False)
    quantity = Column(Integer, nullable=False, default=0)
    is_near_expiry = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    medicine = relationship("Medicine", back_populates="batches")

    def adjust_quantity(self, delta: int) -> None:
        new_quantity = self.quantity + delta
        if new_quantity < 0:
            raise ValueError("Stock adjustment would result in negative quantity")
        self.quantity = new_quantity
