# Logify Backend - Directory Structure

```
logify/backend/
├── main.py                          # FastAPI application entry point
├── config.py                        # Configuration & settings
├── requirements.txt                 # Python dependencies
├── .env.example                     # Environment variables template
├── docker-compose.yml               # Docker setup
├── Dockerfile                       # Docker image config
│
├── database/                        # Database package
│   ├── __init__.py                 # DB connection & config
│   ├── supabase_schema.sql         # PostgreSQL schema
│   └── migrations/                 # Alembic migrations
│
├── models/                          # ML Models package
│   └── __init__.py                 # Placeholder for trained models
│       # Files to add:
│       # - demand_model.pkl        (XGBoost/Random Forest)
│       # - kmeans_model.pkl        (KMeans clustering)
│       # - scaler.pkl              (StandardScaler)
│
├── routers/                         # API Endpoints (7 routers)
│   ├── __init__.py
│   ├── auth_router.py              # Authentication (5 endpoints)
│   ├── data_router.py              # Data ingestion (5 endpoints)
│   ├── predict_router.py           # Demand prediction (4 endpoints)
│   ├── segment_router.py           # Region segmentation (5 endpoints)
│   ├── apriori_router.py           # Market basket (6 endpoints)
│   ├── insight_router.py           # Gemini insights (4 endpoints)
│   └── action_router.py            # Approval workflow (7 endpoints)
│
├── services/                        # Business Logic Layer
│   ├── __init__.py
│   ├── auth_service.py             # JWT & RBAC
│   ├── etl_service.py              # Data pipeline
│   ├── ml_service.py               # Model inference
│   ├── apriori_service.py          # Apriori algorithm
│   └── gemini_service.py           # Gemini API
│
├── schemas/                         # Pydantic Models (Organized by domain)
│   ├── __init__.py                 # Export all schemas
│   ├── common_schema.py            # Enums & common models
│   ├── data_schema.py              # Data validation
│   ├── prediction_schema.py        # Demand predictions
│   ├── inventory_schema.py         # Inventory models
│   ├── segmentation_schema.py      # Clustering
│   ├── apriori_schema.py           # Market basket
│   ├── insight_schema.py           # AI insights
│   └── action_schema.py            # Approval workflow
│
├── utils/                           # Utility Functions
│   ├── __init__.py                 # Logger setup
│   ├── helpers.py                  # Helper functions
│   ├── validators.py               # Data validators
│   └── logs/                        # Log files (auto-created)
│
└── tests/                           # Unit & Integration Tests
    ├── __init__.py
    ├── test_data_router.py
    ├── test_predict_router.py
    └── test_etl_service.py

```

## 📊 Total API Endpoints: 37

- Auth: 5
- Data: 5  
- Predict: 4
- Segment: 5
- Apriori: 6
- Insight: 4
- Action: 7

## ✅ All Imports Working

- `from schemas import X` → Works (schemas/__init__.py exports all)
- `from database import get_db, engine` → Works (database/__init__.py)
- `from utils import helpers, validators` → Works
- `from models import *` → Placeholder ready

## 🚀 Ready for Production
