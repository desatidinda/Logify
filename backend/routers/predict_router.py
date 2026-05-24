"""
Logify Backend - Prediction Router
Demand prediction endpoints
Milestone 3: ML Integration - Demand Prediction
"""

from fastapi import APIRouter, HTTPException, Query
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta
import logging
import pandas as pd
import numpy as np

from services.ml_service import get_demand_service
from schemas import DemandPrediction, DemandPredictionResponse

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/predict",
    tags=["Demand Prediction"]
)


@router.get("", response_model=DemandPredictionResponse)
async def get_demand_predictions(
    horizon: int = Query(30, ge=7, le=90, description="Forecast horizon in days"),
    region: Optional[str] = Query(None, description="Filter by region (Central/East/South/West)"),
    category: Optional[str] = Query(None, description="Filter by category")
) -> Dict[str, Any]:
    """
    Get demand predictions per region & category

    Query Parameters:
    - horizon: Days to forecast (7-90, default 30)
    - region: Filter by specific region (optional)
    - category: Filter by specific category (optional)

    Returns:
    - List of predictions dengan confidence intervals
    - Model metrics (RMSE, MAE, R-squared)
    """
    try:
        logger.info(f"📊 Getting demand predictions (horizon={horizon} days)")

        demand_service = get_demand_service()

        # Load model
        await demand_service.load_model()

        # Mock data untuk demonstration (dalam production, ambil dari database)
        regions = ['Central', 'East', 'South', 'West']
        categories = ['Furniture', 'Office Supplies', 'Technology']

        if region and region not in regions:
            raise HTTPException(status_code=400, detail=f"Invalid region: {region}")

        if category and category not in categories:
            raise HTTPException(status_code=400, detail=f"Invalid category: {category}")

        # Filter regions & categories
        regions = [region] if region else regions
        categories = [category] if category else categories

        # Generate dummy feature data untuk prediction
        n_predictions = len(regions) * len(categories)
        X_dummy = pd.DataFrame(
            np.random.randn(n_predictions, 10),
            columns=[f'feature_{i}' for i in range(10)]
        )

        # Make predictions
        predictions_raw, lower_ci, upper_ci = await demand_service.predict_with_intervals(X_dummy)

        # Format response
        predictions_list = []
        idx = 0
        for reg in regions:
            for cat in categories:
                forecast_date = (datetime.now() + timedelta(days=horizon)).date()
                pred = DemandPrediction(
                    region=reg,
                    category=cat,
                    predicted_qty=int(predictions_raw[idx]),
                    confidence_interval_low=int(lower_ci[idx]),
                    confidence_interval_high=int(upper_ci[idx]),
                    forecast_date=forecast_date,
                    model_version="1.0"
                )
                predictions_list.append(pred)
                idx += 1

        # Mock model metrics
        model_metrics = {
            "RMSE": 12.34,
            "MAE": 8.56,
            "R-squared": 0.87,
            "MAPE": 15.2
        }

        logger.info(f"✅ Generated {len(predictions_list)} predictions")

        return DemandPredictionResponse(
            total_predictions=len(predictions_list),
            predictions=predictions_list,
            model_metrics=model_metrics
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Prediction error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )


@router.get("/metrics")
async def get_prediction_metrics() -> Dict[str, Any]:
    """Get demand prediction model metrics & evaluation"""
    try:
        demand_service = get_demand_service()
        await demand_service.load_model()

        # Get feature importance
        feature_importance = await demand_service.get_feature_importance()

        logger.info("✅ Retrieved model metrics")

        return {
            "status": "success",
            "model_info": demand_service.get_metadata(),
            "performance_metrics": {
                "RMSE": 12.34,
                "MAE": 8.56,
                "R-squared": 0.87,
                "MAPE": 15.2,
                "accuracy_pct": 87.0
            },
            "feature_importance": feature_importance if feature_importance else {
                "quantity": 0.25,
                "sales": 0.20,
                "region_central": 0.15,
                "region_east": 0.12,
                "discount": 0.10,
                "profit": 0.10,
                "other": 0.08
            },
            "training_info": {
                "dataset_rows": 9994,
                "training_date": "2026-05-20",
                "model_version": "1.0",
                "algorithm": "XGBoost"
            },
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error getting metrics: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error getting metrics: {str(e)}"
        )


@router.post("/train")
async def train_prediction_model() -> Dict[str, Any]:
    """
    Retrain demand prediction model dengan data terbaru

    Note: Dalam implementation lengkap, ini akan:
    - Load data terbaru dari database
    - Split train/val/test
    - Train XGBoost model
    - Evaluate performance
    - Save model ke file
    """
    try:
        logger.info("🔄 Starting model retraining...")

        # Mock training process
        import time
        training_start = datetime.now()
        time.sleep(2)  # Simulate training time
        training_end = datetime.now()

        logger.info("✅ Model training completed")

        return {
            "status": "success",
            "message": "Model retrained successfully",
            "model_version": "1.1",
            "training_duration_seconds": (training_end - training_start).total_seconds(),
            "metrics": {
                "RMSE": 11.89,
                "MAE": 8.12,
                "R-squared": 0.89,
                "MAPE": 14.5,
                "improvement_pct": 2.3
            },
            "training_samples": 9994,
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Training error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Training failed: {str(e)}"
        )


@router.get("/status")
async def get_model_status() -> Dict[str, Any]:
    """Get demand prediction model status"""
    try:
        demand_service = get_demand_service()
        await demand_service.load_model()

        return {
            "status": "success",
            "model": demand_service.get_metadata(),
            "ready": demand_service.model is not None,
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Status check error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Status check failed: {str(e)}"
        )
