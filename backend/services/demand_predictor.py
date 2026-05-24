"""
Demand Prediction Service
Load and manage the trained demand prediction model
"""

import joblib
import json
import os
import pandas as pd
import numpy as np
from pathlib import Path


class DemandPredictor:
    """Service for demand prediction using the trained XGBoost model"""
    
    def __init__(self):
        self.model = None
        self.metadata = None
        self.model_path = None
        self.metadata_path = None
        self._load_model()
    
    def _load_model(self):
        """Load the trained model and metadata"""
        # Get the path to the models directory
        base_path = Path(__file__).parent.parent / "model"
        
        self.model_path = base_path / "demand_prediction_model_tuned.pkl"
        self.metadata_path = base_path / "model_metadata.json"
        
        if not self.model_path.exists():
            raise FileNotFoundError(f"Model not found at {self.model_path}")
        
        if not self.metadata_path.exists():
            raise FileNotFoundError(f"Metadata not found at {self.metadata_path}")
        
        # Load model and metadata
        self.model = joblib.load(self.model_path)
        
        with open(self.metadata_path, 'r') as f:
            self.metadata = json.load(f)
        
        print(f"✓ Model loaded successfully")
        print(f"  Model R² Score: {self.metadata['test_r2']:.4f}")
        print(f"  Model MAE: {self.metadata['test_mae']:.4f}")
    
    def get_model_info(self):
        """Return model information"""
        return {
            "model_name": "XGBoost Demand Predictor",
            "r2_score": self.metadata["test_r2"],
            "mae": self.metadata["test_mae"],
            "rmse": self.metadata["test_rmse"],
            "categorical_features": self.metadata["categorical_features"],
            "numeric_features": self.metadata["numeric_features"],
            "best_parameters": self.metadata["best_params"]
        }
    
    def predict(self, data: dict) -> dict:
        """
        Make prediction for a single inventory item
        
        Args:
            data: Dictionary with features
                Example: {
                    "Category": "Electronics",
                    "Warehouse_ID": "WH001",
                    "ABC_Class": "A",
                    "Quantity_On_Hand": 100,
                    "Safety_Stock": 50,
                    "Reorder_Point": 75,
                    "Lead_Time_Days": 5,
                    "Supplier_OnTime_Pct": 95.5,
                    "Total_Inventory_Value_USD": 5000
                }
        
        Returns:
            Dictionary with prediction and confidence
        """
        try:
            # Extract features in correct order
            categorical_features = self.metadata["categorical_features"]
            numeric_features = self.metadata["numeric_features"]
            
            # Validate input
            required_features = categorical_features + numeric_features
            missing_features = [f for f in required_features if f not in data]
            
            if missing_features:
                return {
                    "error": f"Missing features: {missing_features}",
                    "required_features": required_features
                }
            
            # Prepare data as DataFrame
            df = pd.DataFrame([{
                **{f: data[f] for f in categorical_features},
                **{f: data[f] for f in numeric_features}
            }])
            
            # Make prediction
            prediction = self.model.predict(df)[0]
            
            return {
                "predicted_avg_daily_sales": float(prediction),
                "unit": "units/day",
                "expected_error_rate": float(self.metadata["test_mae"]),
                "error_unit": "units"
            }
        
        except Exception as e:
            return {
                "error": str(e),
                "message": "Prediction failed"
            }
    
    def predict_batch(self, data_list: list) -> list:
        """
        Make predictions for multiple inventory items
        
        Args:
            data_list: List of dictionaries with features
        
        Returns:
            List of predictions
        """
        results = []
        for data in data_list:
            result = self.predict(data)
            results.append(result)
        
        return results


# Global predictor instance
_predictor = None


def get_predictor():
    """Get or initialize the global predictor instance"""
    global _predictor
    if _predictor is None:
        _predictor = DemandPredictor()
    return _predictor
