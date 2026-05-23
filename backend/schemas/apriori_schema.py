"""Market basket analysis schemas"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Literal
from datetime import datetime
from schemas.common_schema import Region


class AprioriRule(BaseModel):
    antecedent: str = Field(..., description="Product/category bought first")
    consequent: str = Field(..., description="Product/category bought together")
    support: float = Field(..., ge=0, le=1, description="Frequency of itemset")
    confidence: float = Field(..., ge=0, le=1, description="Probability of consequent given antecedent")
    lift: float = Field(..., description="Strength of association (>1 means positive correlation)")
    region: Optional[Region] = None

    class Config:
        from_attributes = True


class AprioriResponse(BaseModel):
    total_rules: int = Field(..., description="Total association rules found")
    rules: List[AprioriRule]
    parameters: Dict[str, float] = Field(
        ..., description="Parameters used: min_support, min_confidence"
    )
    timestamp: datetime = Field(default_factory=datetime.now)
