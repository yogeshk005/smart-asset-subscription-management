from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Boolean, CheckConstraint, Date, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from ..database import Base
from .employee import utc_now


BILLING_CYCLES = ("Monthly", "Quarterly", "Half-Yearly", "Yearly")
SUBSCRIPTION_STATUSES = ("Active", "Expired", "Cancelled")
SUBSCRIPTION_CATEGORIES = (
    "Productivity Software", "Cloud Infrastructure", "Artificial Intelligence", "Developer Tools",
    "Security", "Domain and Hosting", "Communication", "Other",
)


class Subscription(Base):
    __tablename__ = "subscriptions"
    __table_args__ = (
        CheckConstraint("subscription_cost > 0", name="ck_subscription_cost"),
        CheckConstraint("total_licenses > 0", name="ck_subscription_total_licenses"),
        CheckConstraint("used_licenses >= 0 AND used_licenses <= total_licenses", name="ck_subscription_usage"),
        CheckConstraint("next_renewal_date >= subscription_start_date", name="ck_subscription_dates"),
        CheckConstraint("billing_cycle IN ('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly')", name="ck_billing_cycle"),
        CheckConstraint("subscription_status IN ('Active', 'Expired', 'Cancelled')", name="ck_subscription_status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    subscription_name: Mapped[str] = mapped_column(String(150), nullable=False)
    service_provider: Mapped[str] = mapped_column(String(150), nullable=False)
    subscription_category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    subscription_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    billing_cycle: Mapped[str] = mapped_column(String(20), nullable=False)
    subscription_start_date: Mapped[date] = mapped_column(Date, nullable=False)
    next_renewal_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    total_licenses: Mapped[int] = mapped_column(Integer, nullable=False)
    used_licenses: Mapped[int] = mapped_column(Integer, nullable=False)
    subscription_status: Mapped[str] = mapped_column(String(20), nullable=False, default="Active", index=True)
    auto_renewal: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    renewal_history: Mapped[list["SubscriptionRenewalHistory"]] = relationship(
        back_populates="subscription", cascade="all, delete-orphan",
        order_by="SubscriptionRenewalHistory.created_at.desc()",
    )


class SubscriptionRenewalHistory(Base):
    __tablename__ = "subscription_renewal_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    subscription_id: Mapped[int] = mapped_column(
        ForeignKey("subscriptions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    previous_renewal_date: Mapped[date] = mapped_column(Date, nullable=False)
    new_renewal_date: Mapped[date] = mapped_column(Date, nullable=False)
    cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    subscription: Mapped[Subscription] = relationship(back_populates="renewal_history")
