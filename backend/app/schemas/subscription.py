from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, computed_field, field_validator

from ..services.expenses import annual_equivalent, license_utilization, monthly_equivalent, unused_license_cost


BillingCycle = Literal["Monthly", "Quarterly", "Half-Yearly", "Yearly"]
SubscriptionStatus = Literal["Active", "Expired", "Cancelled"]
SubscriptionCategory = Literal[
    "Productivity Software", "Cloud Infrastructure", "Artificial Intelligence", "Developer Tools",
    "Security", "Domain and Hosting", "Communication", "Other",
]


class SubscriptionBase(BaseModel):
    subscription_name: str = Field(min_length=1, max_length=150)
    service_provider: str = Field(min_length=1, max_length=150)
    subscription_category: SubscriptionCategory
    subscription_cost: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    billing_cycle: BillingCycle
    subscription_start_date: date
    next_renewal_date: date
    total_licenses: int = Field(gt=0)
    used_licenses: int = Field(ge=0)
    subscription_status: SubscriptionStatus = "Active"
    auto_renewal: bool = True
    notes: str | None = Field(default=None, max_length=5000)

    @field_validator("subscription_name", "service_provider")
    @classmethod
    def strip_required(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value


class SubscriptionCreate(SubscriptionBase):
    pass


class SubscriptionUpdate(BaseModel):
    subscription_name: str | None = Field(default=None, min_length=1, max_length=150)
    service_provider: str | None = Field(default=None, min_length=1, max_length=150)
    subscription_category: SubscriptionCategory | None = None
    subscription_cost: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    billing_cycle: BillingCycle | None = None
    subscription_start_date: date | None = None
    next_renewal_date: date | None = None
    total_licenses: int | None = Field(default=None, gt=0)
    used_licenses: int | None = Field(default=None, ge=0)
    subscription_status: SubscriptionStatus | None = None
    auto_renewal: bool | None = None
    notes: str | None = Field(default=None, max_length=5000)

    @field_validator("subscription_name", "service_provider")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value


class SubscriptionOut(SubscriptionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime

    @computed_field
    @property
    def monthly_equivalent(self) -> float:
        return float(monthly_equivalent(self.subscription_cost, self.billing_cycle))

    @computed_field
    @property
    def annual_equivalent(self) -> float:
        return float(annual_equivalent(self.subscription_cost, self.billing_cycle))

    @computed_field
    @property
    def license_utilization(self) -> float:
        return float(license_utilization(self.used_licenses, self.total_licenses))

    @computed_field
    @property
    def unused_licenses(self) -> int:
        return self.total_licenses - self.used_licenses

    @computed_field
    @property
    def estimated_monthly_unused_cost(self) -> float:
        return float(unused_license_cost(self.subscription_cost, self.billing_cycle, self.used_licenses, self.total_licenses))


class RenewalHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    previous_renewal_date: date
    new_renewal_date: date
    cost: Decimal
    created_at: datetime


class SubscriptionDetail(SubscriptionOut):
    renewal_history: list[RenewalHistoryOut]
