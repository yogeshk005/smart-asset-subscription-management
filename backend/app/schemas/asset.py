from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from ..models.asset import ASSET_CATEGORIES
from .employee import EmployeeSummary


AssetCategory = Literal[
    "Laptop", "Desktop", "Mobile Phone", "Monitor", "Networking Equipment", "Accessories", "Other"
]
AssetStatus = Literal["Available", "Assigned", "Under Maintenance", "Retired"]


class AssetBase(BaseModel):
    asset_code: str = Field(min_length=1, max_length=50)
    asset_name: str = Field(min_length=1, max_length=150)
    asset_category: AssetCategory
    brand: str = Field(min_length=1, max_length=100)
    model: str = Field(min_length=1, max_length=100)
    serial_number: str = Field(min_length=1, max_length=100)
    purchase_date: date
    purchase_price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    warranty_expiry_date: date
    notes: str | None = Field(default=None, max_length=5000)

    @field_validator("asset_code", "asset_name", "brand", "model", "serial_number")
    @classmethod
    def strip_required(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value

    @field_validator("asset_code")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        return value.upper()


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    asset_code: str | None = Field(default=None, min_length=1, max_length=50)
    asset_name: str | None = Field(default=None, min_length=1, max_length=150)
    asset_category: AssetCategory | None = None
    brand: str | None = Field(default=None, min_length=1, max_length=100)
    model: str | None = Field(default=None, min_length=1, max_length=100)
    serial_number: str | None = Field(default=None, min_length=1, max_length=100)
    purchase_date: date | None = None
    purchase_price: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    warranty_expiry_date: date | None = None
    asset_status: AssetStatus | None = None
    notes: str | None = Field(default=None, max_length=5000)

    @field_validator("asset_code", "asset_name", "brand", "model", "serial_number")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value

    @field_validator("asset_code")
    @classmethod
    def normalize_code(cls, value: str | None) -> str | None:
        return value.upper() if value else value


class AssetAssign(BaseModel):
    employee_id: int = Field(gt=0)


class AssetOut(AssetBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_status: AssetStatus
    assigned_employee_id: int | None
    assigned_employee: EmployeeSummary | None
    created_at: datetime
    updated_at: datetime


class AssignmentHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    action: str
    employee_id: int | None
    employee: EmployeeSummary | None
    created_at: datetime


class AssetDetail(AssetOut):
    history: list[AssignmentHistoryOut]
