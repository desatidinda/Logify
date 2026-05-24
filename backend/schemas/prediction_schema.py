"""Demand prediction schemas"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, date
from schemas.common_schema import Region


class DemandPrediction(BaseModel):
    region: Region
    category: str
    predicted_qty: int
    confidence_interval_low: Optional[int] = None
    confidence_interval_high: Optional[int] = None
    forecast_date: date
    model_version: Optional[str] = None

    class Config:
        from_attributes = True


class DemandPredictionResponse(BaseModel):
    total_predictions: int = Field(..., description="Total predictions")
    predictions: List[DemandPrediction]
    model_metrics: Dict[str, float] = Field(
        ..., description="Model metrics: RMSE, MAE, R-squared"
    )
    timestamp: datetime = Field(default_factory=datetime.now)
