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


class StockStrategyRequest(BaseModel):
    """Request model for stock strategy calculation"""
    warehouse_name: str
    avg_daily_sales: float
    sales_error_margin: float  # From model error (default 2.29)
    lead_time_days: float
    current_stock: float
    category: str = "General"
    abc_class: str = "B"
    days_of_inventory: Optional[float] = None
    safety_buffer_multiplier: Optional[float] = None


class BatchStockStrategyRequest(BaseModel):
    """Request model for batch stock strategy"""
    items: List[StockStrategyRequest]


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
    Predict average daily sales demand for an inventory item
    
    Returns:
        - predicted_avg_daily_sales: Predicted average daily sales
        - unit: Unit of prediction (units/day)
        - confidence: Model confidence level
        - model_mae: Mean absolute error of the model
    """
    try:
        predictor = get_predictor()
        data = request.dict()
        result = predictor.predict(data)
        
        if "error" in result:
            raise HTTPException(status_code=400, detail=result)
        
        return result
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/demand/batch")
async def predict_demand_batch(request: BatchPredictionRequest):
    """
    Predict average daily sales for multiple inventory items
    
    Body: List of items with required features
    
    Returns:
        List of predictions for each item
    """
    try:
        predictor = get_predictor()
        data_list = [item.dict() for item in request.items]
        results = predictor.predict_batch(data_list)
        
        return {
            "count": len(results),
            "predictions": results
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/demand/scenario")
async def predict_scenario(request: PredictionRequest):
    """
    Predict demand with scenario analysis
    Returns prediction with input parameters for verification
    """
    try:
        predictor = get_predictor()
        data = request.dict()
        result = predictor.predict(data)
        
        if "error" in result:
            raise HTTPException(status_code=400, detail=result)
        
        return {
            **result,
            "input_parameters": data
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== STOCK STRATEGY ENDPOINTS =====================


@router.post("/stock-strategy")
async def calculate_stock_strategy(request: StockStrategyRequest):
    """
    Calculate comprehensive stock strategy and reorder recommendation
    
    Combines demand prediction with inventory optimization logic
    
    Returns:
        - demand_forecast: Predicted sales and error margin
        - stock_analysis: Calculated minimum stock levels and buffers
        - current_situation: Analysis of current stock vs minimum
        - recommendation: Specific action (reorder/monitor) with quantity
    """
    try:
        service = get_stock_strategy_service()
        
        result = service.calculate_stock_strategy(
            warehouse_name=request.warehouse_name,
            avg_daily_sales=request.avg_daily_sales,
            sales_error_margin=request.sales_error_margin,
            lead_time_days=request.lead_time_days,
            current_stock=request.current_stock,
            category=request.category,
            abc_class=request.abc_class,
            days_of_inventory=request.days_of_inventory,
            safety_buffer_multiplier=request.safety_buffer_multiplier
        )
        
        return result
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/stock-strategy/batch")
async def calculate_stock_strategy_batch(request: BatchStockStrategyRequest):
    """
    Calculate stock strategy for multiple items in batch
    
    Useful for:
    - Daily inventory planning across all warehouses
    - Identifying critical items requiring immediate attention
    - Generating purchase orders
    
    Returns:
        - total_items: Number of items analyzed
        - critical_count: Items needing CRITICAL attention
        - high_urgency_count: Items needing HIGH attention
        - critical_items: Items with stock < 30% of minimum
        - high_urgency_items: Items with stock 30-50% of minimum
        - all_recommendations: Complete analysis for all items
        - summary: Executive summary of actions needed
    """
    try:
        service = get_stock_strategy_service()
        
        items_data = []
        for item in request.items:
            items_data.append(item.dict())
        
        result = service.calculate_batch_strategy(items_data)
        
        return result
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/stock-strategy/with-prediction")
async def calculate_strategy_with_prediction(request: PredictionRequest):
    """
    Calculate stock strategy by first predicting demand, then analyzing inventory
    
    All-in-one endpoint: Predict demand + Calculate stock strategy
    
    Parameters same as /demand endpoint, returns both prediction and strategy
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
            days_of_inventory=None,  # Not provided in request
            safety_buffer_multiplier=None
        )
        
        return {
            "prediction": prediction,
            "strategy": strategy
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
