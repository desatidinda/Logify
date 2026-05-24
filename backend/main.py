"""
Logify Backend - FastAPI Main Application
Backend Engineer: Geraldo Linggom (18223136)
Milestone 1-4: In Progress (May 2026)
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from typing import Dict, Any
import logging
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Import our consolidated routes
from routers import predictions_router, segmentation_router, insight_router

# Logging configuration
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Lifespan context manager untuk startup/shutdown events
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Handle startup and shutdown events"""
    # Startup
    logger.info("🚀 Starting Logify Backend Server...")
    logger.info("Environment: " + os.getenv("ENVIRONMENT", "development"))
    logger.info("✅ All services initialized")
    yield
    # Shutdown
    logger.info("🛑 Shutting down Logify Backend Server...")


# Initialize FastAPI app
app = FastAPI(
    title="Logify Backend",
    description="Inventory Management & Demand Prediction + Warehouse Segmentation + Stock Strategy API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# CORS Middleware - Allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes (using proven models)
app.include_router(predictions_router)
app.include_router(segmentation_router)
app.include_router(insight_router)


@app.get("/")
async def root() -> Dict[str, Any]:
    """Root endpoint - API overview"""
    return {
        "message": "Logify Backend API",
        "version": "1.0.0",
        "status": "running",
        "timestamp": datetime.now().isoformat(),
        "modules": {
            "demand_prediction_and_stock_strategy": {
                "info": "GET /api/predict/info",
                "single": "POST /api/predict/demand",
                "batch": "POST /api/predict/demand/batch"
            },
            "warehouse_segmentation": {
                "info": "GET /api/segment/info",
                "profiles": "GET /api/segment/profiles",
                "classify": "POST /api/segment/classify",
                "batch": "POST /api/segment/batch",
                "metrics": "GET /api/segment/metrics"
            },
            "generative_insights_with_fpgrowth": {
                "insights": "GET /api/insight",
                "market_basket": "GET /api/insight/market-basket",
                "regenerate": "POST /api/insight/regenerate",
                "status": "GET /api/insight/status"
            }
        },
        "docs": "/api/docs",
        "health": "/health"
    }


@app.get("/health")
async def health_check() -> Dict[str, Any]:
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "logify-backend",
        "timestamp": datetime.now().isoformat(),
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", 8000)),
        reload=os.getenv("ENVIRONMENT", "development") == "development",
    )
