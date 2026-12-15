from collections import defaultdict
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Asset, Subscription
from ..schemas.asset import AssetOut
from ..schemas.subscription import SubscriptionOut
from ..services.dates import alert_window
from ..services.expenses import annual_equivalent, monthly_equivalent, unused_license_cost


router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _active_subscriptions(db: Session) -> list[Subscription]:
    return db.scalars(
        select(Subscription).where(Subscription.subscription_status == "Active")
    ).all()


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db)):
    assets = db.scalars(select(Asset)).all()
    subscriptions = _active_subscriptions(db)
    today, end_date = alert_window()
    renewals_count = db.scalar(
        select(func.count(Subscription.id)).where(
            Subscription.subscription_status == "Active",
            Subscription.next_renewal_date >= today,
            Subscription.next_renewal_date <= end_date,
        )
    ) or 0
    warranty_count = db.scalar(
        select(func.count(Asset.id)).where(
            Asset.asset_status != "Retired",
            Asset.warranty_expiry_date >= today,
            Asset.warranty_expiry_date <= end_date,
        )
    ) or 0
    monthly_total = sum(
        (monthly_equivalent(item.subscription_cost, item.billing_cycle) for item in subscriptions),
        Decimal("0"),
    )
    annual_total = sum(
        (annual_equivalent(item.subscription_cost, item.billing_cycle) for item in subscriptions),
        Decimal("0"),
    )
    unused_licenses = sum(item.total_licenses - item.used_licenses for item in subscriptions)
    unused_cost = sum(
        (
            unused_license_cost(
                item.subscription_cost,
                item.billing_cycle,
                item.used_licenses,
                item.total_licenses,
            )
            for item in subscriptions
        ),
        Decimal("0"),
    )
    return {
        "total_it_assets": len(assets),
        "assigned_assets": sum(asset.asset_status == "Assigned" for asset in assets),
        "available_assets": sum(asset.asset_status == "Available" for asset in assets),
        "assets_under_maintenance": sum(asset.asset_status == "Under Maintenance" for asset in assets),
        "total_asset_purchase_value": float(sum((asset.purchase_price for asset in assets), Decimal("0"))),
        "active_software_subscriptions": len(subscriptions),
        "estimated_monthly_subscription_expenses": float(monthly_total),
        "estimated_annual_subscription_expenses": float(annual_total),
        "subscriptions_renewing_within_30_days": renewals_count,
        "assets_with_warranty_expiring_within_30_days": warranty_count,
        "total_unused_software_licenses": unused_licenses,
        "estimated_monthly_unused_license_cost": float(unused_cost),
    }


@router.get("/expenses")
def dashboard_expenses(db: Session = Depends(get_db)):
    subscriptions = _active_subscriptions(db)
    assets = db.scalars(select(Asset)).all()
    categories: dict[str, Decimal] = defaultdict(Decimal)
    providers: dict[str, Decimal] = defaultdict(Decimal)
    utilization: list[dict] = []
    for subscription in subscriptions:
        monthly_cost = monthly_equivalent(subscription.subscription_cost, subscription.billing_cycle)
        categories[subscription.subscription_category] += monthly_cost
        providers[subscription.service_provider] += monthly_cost
        utilization.append({
            "subscription_id": subscription.id,
            "subscription_name": subscription.subscription_name,
            "total_licenses": subscription.total_licenses,
            "used_licenses": subscription.used_licenses,
            "license_utilization": float(
                Decimal(subscription.used_licenses) / Decimal(subscription.total_licenses) * Decimal("100")
            ),
        })
    asset_categories: dict[str, int] = defaultdict(int)
    asset_statuses: dict[str, int] = defaultdict(int)
    for asset in assets:
        asset_categories[asset.asset_category] += 1
        asset_statuses[asset.asset_status] += 1

    def points(values: dict) -> list[dict]:
        return [{"label": label, "value": float(value)} for label, value in sorted(values.items())]

    return {
        "subscription_expenses_by_category": points(categories),
        "monthly_expenses_by_provider": points(providers),
        "assets_by_category": points(asset_categories),
        "assets_by_status": points(asset_statuses),
        "license_utilization": utilization,
        "charts": {
            "subscription_expenses_by_category": {
                "labels": [item["label"] for item in points(categories)],
                "datasets": [{"label": "Monthly equivalent cost", "data": [item["value"] for item in points(categories)]}],
            },
            "monthly_expenses_by_provider": {
                "labels": [item["label"] for item in points(providers)],
                "datasets": [{"label": "Monthly equivalent cost", "data": [item["value"] for item in points(providers)]}],
            },
            "assets_by_category": {
                "labels": [item["label"] for item in points(asset_categories)],
                "datasets": [{"label": "Assets", "data": [item["value"] for item in points(asset_categories)]}],
            },
            "assets_by_status": {
                "labels": [item["label"] for item in points(asset_statuses)],
                "datasets": [{"label": "Assets", "data": [item["value"] for item in points(asset_statuses)]}],
            },
        },
    }


@router.get("/upcoming-renewals")
def upcoming_alerts(db: Session = Depends(get_db)):
    today, end_date = alert_window()
    subscriptions = db.scalars(
        select(Subscription)
        .where(
            Subscription.subscription_status == "Active",
            Subscription.next_renewal_date >= today,
            Subscription.next_renewal_date <= end_date,
        )
        .order_by(Subscription.next_renewal_date)
    ).all()
    assets = db.scalars(
        select(Asset)
        .options(selectinload(Asset.assigned_employee))
        .where(
            Asset.asset_status != "Retired",
            Asset.warranty_expiry_date >= today,
            Asset.warranty_expiry_date <= end_date,
        )
        .order_by(Asset.warranty_expiry_date)
    ).all()
    return {
        "renewals": [SubscriptionOut.model_validate(item).model_dump(mode="json") for item in subscriptions],
        "warranties": [AssetOut.model_validate(item).model_dump(mode="json") for item in assets],
        "window": {"start": today.isoformat(), "end": end_date.isoformat()},
    }
