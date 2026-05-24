# Services package
# Core ML Services (proven, tested models)
from .demand_predictor import DemandPredictor
from .warehouse_segmentation import WarehouseSegmentationService
from .stock_strategy import StockStrategyService, get_stock_strategy_service

# Team member services (optional - graceful fallback if not available)
try:
    from .auth_service import get_auth_service
    from .etl_service import get_etl_service
    from .ml_service import get_demand_service, get_segmentation_service
    from .apriori_service import get_apriori_service
    from .gemini_service import get_gemini_service
    from .fpgrowth_service import get_fpgrowth_service
    __all__ = [
        'DemandPredictor', 'WarehouseSegmentationService', 'StockStrategyService', 'get_stock_strategy_service',
        'get_auth_service', 'get_etl_service', 'get_demand_service', 'get_segmentation_service',
        'get_apriori_service', 'get_gemini_service', 'get_fpgrowth_service'
    ]
except ImportError as e:
    # If team member services not available, just export core services
    print(f"⚠️  Warning: Optional services not available: {e}")
    __all__ = ['DemandPredictor', 'WarehouseSegmentationService', 'StockStrategyService', 'get_stock_strategy_service']
