from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class EmployeeBase(BaseModel):
    employee_id: str = Field(min_length=1, max_length=50)
    employee_name: str = Field(min_length=1, max_length=150)
    email: EmailStr = Field(max_length=150)
    department: str = Field(min_length=1, max_length=100)
    employment_status: Literal["Active", "Inactive"] = "Active"

    @field_validator("employee_id", "employee_name", "department")
    @classmethod
    def strip_required(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value

    @field_validator("employee_id")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        return value.upper()


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    employee_id: str | None = Field(default=None, min_length=1, max_length=50)
    employee_name: str | None = Field(default=None, min_length=1, max_length=150)
    email: EmailStr | None = Field(default=None, max_length=150)
    department: str | None = Field(default=None, min_length=1, max_length=100)
    employment_status: Literal["Active", "Inactive"] | None = None

    @field_validator("employee_id", "employee_name", "department")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if not value:
            raise ValueError("must not be blank")
        return value

    @field_validator("employee_id")
    @classmethod
    def normalize_code(cls, value: str | None) -> str | None:
        return value.upper() if value else value


class EmployeeSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: str
    employee_name: str
    email: EmailStr
    department: str
    employment_status: str


class EmployeeOut(EmployeeSummary):
    created_at: datetime
    updated_at: datetime
