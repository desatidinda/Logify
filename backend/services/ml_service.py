"""
Logify Backend - ML Service
Model loading, inference, and predictions
Milestone 3-4: ML Integration
"""

import logging
from pathlib import Path
from typing import Dict, Any, List, Tuple, Optional
from datetime import datetime
import numpy as np
import pandas as pd
import joblib
from abc import ABC, abstractmethod

logger = logging.getLogger(__name__)


class ModelService(ABC):
    """Base class untuk ML model services"""

    @abstractmethod
    async def load_model(self):
        """Load model dari file"""
        pass

    @abstractmethod
    async def predict(self, data: pd.DataFrame) -> np.ndarray:
        """Make predictions"""
        pass


class DemandPredictionService(ModelService):
    """
    Demand Prediction Service
    Handles XGBoost/Random Forest model untuk demand forecasting
    """

    def __init__(self, models_path: str = "./models"):
        self.models_path = Path(models_path)
        self.model = None
        self.scaler = None
        self.feature_names = None
        self.model_metadata = {
            'model_name': 'demand_prediction',
            'status': 'not_loaded',
            'loaded_at': None,
            'model_version': None
        }

    async def load_model(self):
        """Load demand prediction model & scaler"""
        try:
            model_file = self.models_path / 'demand_model.pkl'
            scaler_file = self.models_path / 'scaler.pkl'

            # Check if model files exist
            if not model_file.exists():
                logger.warning(f"⚠️  Model file not found: {model_file}")
                logger.info("   Using mock model for testing")
                self.model = MockDemandModel()
                self.scaler = MockScaler()
                self.model_metadata['status'] = 'mock'
                return

            # Load model
            self.model = joblib.load(model_file)
            logger.info(f"✅ Loaded demand model from {model_file}")

            # Load scaler if exists
            if scaler_file.exists():
                self.scaler = joblib.load(scaler_file)
                logger.info(f"✅ Loaded scaler from {scaler_file}")
            else:
                logger.warning("⚠️  Scaler file not found, using mock scaler")
                self.scaler = MockScaler()

            self.model_metadata['status'] = 'loaded'
            self.model_metadata['loaded_at'] = datetime.now().isoformat()
            logger.info("✅ Demand prediction model ready")

        except Exception as e:
            logger.error(f"❌ Error loading model: {str(e)}")
            logger.info("   Using mock model for testing")
            self.model = MockDemandModel()
            self.scaler = MockScaler()
            self.model_metadata['status'] = 'mock'

    async def predict(self, X: pd.DataFrame) -> np.ndarray:
        """
        Make demand predictions
        """
        try:
            if self.model is None:
                await self.load_model()

            # Scale features if scaler available
            if self.scaler and hasattr(self.scaler, 'transform'):
                X_scaled = self.scaler.transform(X)
            else:
                X_scaled = X

            # Make predictions
            predictions = self.model.predict(X_scaled)

            return predictions

        except Exception as e:
            logger.error(f"❌ Prediction error: {str(e)}")
            raise

    async def predict_with_intervals(self, X: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        """
        Make predictions with confidence intervals
        Returns: (predictions, lower_bound, upper_bound)
        """
        try:
            predictions = await self.predict(X)

            # Calculate confidence intervals (±20% for demo)
            ci_factor = 0.2
            lower_bound = predictions * (1 - ci_factor)
            upper_bound = predictions * (1 + ci_factor)

            return predictions, lower_bound, upper_bound

        except Exception as e:
            logger.error(f"❌ Error calculating intervals: {str(e)}")
            raise

    async def get_feature_importance(self) -> Dict[str, float]:
        """Get feature importance dari model"""
        try:
            if self.model is None:
                await self.load_model()

            if hasattr(self.model, 'feature_importances_'):
                importances = self.model.feature_importances_
                # Create dummy feature names if not available
                feature_names = self.feature_names or [f'feature_{i}' for i in range(len(importances))]
                return dict(zip(feature_names, importances.tolist()))
            else:
                logger.warning("Model does not have feature_importances_")
                return {}

        except Exception as e:
            logger.error(f"❌ Error getting feature importance: {str(e)}")
            return {}

    def get_metadata(self) -> Dict[str, Any]:
        """Get model metadata"""
        return self.model_metadata


class SegmentationService(ModelService):
    """
    Region Segmentation Service
    Handles K-Means clustering model untuk region segmentation
    """

    def __init__(self, models_path: str = "./models"):
        self.models_path = Path(models_path)
        self.model = None
        self.scaler = None
        self.cluster_profiles = {
            0: {'name': 'High-Value', 'description': 'High sales, high profit regions'},
            1: {'name': 'Price-Sensitive', 'description': 'Cost-conscious markets'},
            2: {'name': 'High-Demand', 'description': 'High volume, growing regions'},
            3: {'name': 'Low-Engagement', 'description': 'Emerging or low-activity regions'}
        }
        self.model_metadata = {
            'model_name': 'segmentation',
            'status': 'not_loaded',
            'loaded_at': None,
            'n_clusters': None
        }

    async def load_model(self):
        """Load clustering model"""
        try:
            model_file = self.models_path / 'kmeans_model.pkl'

            if not model_file.exists():
                logger.warning(f"⚠️  Model file not found: {model_file}")
                logger.info("   Using mock model for testing")
                self.model = MockClusteringModel(n_clusters=4)
                self.model_metadata['status'] = 'mock'
                return

            self.model = joblib.load(model_file)
            self.model_metadata['n_clusters'] = self.model.n_clusters
            self.model_metadata['status'] = 'loaded'
            self.model_metadata['loaded_at'] = datetime.now().isoformat()
            logger.info(f"✅ Loaded clustering model with {self.model.n_clusters} clusters")

        except Exception as e:
            logger.error(f"❌ Error loading model: {str(e)}")
            logger.info("   Using mock model for testing")
            self.model = MockClusteringModel(n_clusters=4)
            self.model_metadata['status'] = 'mock'

    async def predict(self, X: pd.DataFrame) -> np.ndarray:
        """
        Assign regions to clusters
        """
        try:
            if self.model is None:
                await self.load_model()

            cluster_labels = self.model.predict(X)
            return cluster_labels

        except Exception as e:
            logger.error(f"❌ Segmentation error: {str(e)}")
            raise

    async def get_cluster_profiles(self) -> Dict[int, Dict[str, Any]]:
        """Get cluster profiles with characteristics"""
        try:
            if self.model is None:
                await self.load_model()

            n_clusters = self.model.n_clusters if hasattr(self.model, 'n_clusters') else 4

            profiles = {}
            for i in range(n_clusters):
                profile = self.cluster_profiles.get(i, {
                    'name': f'Cluster {i}',
                    'description': f'Cluster {i} characteristics'
                })
                profile['cluster_id'] = i
                profile['inertia'] = float(self.model.inertia_) if hasattr(self.model, 'inertia_') else 0
                profiles[i] = profile

            return profiles

        except Exception as e:
            logger.error(f"❌ Error getting profiles: {str(e)}")
            return self.cluster_profiles

    def get_metadata(self) -> Dict[str, Any]:
        """Get model metadata"""
        return self.model_metadata


class MockDemandModel:
    """Mock model untuk testing tanpa actual ML model"""

    def predict(self, X):
        """Return mock predictions"""
        if isinstance(X, pd.DataFrame):
            n_samples = len(X)
        else:
            n_samples = X.shape[0]
        # Return random quantities antara 10-100 units
        return np.random.randint(10, 100, size=n_samples)


class MockClusteringModel:
    """Mock clustering model untuk testing"""

    def __init__(self, n_clusters=4):
        self.n_clusters = n_clusters
        self.inertia_ = 100.0

    def predict(self, X):
        """Return mock cluster labels"""
        if isinstance(X, pd.DataFrame):
            n_samples = len(X)
        else:
            n_samples = X.shape[0]
        # Return random cluster labels
        return np.random.randint(0, self.n_clusters, size=n_samples)


class MockScaler:
    """Mock scaler untuk testing"""

    def transform(self, X):
        """Return data as-is"""
        return X

    def fit_transform(self, X):
        """Return data as-is"""
        return X


# Singleton instances
_demand_service = None
_segmentation_service = None


def get_demand_service(models_path: str = "./models") -> DemandPredictionService:
    """Get or create demand prediction service"""
    global _demand_service
    if _demand_service is None:
        _demand_service = DemandPredictionService(models_path)
    return _demand_service


def get_segmentation_service(models_path: str = "./models") -> SegmentationService:
    """Get or create segmentation service"""
    global _segmentation_service
    if _segmentation_service is None:
        _segmentation_service = SegmentationService(models_path)
    return _segmentation_service
