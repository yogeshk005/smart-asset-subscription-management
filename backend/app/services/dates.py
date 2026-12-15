from datetime import date, datetime, timedelta

from dateutil.relativedelta import relativedelta

from ..config import get_settings


RENEWAL_MONTHS = {"Monthly": 1, "Quarterly": 3, "Half-Yearly": 6, "Yearly": 12}


def today_ist() -> date:
    """Return the current calendar date in the configured IST timezone."""
    return datetime.now(get_settings().timezone).date()


def alert_window() -> tuple[date, date]:
    today = today_ist()
    return today, today + timedelta(days=30)


def advance_renewal(current: date, billing_cycle: str) -> date:
    """Advance by calendar months, preserving month-end semantics via relativedelta."""
    try:
        return current + relativedelta(months=RENEWAL_MONTHS[billing_cycle])
    except KeyError as exc:
        raise ValueError("Unsupported billing cycle") from exc
