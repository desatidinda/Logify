"""Approval workflow and action schemas"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime, date
from schemas.common_schema import Region, ActionDecision


class ApprovalAdjustment(BaseModel):
    sku_id: str
    original_quantity: int
    adjusted_quantity: int
    reason: str


class ActionApprovalRequest(BaseModel):
    recommendation_id: str
    decision: ActionDecision
    adjustments: Optional[List[ApprovalAdjustment]] = None
    user_note: Optional[str] = None


class DistributionInstruction(BaseModel):
    instruction_number: str
    origin_warehouse: str
    destination_region: Region
    items: List[Dict[str, Any]]
    total_units: int
    estimated_departure_date: date


class ActionApprovalResponse(BaseModel):
    status: str = Field(..., description="Action status: success/failed")
    decision: ActionDecision
    instruction_document: Optional[DistributionInstruction] = None
    document_url: Optional[str] = None
    timestamp: datetime = Field(default_factory=datetime.now)


class RecommendationItem(BaseModel):
    id: str
    created_at: datetime
    executive_summary: str
    status: Literal["pending", "approved", "rejected", "revised"]
    gemini_insights: Dict[str, Any]


class RecommendationListResponse(BaseModel):
    total: int = Field(..., description="Total recommendations")
    recommendations: List[RecommendationItem]
    timestamp: datetime = Field(default_factory=datetime.now)
