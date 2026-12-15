from typing import Any

from fastapi import HTTPException, status


def api_error(status_code: int, message: str, details: Any = None) -> HTTPException:
    return HTTPException(status_code=status_code, detail={"message": message, "details": details})


def not_found(resource: str, resource_id: int) -> HTTPException:
    return api_error(status.HTTP_404_NOT_FOUND, f"{resource} with id {resource_id} was not found")


def conflict(message: str) -> HTTPException:
    return api_error(status.HTTP_409_CONFLICT, message)
