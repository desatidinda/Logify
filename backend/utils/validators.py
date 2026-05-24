"""Data validation utilities"""
import re
from typing import Any, Tuple


def validate_email(email: str) -> Tuple[bool, str]:
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    if re.match(pattern, email):
        return True, ""
    return False, "Invalid email format"


def validate_phone(phone: str) -> Tuple[bool, str]:
    """Validate phone format"""
    pattern = r'^[\d\+\-\(\)\s]{10,}$'
    if re.match(pattern, phone):
        return True, ""
    return False, "Invalid phone format"


def validate_quantity(qty: int) -> Tuple[bool, str]:
    """Validate quantity"""
    if isinstance(qty, int) and qty >= 0:
        return True, ""
    return False, "Quantity must be non-negative integer"


def validate_percentage(value: float) -> Tuple[bool, str]:
    """Validate percentage (0-100)"""
    if isinstance(value, (int, float)) and 0 <= value <= 100:
        return True, ""
    return False, "Percentage must be between 0 and 100"


def validate_sku(sku: str) -> Tuple[bool, str]:
    """Validate SKU format"""
    if isinstance(sku, str) and len(sku) >= 3 and len(sku) <= 50:
        return True, ""
    return False, "SKU must be 3-50 characters"


def validate_date_range(start_date: str, end_date: str) -> Tuple[bool, str]:
    """Validate date range"""
    try:
        from datetime import datetime
        start = datetime.fromisoformat(start_date)
        end = datetime.fromisoformat(end_date)
        if start <= end:
            return True, ""
        return False, "Start date must be before end date"
    except ValueError:
        return False, "Invalid date format"
