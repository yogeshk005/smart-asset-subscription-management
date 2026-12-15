from typing import TypeVar

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


T = TypeVar("T")


def commit_or_conflict(db: Session, message: str) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"message": message, "details": None},
        ) from exc


def apply_updates(instance: T, values: dict, allowed: set[str] | None = None) -> T:
    for key, value in values.items():
        if allowed is None or key in allowed:
            setattr(instance, key, value)
    return instance


def reject_null_fields(values: dict, nullable_fields: set[str]) -> None:
    invalid = [key for key, value in values.items() if value is None and key not in nullable_fields]
    if invalid:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail={
                "message": "Fields cannot be null",
                "details": {"fields": invalid},
            },
        )
