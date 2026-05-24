# Logify Backend - Integrated ML Models

## 📋 Overview

Backend telah terintegrasi dengan **3 fitur utama**:
1. **Demand Prediction**: XGBoost untuk prediksi permintaan barang
2. **Warehouse Segmentation**: K-Means untuk segmentasi warehouse berdasarkan operational profile
3. **Stock Strategy**: Intelligent inventory optimization recommendations

Sistem ini menyediakan REST API endpoints untuk semua fitur dengan kombinasi model prediksi dan business logic.

## ✅ Models Performance

### 1. Demand Prediction Model
- **R² Score**: 0.967 
- **MAE**: 2.29 units/day
- **RMSE**: 3.79 units/day
- **Algorithm**: XGBoost Regressor

### 2. Warehouse Segmentation Model
- **Algorithm**: K-Means Clustering (K=3)
- **Silhouette Score**: 0.XXX
- **Davies-Bouldin Index**: 0.XXX
- **Number of Features**: 5

## 🚀 Setup Instructions

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

**Requiall models are in `backend/model/`:
```
backend/model/
├── demand_prediction_model_tuned.pkl           (Demand model)
├── demand_prediction_model_improved.pkl        (Demand backup)
├── demand_prediction_model_metadata.json       (Demand metadata)
├── warehouse_segmentation_kmeans.pkl           (Segmentation model)
├── warehouse_segmentation_scaler.pkl           (Feature scaler)
├── warehouse_segmentation_pca.pkl              (PCA for visualization)
└── warehouse_segmentation_metadata.json        (Segmentation metadata)


### 3. Start Backend Server

```bash
python -m uvicorn main:app --reload --port 8000
```s (Optional)

```bash
# Test Demand Prediction API
python test_prediction_api.py

# Test Warehouse Segmentation API
python test_segmenta
### 4. Test API (Optional)

```bash
python test_prediction_api.py
---

## 📡 API Endpoints

### Demand Prediction

Atau buka Swagger UI: `http://localhost:8000/docs`

## 📡 API Endpoints

### 1. Get Model Information
```
GET /api/predict/info
```

**Response:**
```json
{
  "model_name": "XGBoost Demand Predictor",
  "r2_score": 0.967,
  "mae": 2.29,
  "categorical_features": ["Category", "Warehouse_ID", "ABC_Class"],
  "numeric_features": ["Quantity_On_Hand", "Safety_Stock", ...]
}
```

### 2. Single Prediction
```
POST /api/predict/demand
```

**Request Body:**
```json
{
  "Category": "Electronics",
  "Warehouse_ID": "WH001",
  "ABC_Class": "A",
  "Quantity_On_Hand": 150,
  "Safety_Stock": 50,
  "Reorder_Point": 75,
  "Lead_Time_Days": 5,
  "Supplier_OnTime_Pct": 95.5,
  "Total_Inventory_Value_USD": 5000
}
```

**Response:**
```json
{
  "predicted_avg_daily_sales": 87.34,
  "unit": "units/day",
  "expected_error_rate": 2.29,
  "error_unit": "units"
}
```

**Penjelasan:**
- `predicted_avg_daily_sales`: Prediksi permintaan rata-rata harian
- `expected_error_rate`: Error rate ± 2.29 units (Mean Absolute Error)
- Artinya prediksi bisa menyimpang ±2.29 units dari nilai sebenarnya

### 3. Batch Prediction
```
POST /api/predict/demand/batch
```

**Request Body:**
```json
{
  "items": [
    { /* item 1 */ },
    { /* item 2 */ }
  ]
}
```

**Response:**
```json
{
  "count": 2,
  "predictions": [
    { "predicted_avg_daily_sales": 87.34, ... },
    { "predicted_avg_daily_sales": 120.56, ... }
  ]
}
```
---

### Warehouse Segmentation Endpoints

#### 1. Get Segmentation Information
```
GET /api/segment/info
```

Returns model info and cluster profiles.

#### 2. Get Cluster Profiles
```
GET /api/segment/profiles
```

Returns detailed characteristics of each cluster.

#### 3. Get Model Metrics
```
GET /api/segment/metrics
```

Returns evaluation metrics and interpretation.

#### 4. Classify Single Warehouse
```
POST /api/segment/classify
```

**Request Body:**
```json
{
  "warehouse_name": "WH001",
  "avg_daily_sales": 95.5,
  "days_of_inventory": 42.3,
  "lead_time_days": 5.5,
  "supplier_ontime_pct": 96.2,
  "total_inventory_value_usd": 6500
}
```

**Response:**
```json
{
  "warehouse_name": "WH001",
  "predicted_cluster": 0,
  "cluster_characteristics": {
    "Avg_Daily_Sales": 92.3,
    "Days_of_Inventory": 44.1,
    ...
  },
  "evaluation_metrics": {
    "silhouette_score": 0.567,
    "davies_bouldin_index": 0.456,
    "calinski_harabasz": 23.45
  }
}
```

#### 5. Batch Warehouse Classification
```
POST /api/segment/batch
```

**Request Body:**
```json
{
  "warehouses": [
    {
      "warehouse_name": "WH_NEW_001",
      "avg_daily_sales": 110.0,
      ...
    },
    {
      "warehouse_name": "WH_NEW_002",
      ...
    }
  ]
}
```

**Response:**
```json
{
  "total": 2,
  "successful": 2,
  "errors": 0,
  "results": [...]
}
```

---

## 📝 Required Features (by Model)

### Warehouse Segmentation Features
- `warehouse_name`: Warehouse identifier (string)
- `avg_daily_sales`: Average daily sales (float)
- `days_of_inventory`: Days of inventory on hand (float)
- `lead_time_days`: Supplier lead time (float)
- `supplier_ontime_pct`: On-time delivery percentage (float)
- `total_inventory_value_usd`: Total inventory value (float)

---

## 🔗 Frontend Integration Example

### TypeScript/React
### 4. Scenario Analysis
```
POST /api/predict/demand/scenario
```

Same as single prediction, but returns with input parameters for verification.

## 📝 Required Features (Input)

### Categorical Features
- `Category`: Product category (string)
- `Warehouse_ID`: Warehouse identifier (string)
- `ABC_Class`: ABC classification - A/B/C (string)

### Numeric Features
- `Quantity_On_Hand`: Current stock quantity (float)
- `Safety_Stock`: Safety stock level (float)
- `Reorder_Point`: Reorder trigger point (float)
- `Lead_Time_Days`: Supplier lead time in days (float)
- `Supplier_OnTime_Pct`: On-time delivery percentage (float)
- `Total_Inventory_Value_USD`: Total value in USD (float)

## 🔗 Frontend Integration

### Example JavaScript/TypeScript

```typescript
// Get prediction
async function predictDemand(itemData) {
  const response = await fetch('http://localhost:8000/api/predict/demand', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(itemData)
  });
  
  const result = await response.json();
  return result.predicted_avg_daily_sales;
}

// Get model info
async function getModelInfo() {
  const response = await fetch('http://localhost:8000/api/predict/info');
  return response.json();
}
```

## 📊 Model Architecture

```
Input Features (9)
    ↓
OneHotEncoder (Categorical) → StandardScaler (Numeric)
    ↓
XGBoost Regressor (tuned parameters)
    ↓
Predicted Avg Daily Sales (units/day)
```

---

## 🏦 Stock Strategy Service

### Overview

Stock Strategy Service menggunakan demand predictions untuk menghitung inventory optimization recommendations. Ini menggabungkan:
- Demand predictions (dari XGBoost)
- Lead time considerations
- Safety stock calculations
- Product category adjustments

### Endpoints

#### 1. Single Stock Strategy
```
POST /api/predict/stock-strategy
```

**Request:**
```json
{
  "warehouse_name": "WHDPS",
  "avg_daily_sales": 34.99,
  "sales_error_margin": 2.29,
  "lead_time_days": 14,
  "current_stock": 314,
  "category": "Fresh Produce",
  "abc_class": "C",
  "days_of_inventory": 8.97
}
```

**Response:**
```json
{
  "warehouse_name": "WHDPS",
  "demand_forecast": {
    "avg_daily_sales": 34.99,
    "error_margin": 2.29
  },
  "stock_analysis": {
    "units_needed_for_leadtime": 489.86,
    "safety_buffer_units": 13.27,
    "minimum_stock_level": 503.13
  },
  "current_situation": {
    "current_stock": 314,
    "stock_adequacy_ratio": 0.62,
    "status": "LOW"
  },
  "recommendation": {
    "action": "REORDER_NOW",
    "order_quantity": 189.0,
    "urgency": "MEDIUM",
    "reason": "Current stock is 62% of minimum required level"
  }
}
```

#### 2. Stock Strategy with Prediction (All-in-One)
```
POST /api/predict/stock-strategy/with-prediction
```

Combines demand prediction + stock strategy in single call. Request is same as `/api/predict/demand`.

#### 3. Batch Stock Strategy
```
POST /api/predict/stock-strategy/batch
```

Process multiple warehouses/items in single request. Returns summary of critical items and detailed recommendations.

### Safety Multiplier Logic

Safety buffer = Sales Error Margin × √(Lead Time Days) × Multiplier

**Multiplier factors:**
- **ABC Classification**: A (1.8×) → B (1.5×) → C (1.2×)
- **Category Adjustments**:
  - Perishables (Dairy, Fresh, Meat): +30%
  - Semi-Perishables (Frozen, Bakery): +10-20%
  - Long Shelf-life (Beverages, Pantry): -10%

**Example:**
```
Class A Dairy:  1.8 × 1.3 = 2.34 (highest protection)
Class B Pantry: 1.5 × 0.9 = 1.35 (moderate)
Class C Bev:    1.2 × 0.9 = 1.08 (minimal)
```

### Urgency Levels

| Urgency | Stock Ratio | Action |
|---------|-------------|--------|
| CRITICAL | < 30% | Reorder immediately (expedite) |
| HIGH | 30-50% | Reorder today |
| MEDIUM | 50-70% | Reorder within 2-3 days |
| LOW | > 70% | Monitor, no action needed |

---

## ⚠️ Important Notes

1. **Model Loading**: Model dimuat saat pertama kali endpoint diakses
2. **Caching**: Model di-cache dalam memory untuk performance
3. **Error Handling**: Missing features akan mengembalikan error message
4. **Batch Size**: Untuk batch predictions, tidak ada limit jumlah items
5. **Stock Strategy**: Requires both demand prediction + inventory data for accurate recommendations

## 🐛 Troubleshooting

### Model Not Found
```
FileNotFoundError: Model not found at ...
```
**Solution**: Pastikan files ada di `backend/model/`

### Port Already in Use
```
OSError: [Errno 48] Address already in use
```
**Solution**: 
```bash
# Use different port
python -m uvicorn main:app --port 8001
```

### CORS Issues
CORS sudah enabled untuk semua origins. Jika masih ada issue, update `main.py`:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Specify frontend URL
    ...
)
```

## 📚 Additional Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [XGBoost Documentation](https://xgboost.readthedocs.io/)
- [Scikit-learn Pipelines](https://scikit-learn.org/stable/modules/compose.html)

---

**Last Updated**: May 23, 2026
**Model Version**: 1.0 (Tuned XGBoost)
