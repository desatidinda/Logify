# Routers package - Consolidated API Routes
# Using proven user models (predictions.py & segmentation.py)
from .predictions_router import router as predictions_router
from .segmentation_router import router as segmentation_router
from .insight_router import router as insight_router

__all__ = ['predictions_router', 'segmentation_router', 'insight_router']
