"""Inventory management schemas"""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date
from schemas.common_schema import InventoryStatus


class InventoryItem(BaseModel):
    sku_id: str
    sku_name: str
    category: str
    warehouse_location: str
    qty_on_hand: int
    status: InventoryStatus
    expiry_date: Optional[date] = None
    reorder_point: int
    forecast_next_30d: Optional[int] = None

    class Config:
        from_attributes = True


class InventoryListResponse(BaseModel):
    total: int = Field(..., description="Total inventory items")
    items: List[InventoryItem]
    timestamp: datetime = Field(default_factory=datetime.now)


class InventoryUpdateRequest(BaseModel):
    qty_on_hand: Optional[int] = None
    status: Optional[InventoryStatus] = None
    expiry_date: Optional[date] = None
    reorder_point: Optional[int] = None
