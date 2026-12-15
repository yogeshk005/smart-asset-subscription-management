from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..models import Subscription, SubscriptionRenewalHistory
from ..schemas.subscription import (
    BillingCycle,
    SubscriptionCategory,
    SubscriptionCreate,
    SubscriptionDetail,
    SubscriptionOut,
    SubscriptionStatus,
    SubscriptionUpdate,
)
from ..services.dates import advance_renewal
from ..utils.errors import api_error, conflict, not_found
from .common import apply_updates, commit_or_conflict, reject_null_fields


router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])


def _validate_dates(start_date, renewal_date):
    if renewal_date < start_date:
        raise api_error(422, "Next renewal date cannot be earlier than subscription start date")


@router.post("", response_model=SubscriptionOut, status_code=status.HTTP_201_CREATED)
def create_subscription(payload: SubscriptionCreate, db: Session = Depends(get_db)):
    _validate_dates(payload.subscription_start_date, payload.next_renewal_date)
    if payload.used_licenses > payload.total_licenses:
        raise api_error(422, "Used licenses cannot exceed total licenses")
    subscription = Subscription(**payload.model_dump())
    db.add(subscription)
    commit_or_conflict(db, "Subscription could not be created because it violates a data-integrity rule")
    db.refresh(subscription)
    return subscription


@router.get("", response_model=list[SubscriptionOut])
def list_subscriptions(
    status_filter: SubscriptionStatus | None = None,
    billing_cycle: BillingCycle | None = None,
    category: SubscriptionCategory | None = None,
    status: SubscriptionStatus | None = None,
    subscription_category: SubscriptionCategory | None = None,
    subscription_status: SubscriptionStatus | None = None,
    db: Session = Depends(get_db),
):
    statement = select(Subscription).order_by(Subscription.subscription_name, Subscription.id)
    status_value = status_filter or status or subscription_status
    category_value = category or subscription_category
    if status_value:
        statement = statement.where(Subscription.subscription_status == status_value)
    if billing_cycle:
        statement = statement.where(Subscription.billing_cycle == billing_cycle)
    if category_value:
        statement = statement.where(Subscription.subscription_category == category_value)
    return db.scalars(statement).all()


@router.get("/{subscription_id}", response_model=SubscriptionDetail)
def get_subscription(subscription_id: int, db: Session = Depends(get_db)):
    subscription = db.scalar(
        select(Subscription)
        .options(selectinload(Subscription.renewal_history))
        .where(Subscription.id == subscription_id)
    )
    if subscription is None:
        raise not_found("Subscription", subscription_id)
    return subscription


@router.patch("/{subscription_id}", response_model=SubscriptionOut)
def update_subscription(
    subscription_id: int, payload: SubscriptionUpdate, db: Session = Depends(get_db)
):
    subscription = db.get(Subscription, subscription_id)
    if subscription is None:
        raise not_found("Subscription", subscription_id)
    values = payload.model_dump(exclude_unset=True)
    reject_null_fields(values, {"notes"})
    _validate_dates(
        values.get("subscription_start_date", subscription.subscription_start_date),
        values.get("next_renewal_date", subscription.next_renewal_date),
    )
    total = values.get("total_licenses", subscription.total_licenses)
    used = values.get("used_licenses", subscription.used_licenses)
    if used > total:
        raise api_error(422, "Used licenses cannot exceed total licenses")
    apply_updates(subscription, values)
    commit_or_conflict(db, "Subscription update violates a data-integrity rule")
    db.refresh(subscription)
    return subscription


@router.post("/{subscription_id}/renew", response_model=SubscriptionDetail)
def renew_subscription(subscription_id: int, db: Session = Depends(get_db)):
    subscription = db.get(Subscription, subscription_id)
    if subscription is None:
        raise not_found("Subscription", subscription_id)
    if subscription.subscription_status != "Active":
        raise conflict("Only active subscriptions can be renewed")
    previous_date = subscription.next_renewal_date
    try:
        new_date = advance_renewal(previous_date, subscription.billing_cycle)
    except ValueError as exc:
        raise api_error(422, str(exc)) from exc
    subscription.next_renewal_date = new_date
    db.add(
        SubscriptionRenewalHistory(
            subscription=subscription,
            previous_renewal_date=previous_date,
            new_renewal_date=new_date,
            cost=subscription.subscription_cost,
        )
    )
    commit_or_conflict(db, "Subscription renewal could not be saved")
    return db.scalar(
        select(Subscription)
        .options(selectinload(Subscription.renewal_history))
        .where(Subscription.id == subscription_id)
    )


@router.delete("/{subscription_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subscription(subscription_id: int, db: Session = Depends(get_db)):
    subscription = db.get(Subscription, subscription_id)
    if subscription is None:
        raise not_found("Subscription", subscription_id)
    db.delete(subscription)
    commit_or_conflict(db, "Subscription could not be deleted because it is referenced by other records")
