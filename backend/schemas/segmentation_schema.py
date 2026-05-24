"""Region segmentation and clustering schemas"""
from pydantic import BaseModel, Field
from typing import List, Dict, Any
from datetime import datetime
from schemas.common_schema import Region


class ClusterProfile(BaseModel):
    cluster_id: int
    cluster_name: str
    description: str
    characteristics: List[str]
    recommendation: str
    sample_regions: List[str]


class RegionSegment(BaseModel):
    region: Region
    cluster_id: int
    cluster_name: str
    cluster_profile: Dict[str, Any]
    silhouette_score: float

    class Config:
        from_attributes = True


class SegmentationResponse(BaseModel):
    clusters: List[RegionSegment]
    total_clusters: int = Field(..., description="Number of clusters")
    avg_silhouette_score: float = Field(
        ..., description="Average silhouette score across clusters"
    )
    timestamp: datetime = Field(default_factory=datetime.now)
