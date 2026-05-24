"""Schemas package - All Pydantic models"""
from .common_schema import (
    InventoryStatus, Region, UserRole, ActionDecision,
    ErrorResponse, HealthCheckResponse, validate_region
)
from .data_schema import DataUploadResponse, DataValidationResponse
from .prediction_schema import DemandPrediction, DemandPredictionResponse
from .inventory_schema import InventoryItem, InventoryListResponse, InventoryUpdateRequest
from .segmentation_schema import ClusterProfile, RegionSegment, SegmentationResponse
from .apriori_schema import AprioriRule, AprioriResponse
from .insight_schema import DistributionRecommendation, UrgentAlert, GeminiInsightResponse
from .action_schema import (
    ApprovalAdjustment, ActionApprovalRequest, DistributionInstruction,
    ActionApprovalResponse, RecommendationItem, RecommendationListResponse
)

__all__ = [
    # Common
    'InventoryStatus', 'Region', 'UserRole', 'ActionDecision',
    'ErrorResponse', 'HealthCheckResponse', 'validate_region',
    # Data
    'DataUploadResponse', 'DataValidationResponse',
    # Prediction
    'DemandPrediction', 'DemandPredictionResponse',
    # Inventory
    'InventoryItem', 'InventoryListResponse', 'InventoryUpdateRequest',
    # Segmentation
    'ClusterProfile', 'RegionSegment', 'SegmentationResponse',
    # Apriori
    'AprioriRule', 'AprioriResponse',
    # Insight
    'DistributionRecommendation', 'UrgentAlert', 'GeminiInsightResponse',
    # Action
    'ApprovalAdjustment', 'ActionApprovalRequest', 'DistributionInstruction',
    'ActionApprovalResponse', 'RecommendationItem', 'RecommendationListResponse',
]
