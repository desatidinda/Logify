# Routers package
from .auth_router import router as auth_router
from .data_router import router as data_router
from .predict_router import router as predict_router
from .segment_router import router as segment_router
from .apriori_router import router as apriori_router
from .insight_router import router as insight_router
from .action_router import router as action_router

__all__ = ['auth_router', 'data_router', 'predict_router', 'segment_router', 'apriori_router', 'insight_router', 'action_router']
