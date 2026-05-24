"""
Demand Prediction API Routes
Endpoints for getting demand predictions
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from services.demand_predictor import get_predictor
from services.stock_strategy import get_stock_strategy_service

router = APIRouter(prefix="/api/predict", tags=["predictions"])


class PredictionRequest(BaseModel):
    """Request model for single prediction"""
    Category: str
    Warehouse_ID: str
    ABC_Class: str
    Quantity_On_Hand: float
    Safety_Stock: float
    Reorder_Point: float
    Lead_Time_Days: float
    Supplier_OnTime_Pct: float
    Total_Inventory_Value_USD: float


class BatchPredictionRequest(BaseModel):
    """Request model for batch predictions"""
    items: List[PredictionRequest]


@router.get("/info")
async def get_model_info():
    """Get model information and performance metrics"""
    try:
        predictor = get_predictor()
        return predictor.get_model_info()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/demand")
async def predict_demand(request: PredictionRequest):
    """
    Predict demand AND calculate stock strategy (all-in-one)
    
    Returns both demand prediction and stock strategy analysis
    
    Response includes:
        - prediction: predicted_avg_daily_sales, error_margin, confidence
        - stock_strategy: minimum_stock_level, safety_buffer, recommendation
    """
    try:
        # First: Get demand prediction
        predictor = get_predictor()
        data = request.dict()
        prediction = predictor.predict(data)
        
        if "error" in prediction:
            raise HTTPException(status_code=400, detail=prediction)
        
        # Second: Calculate stock strategy using prediction
        strategy_service = get_stock_strategy_service()
        
        strategy = strategy_service.calculate_stock_strategy(
            warehouse_name=request.Warehouse_ID,
            avg_daily_sales=prediction["predicted_avg_daily_sales"],
            sales_error_margin=prediction["expected_error_rate"],
            lead_time_days=request.Lead_Time_Days,
            current_stock=request.Quantity_On_Hand,
            category=request.Category,
            abc_class=request.ABC_Class,
            days_of_inventory=None,
            safety_buffer_multiplier=None
        )
        
        return {
            "prediction": prediction,
            "stock_strategy": strategy
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/demand/batch")
async def predict_demand_batch(request: BatchPredictionRequest):
    """
    Predict demand AND stock strategy for multiple items (batch)
    
    Body: List of items with required features
    
    Returns:
        - total_items: Number of items analyzed
        - predictions_with_strategy: Array with prediction + stock_strategy for each item
        - critical_items: Items needing immediate attention
        - high_urgency_items: Items needing close monitoring
        - summary: Executive summary
    """
    try:
        predictor = get_predictor()
        strategy_service = get_stock_strategy_service()
        
        data_list = [item.dict() for item in request.items]
        predictions = predictor.predict_batch(data_list)
        
        # Combine with stock strategy
        results = []
        critical_items = []
        high_urgency_items = []
        
        for i, pred in enumerate(predictions):
            # Get stock strategy for this item
            item = request.items[i]
            strategy = strategy_service.calculate_stock_strategy(
                warehouse_name=item.Warehouse_ID,
                avg_daily_sales=pred["predicted_avg_daily_sales"],
                sales_error_margin=pred["expected_error_rate"],
                lead_time_days=item.Lead_Time_Days,
                current_stock=item.Quantity_On_Hand,
                category=item.Category,
                abc_class=item.ABC_Class,
                days_of_inventory=None,
                safety_buffer_multiplier=None
            )
            
            combined = {
                "prediction": pred,
                "stock_strategy": strategy
            }
            results.append(combined)
            
            # Track critical/high urgency
            urgency = strategy["recommendation"]["urgency"]
            if urgency == "CRITICAL":
                critical_items.append(combined)
            elif urgency == "HIGH":
                high_urgency_items.append(combined)
        
        return {
            "total_items": len(results),
            "critical_count": len(critical_items),
            "high_urgency_count": len(high_urgency_items),
            "predictions_with_strategy": results,
            "critical_items": critical_items,
            "high_urgency_items": high_urgency_items,
            "summary": {
                "action_required": f"{len(critical_items)} CRITICAL + {len(high_urgency_items)} HIGH urgency items"
            }
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== END OF ENDPOINTS =====================
