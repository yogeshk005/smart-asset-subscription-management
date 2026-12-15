from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Asset, AssetAssignmentHistory, Employee
from ..schemas.asset import AssetAssign, AssetCreate, AssetDetail, AssetOut, AssetUpdate
from ..utils.errors import api_error, conflict, not_found
from .common import apply_updates, commit_or_conflict, reject_null_fields


router = APIRouter(prefix="/assets", tags=["assets"])


def _validate_dates(purchase_date, warranty_expiry_date):
    if warranty_expiry_date < purchase_date:
        raise api_error(422, "Warranty expiry date cannot be earlier than purchase date")


def _asset_query(db: Session, asset_id: int) -> Asset:
    asset = db.scalar(
        select(Asset)
        .options(selectinload(Asset.assigned_employee), selectinload(Asset.history).selectinload(AssetAssignmentHistory.employee))
        .where(Asset.id == asset_id)
    )
    if asset is None:
        raise not_found("Asset", asset_id)
    return asset


@router.post("", response_model=AssetOut, status_code=status.HTTP_201_CREATED)
def create_asset(payload: AssetCreate, db: Session = Depends(get_db)):
    _validate_dates(payload.purchase_date, payload.warranty_expiry_date)
    asset = Asset(**payload.model_dump(), asset_status="Available", assigned_employee_id=None)
    db.add(asset)
    commit_or_conflict(db, "An asset with this asset code or serial number already exists")
    db.refresh(asset)
    return asset


@router.get("", response_model=list[AssetOut])
def list_assets(
    asset_status: Literal["Available", "Assigned", "Under Maintenance", "Retired"] | None = Query(
        default=None, alias="status"
    ),
    status_filter: Literal["Available", "Assigned", "Under Maintenance", "Retired"] | None = None,
    category: Literal[
        "Laptop", "Desktop", "Mobile Phone", "Monitor", "Networking Equipment", "Accessories", "Other"
    ] | None = None,
    asset_category: Literal[
        "Laptop", "Desktop", "Mobile Phone", "Monitor", "Networking Equipment", "Accessories", "Other"
    ] | None = None,
    assigned_employee_id: int | None = Query(default=None, gt=0),
    search: str | None = None,
    sort_by: Literal["purchase_price", "purchase_date", "asset_name", "asset_code"] = "purchase_date",
    order: Literal["asc", "desc"] = "desc",
    db: Session = Depends(get_db),
):
    statement = select(Asset).options(selectinload(Asset.assigned_employee))
    selected_status = asset_status or status_filter
    if selected_status:
        statement = statement.where(Asset.asset_status == selected_status)
    selected_category = category or asset_category
    if selected_category:
        statement = statement.where(Asset.asset_category == selected_category)
    if assigned_employee_id is not None:
        statement = statement.where(Asset.assigned_employee_id == assigned_employee_id)
    if search and search.strip():
        term = f"%{search.strip()}%"
        statement = statement.where(
            or_(Asset.asset_name.ilike(term), Asset.asset_code.ilike(term), Asset.serial_number.ilike(term))
        )
    sort_column = {
        "purchase_price": Asset.purchase_price,
        "purchase_date": Asset.purchase_date,
        "asset_name": Asset.asset_name,
        "asset_code": Asset.asset_code,
    }[sort_by]
    statement = statement.order_by(sort_column.desc() if order == "desc" else sort_column.asc(), Asset.id)
    return db.scalars(statement).all()


@router.get("/{asset_id}", response_model=AssetDetail)
def get_asset(asset_id: int, db: Session = Depends(get_db)):
    return _asset_query(db, asset_id)


@router.patch("/{asset_id}", response_model=AssetOut)
def update_asset(asset_id: int, payload: AssetUpdate, db: Session = Depends(get_db)):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise not_found("Asset", asset_id)
    values = payload.model_dump(exclude_unset=True)
    reject_null_fields(values, {"notes"})
    new_purchase_date = values.get("purchase_date", asset.purchase_date)
    new_warranty_date = values.get("warranty_expiry_date", asset.warranty_expiry_date)
    _validate_dates(new_purchase_date, new_warranty_date)
    new_status = values.get("asset_status", asset.asset_status)
    if new_status == "Assigned" and asset.assigned_employee_id is None:
        raise api_error(422, "Assign an active employee using the assign endpoint before setting status to Assigned")
    if new_status != "Assigned" and asset.assigned_employee_id is not None:
        raise conflict("Unassign the asset before changing it from Assigned status")
    apply_updates(asset, values)
    commit_or_conflict(db, "Asset update violates a uniqueness or data-integrity rule")
    db.refresh(asset)
    return asset


@router.post("/{asset_id}/assign", response_model=AssetDetail)
def assign_asset(asset_id: int, payload: AssetAssign, db: Session = Depends(get_db)):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise not_found("Asset", asset_id)
    if asset.asset_status != "Available" or asset.assigned_employee_id is not None:
        raise conflict("Only an available, unassigned asset can be assigned")
    employee = db.get(Employee, payload.employee_id)
    if employee is None:
        raise not_found("Employee", payload.employee_id)
    if employee.employment_status != "Active":
        raise conflict("Assets can only be assigned to active employees")
    asset.asset_status = "Assigned"
    asset.assigned_employee_id = employee.id
    db.add(AssetAssignmentHistory(asset=asset, employee=employee, action="Assigned"))
    commit_or_conflict(db, "Asset assignment could not be saved")
    return _asset_query(db, asset_id)


@router.post("/{asset_id}/unassign", response_model=AssetDetail)
def unassign_asset(asset_id: int, db: Session = Depends(get_db)):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise not_found("Asset", asset_id)
    if asset.asset_status != "Assigned" or asset.assigned_employee_id is None:
        raise conflict("Only an assigned asset can be unassigned")
    employee = db.get(Employee, asset.assigned_employee_id)
    asset.asset_status = "Available"
    asset.assigned_employee_id = None
    db.add(AssetAssignmentHistory(asset=asset, employee=employee, action="Unassigned"))
    commit_or_conflict(db, "Asset unassignment could not be saved")
    return _asset_query(db, asset_id)


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_asset(asset_id: int, db: Session = Depends(get_db)):
    asset = db.get(Asset, asset_id)
    if asset is None:
        raise not_found("Asset", asset_id)
    db.delete(asset)
    commit_or_conflict(db, "Asset could not be deleted because it is referenced by other records")
