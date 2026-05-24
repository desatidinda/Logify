"""
Warehouse Segmentation Service
Load and manage the warehouse clustering model
"""

import joblib
import json
import os
import pandas as pd
import numpy as np
from pathlib import Path


class WarehouseSegmentationService:
    """Service for warehouse clustering and segmentation"""
    
    def __init__(self):
        self.kmeans = None
        self.scaler = None
        self.pca = None
        self.metadata = None
        self.model_path = None
        self._load_models()
    
    def _load_models(self):
        """Load all models and metadata"""
        base_path = Path(__file__).parent.parent / "model"
        
        self.model_path = base_path / "warehouse_segmentation_kmeans.pkl"
        scaler_path = base_path / "warehouse_segmentation_scaler.pkl"
        pca_path = base_path / "warehouse_segmentation_pca.pkl"
        metadata_path = base_path / "warehouse_segmentation_metadata.json"
        
        # Check all files exist
        required_files = [self.model_path, scaler_path, pca_path, metadata_path]
        for file_path in required_files:
            if not file_path.exists():
                raise FileNotFoundError(f"Model file not found: {file_path}")
        
        # Load models
        self.kmeans = joblib.load(self.model_path)
        self.scaler = joblib.load(scaler_path)
        self.pca = joblib.load(pca_path)
        
        with open(metadata_path, 'r') as f:
            self.metadata = json.load(f)
        
        print(f"✓ Warehouse Segmentation models loaded successfully")
        print(f"  Clusters: {self.metadata['n_clusters']}")
        print(f"  Features: {len(self.metadata['features'])}")
    
    def get_model_info(self):
        """Return model information and cluster profiles"""
        return {
            "model_type": self.metadata["model_type"],
            "n_clusters": self.metadata["n_clusters"],
            "features": self.metadata["features"],
            "n_warehouses": self.metadata["n_warehouses"],
            "evaluation_metrics": self.metadata["evaluation_metrics"],
            "cluster_sizes": self.metadata["cluster_sizes"]
        }
    
    def get_cluster_profiles(self):
        """Get characteristic profiles for each cluster"""
        profiles = {}
        
        for cluster_id in range(self.metadata["n_clusters"]):
            cluster_id_str = str(cluster_id)
            characteristics = self.metadata["cluster_characteristics"]
            
            profile = {
                "cluster_id": cluster_id,
                "size": self.metadata["cluster_sizes"][cluster_id_str],
                "characteristics": {
                    feature: characteristics.get(feature, {}).get(cluster_id_str, 0)
                    for feature in self.metadata["features"]
                }
            }
            
            profiles[cluster_id_str] = profile
        
        return profiles
    
    def classify_warehouse(self, data: dict) -> dict:
        """
        Classify a warehouse into a cluster
        
        Args:
            data: Dictionary with warehouse features
            Example: {
                "warehouse_name": "WH_NEW",
                "avg_daily_sales": 120.5,
                "days_of_inventory": 45.2,
                "lead_time_days": 6,
                "supplier_ontime_pct": 94.3,
                "total_inventory_value_usd": 12000
            }
        
        Returns:
            Dictionary with cluster assignment and profile
        """
        try:
            # Extract warehouse name
            warehouse_name = data.pop("warehouse_name", "Unknown")
            
            # Map input keys to feature names
            feature_mapping = {
                "avg_daily_sales": "Avg_Daily_Sales",
                "days_of_inventory": "Days_of_Inventory",
                "lead_time_days": "Lead_Time_Days",
                "supplier_ontime_pct": "Supplier_OnTime_Pct",
                "total_inventory_value_usd": "Total_Inventory_Value_USD"
            }
            
            # Validate input
            required_features = list(feature_mapping.keys())
            missing_features = [f for f in required_features if f not in data]
            
            if missing_features:
                return {
                    "error": f"Missing features: {missing_features}",
                    "required_features": required_features
                }
            
            # Prepare data
            feature_values = [
                data[feature_mapping_key]
                for feature_mapping_key in required_features
            ]
            
            # Normalize and classify
            X_scaled = self.scaler.transform([feature_values])
            cluster_id = int(self.kmeans.predict(X_scaled)[0])
            
            # Get cluster characteristics
            characteristics = self.metadata["cluster_characteristics"]
            cluster_chars = {
                feature: float(characteristics.get(feature, {}).get(str(cluster_id), 0))
                for feature in self.metadata["features"]
            }
            
            return {
                "warehouse_name": warehouse_name,
                "predicted_cluster": cluster_id,
                "cluster_characteristics": cluster_chars,
                "evaluation_metrics": self.metadata["evaluation_metrics"]
            }
        
        except Exception as e:
            return {
                "error": str(e),
                "message": "Classification failed"
            }
    
    def classify_batch(self, data_list: list) -> list:
        """
        Classify multiple warehouses
        
        Args:
            data_list: List of warehouse data dictionaries
        
        Returns:
            List of cluster assignments
        """
        results = []
        for data in data_list:
            result = self.classify_warehouse(data.copy())
            results.append(result)
        
        return results
    
    def get_pca_visualization_data(self):
        """Get PCA components for visualization"""
        return {
            "explained_variance": list(self.pca.explained_variance_ratio_),
            "total_variance": float(self.pca.explained_variance_ratio_.sum())
        }


# Global service instance
_service = None


def get_segmentation_service():
    """Get or initialize the global segmentation service"""
    global _service
    if _service is None:
        _service = WarehouseSegmentationService()
    return _service
