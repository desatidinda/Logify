"""
Warehouse Segmentation API Routes
Endpoints for warehouse clustering and segmentation
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.warehouse_segmentation import get_segmentation_service

router = APIRouter(prefix="/api/segment", tags=["segmentation"])


class WarehouseData(BaseModel):
    """Warehouse data for classification"""
    warehouse_name: str
    avg_daily_sales: float
    days_of_inventory: float
    lead_time_days: float
    supplier_ontime_pct: float
    total_inventory_value_usd: float


class BatchSegmentationRequest(BaseModel):
    """Request for batch warehouse segmentation"""
    warehouses: List[WarehouseData]


@router.get("/info")
async def get_segmentation_info():
    """Get warehouse segmentation model information"""
    try:
        service = get_segmentation_service()
        return {
            **service.get_model_info(),
            "cluster_profiles": service.get_cluster_profiles()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/profiles")
async def get_cluster_profiles():
    """Get detailed profiles for each cluster"""
    try:
        service = get_segmentation_service()
        return service.get_cluster_profiles()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/classify")
async def classify_warehouse(warehouse: WarehouseData):
    """
    Classify a single warehouse into a cluster
    
    Returns:
        - predicted_cluster: Assigned cluster (0, 1, or 2)
        - cluster_characteristics: Mean characteristics of that cluster
        - evaluation_metrics: Model quality metrics
    """
    try:
        service = get_segmentation_service()
        data = warehouse.dict()
        result = service.classify_warehouse(data)
        
        if "error" in result:
            raise HTTPException(status_code=400, detail=result)
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/batch")
async def classify_batch(request: BatchSegmentationRequest):
    """
    Classify multiple warehouses in batch
    
    Body: List of warehouses with required features
    
    Returns:
        List of cluster assignments for each warehouse
    """
    try:
        service = get_segmentation_service()
        data_list = [item.dict() for item in request.warehouses]
        results = service.classify_batch(data_list)
        
        # Count errors
        errors = sum(1 for r in results if "error" in r)
        
        return {
            "total": len(results),
            "successful": len(results) - errors,
            "errors": errors,
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/metrics")
async def get_model_metrics():
    """Get model evaluation metrics"""
    try:
        service = get_segmentation_service()
        info = service.get_model_info()
        return {
            "model_type": info["model_type"],
            "evaluation_metrics": info["evaluation_metrics"],
            "silhouette_score_interpretation": (
                "Strong cluster separation" if info["evaluation_metrics"]["silhouette_score"] > 0.5
                else "Reasonable cluster separation" if info["evaluation_metrics"]["silhouette_score"] > 0.3
                else "Weak cluster separation"
            )
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
