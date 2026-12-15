from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Date, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base
from .employee import utc_now


ASSET_STATUSES = ("Available", "Assigned", "Under Maintenance", "Retired")
ASSET_CATEGORIES = (
    "Laptop", "Desktop", "Mobile Phone", "Monitor", "Networking Equipment", "Accessories", "Other",
)


class Asset(Base):
    __tablename__ = "assets"
    __table_args__ = (
        CheckConstraint("purchase_price > 0", name="ck_asset_purchase_price"),
        CheckConstraint("warranty_expiry_date >= purchase_date", name="ck_asset_warranty_date"),
        CheckConstraint(
            "asset_status IN ('Available', 'Assigned', 'Under Maintenance', 'Retired')",
            name="ck_asset_status",
        ),
        CheckConstraint(
            "(asset_status = 'Assigned' AND assigned_employee_id IS NOT NULL) OR "
            "(asset_status <> 'Assigned' AND assigned_employee_id IS NULL)",
            name="ck_asset_assignment_consistency",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    asset_code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    asset_name: Mapped[str] = mapped_column(String(150), nullable=False)
    asset_category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    brand: Mapped[str] = mapped_column(String(100), nullable=False)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    serial_number: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    purchase_date: Mapped[date] = mapped_column(Date, nullable=False)
    purchase_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    warranty_expiry_date: Mapped[date] = mapped_column(Date, nullable=False)
    asset_status: Mapped[str] = mapped_column(String(30), nullable=False, default="Available", index=True)
    assigned_employee_id: Mapped[int | None] = mapped_column(
        ForeignKey("employees.id", ondelete="SET NULL"), nullable=True, index=True
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    assigned_employee: Mapped["Employee | None"] = relationship(back_populates="assets")
    history: Mapped[list["AssetAssignmentHistory"]] = relationship(
        back_populates="asset", cascade="all, delete-orphan", order_by="AssetAssignmentHistory.created_at.desc()"
    )


class AssetAssignmentHistory(Base):
    __tablename__ = "asset_assignment_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    asset_id: Mapped[int] = mapped_column(ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True)
    employee_id: Mapped[int | None] = mapped_column(ForeignKey("employees.id", ondelete="SET NULL"), nullable=True)
    action: Mapped[str] = mapped_column(String(20), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    asset: Mapped[Asset] = relationship(back_populates="history")
    employee: Mapped["Employee | None"] = relationship()
