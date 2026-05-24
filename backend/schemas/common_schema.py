"""Common schemas and enums"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class InventoryStatus(str, Enum):
    in_stock = "In Stock"
    low_stock = "Low Stock"
    expiring_soon = "Expiring Soon"
    out_of_stock = "Out of Stock"


class Region(str, Enum):
    central = "Central"
    east = "East"
    south = "South"
    west = "West"


class UserRole(str, Enum):
    supply_chain_manager = "supply_chain_manager"
    warehouse_staff = "warehouse_staff"
    business_analyst = "business_analyst"
    admin = "admin"


class ActionDecision(str, Enum):
    approve = "approve"
    revise = "revise"
    reject = "reject"


class ErrorResponse(BaseModel):
    error: str = Field(..., description="Error message")
    detail: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.now)


class HealthCheckResponse(BaseModel):
    status: str = Field(..., description="Service status: healthy/unhealthy")
    service: str = Field(..., description="Service name")
    timestamp: datetime = Field(default_factory=datetime.now)


def validate_region(value: str) -> Region:
    """Validate region value"""
    try:
        return Region[value.lower()]
    except KeyError:
        raise ValueError(f"Invalid region: {value}")
