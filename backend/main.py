from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.predictions import router as predictions_router
from routes.segmentation import router as segmentation_router

app = FastAPI(
    title="Logify Backend",
    description="Inventory Management & Demand Prediction + Warehouse Segmentation API",
    version="1.0.0"
)

# allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(predictions_router)
app.include_router(segmentation_router)

@app.get("/")
def root():
    return {
        "message": "Logify backend running",
        "version": "1.0.0",
        "modules": {
            "demand_prediction": {
                "info": "GET /api/predict/info",
                "single": "POST /api/predict/demand",
                "batch": "POST /api/predict/demand/batch",
                "scenario": "POST /api/predict/demand/scenario"
            },
            "warehouse_segmentation": {
                "info": "GET /api/segment/info",
                "profiles": "GET /api/segment/profiles",
                "classify": "POST /api/segment/classify",
                "batch": "POST /api/segment/batch",
                "metrics": "GET /api/segment/metrics"
            }
        }
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}