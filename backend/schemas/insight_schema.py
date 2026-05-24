"""Generative AI insight schemas"""
from pydantic import BaseModel, Field
from typing import List, Literal
from datetime import datetime
from schemas.common_schema import Region


class DistributionRecommendation(BaseModel):
    region: Region
    warehouse_location: str | None = None
    product_category: str
    recommended_quantity: int
    priority: Literal["high", "medium", "low"]
    reason: str


class UrgentAlert(BaseModel):
    alert_type: Literal["stockout", "overstock", "expiring_soon", "low_stock"]
    sku_id: str
    region: Region
    warehouse_location: str | None = None
    description: str
    action_required: str


class GeminiInsightResponse(BaseModel):
    executive_summary: str = Field(
        ..., description="Ringkasan kondisi supply chain dalam bahasa Indonesia"
    )
    distribution_recommendations: List[DistributionRecommendation]
    urgent_alerts: List[UrgentAlert]
    timestamp: datetime = Field(default_factory=datetime.now)
