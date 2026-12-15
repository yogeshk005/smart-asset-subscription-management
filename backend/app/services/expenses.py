from decimal import Decimal, ROUND_HALF_UP


MONTHLY_DIVISORS = {
    "Monthly": Decimal("1"),
    "Quarterly": Decimal("3"),
    "Half-Yearly": Decimal("6"),
    "Yearly": Decimal("12"),
}
ANNUAL_MULTIPLIERS = {
    "Monthly": Decimal("12"),
    "Quarterly": Decimal("4"),
    "Half-Yearly": Decimal("2"),
    "Yearly": Decimal("1"),
}
TWO_PLACES = Decimal("0.01")


def money(value: Decimal) -> Decimal:
    return value.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def monthly_equivalent(cost: Decimal, billing_cycle: str) -> Decimal:
    return money(cost / MONTHLY_DIVISORS[billing_cycle])


def annual_equivalent(cost: Decimal, billing_cycle: str) -> Decimal:
    return money(cost * ANNUAL_MULTIPLIERS[billing_cycle])


def license_utilization(used: int, total: int) -> Decimal:
    if total <= 0:
        raise ValueError("Total licenses must be greater than zero")
    return (Decimal(used) / Decimal(total) * Decimal("100")).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def unused_license_cost(cost: Decimal, billing_cycle: str, used: int, total: int) -> Decimal:
    if not 0 <= used <= total:
        raise ValueError("Used licenses must be between zero and total licenses")
    unused = total - used
    return money(monthly_equivalent(cost, billing_cycle) * Decimal(unused) / Decimal(total))
