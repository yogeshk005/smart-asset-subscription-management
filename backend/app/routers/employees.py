from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Asset, Employee
from ..schemas.asset import AssetOut
from ..schemas.employee import EmployeeCreate, EmployeeOut, EmployeeUpdate
from ..utils.errors import api_error, conflict, not_found
from .common import apply_updates, commit_or_conflict, reject_null_fields


router = APIRouter(prefix="/employees", tags=["employees"])


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED)
def create_employee(payload: EmployeeCreate, db: Session = Depends(get_db)):
    employee = Employee(**payload.model_dump())
    db.add(employee)
    commit_or_conflict(db, "An employee with this employee ID or email already exists")
    db.refresh(employee)
    return employee


@router.get("", response_model=list[EmployeeOut])
def list_employees(
    department: str | None = None,
    status_filter: Literal["Active", "Inactive"] | None = Query(default=None, alias="status"),
    employment_status: Literal["Active", "Inactive"] | None = None,
    db: Session = Depends(get_db),
):
    statement = select(Employee).order_by(Employee.employee_name, Employee.id)
    if department:
        statement = statement.where(Employee.department == department)
    selected_status = status_filter or employment_status
    if selected_status:
        statement = statement.where(Employee.employment_status == selected_status)
    return db.scalars(statement).all()


@router.get("/{employee_id}")
def get_employee(employee_id: int, db: Session = Depends(get_db)):
    employee = db.scalar(
        select(Employee).options(selectinload(Employee.assets)).where(Employee.id == employee_id)
    )
    if employee is None:
        raise not_found("Employee", employee_id)
    result = EmployeeOut.model_validate(employee).model_dump(mode="json")
    result["assets"] = [
        AssetOut.model_validate(asset).model_dump(mode="json")
        for asset in sorted(employee.assets, key=lambda item: item.asset_name.lower())
    ]
    return result


@router.patch("/{employee_id}", response_model=EmployeeOut)
def update_employee(employee_id: int, payload: EmployeeUpdate, db: Session = Depends(get_db)):
    employee = db.get(Employee, employee_id)
    if employee is None:
        raise not_found("Employee", employee_id)
    values = payload.model_dump(exclude_unset=True)
    reject_null_fields(values, set())
    if values.get("employment_status") == "Inactive":
        assigned_count = db.scalar(
            select(Asset.id).where(
                Asset.assigned_employee_id == employee_id,
                Asset.asset_status == "Assigned",
            ).limit(1)
        )
        if assigned_count is not None:
            raise conflict("Unassign this employee's assets before marking the employee inactive")
    apply_updates(employee, values)
    commit_or_conflict(db, "An employee with this employee ID or email already exists")
    db.refresh(employee)
    return employee


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(employee_id: int, db: Session = Depends(get_db)):
    employee = db.get(Employee, employee_id)
    if employee is None:
        raise not_found("Employee", employee_id)
    assigned = db.scalar(
        select(Asset.id).where(Asset.assigned_employee_id == employee_id).limit(1)
    )
    if assigned is not None:
        raise conflict("Unassign this employee's assets before deleting the employee")
    db.delete(employee)
    commit_or_conflict(db, "Employee could not be deleted because it is referenced by other records")
