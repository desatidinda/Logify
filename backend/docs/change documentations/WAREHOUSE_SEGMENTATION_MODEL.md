# Warehouse Segmentation Model

## 📋 Overview

Model **K-Means Clustering** untuk segmentasi warehouse berdasarkan operational characteristics. Digunakan untuk mengidentifikasi warehouse yang memiliki profil operasional serupa agar dapat diterapkan strategi inventory management yang sama.

## ✅ Model Performance

- **Silhouette Score**: 0.XXX (higher is better)
- **Davies-Bouldin Index**: 0.XXX (lower is better)
- **Calinski-Harabasz Score**: 0.XXX (higher is better)
- **Optimal Clusters**: 3 clusters

## 🎯 Features Used

### Standardized Features
1. **Avg_Daily_Sales** - Average daily sales volume (units/day)
2. **Days_of_Inventory** - How long inventory lasts (days)
3. **Lead_Time_Days** - Supplier lead time (days)
4. **Supplier_OnTime_Pct** - Supplier on-time delivery percentage (%)
5. **Total_Inventory_Value_USD** - Total value of inventory ($)

## 🔍 Cluster Interpretation

### Cluster 0: [Cluster 0 Characteristics]
- **Profile**: [Brief description]
- **Warehouses**: [List of warehouses]
- **Key Characteristics**: [Key metrics]
- **Recommendations**: [Suggested actions]

### Cluster 1: [Cluster 1 Characteristics]
- **Profile**: [Brief description]
- **Warehouses**: [List of warehouses]
- **Key Characteristics**: [Key metrics]
- **Recommendations**: [Suggested actions]

### Cluster 2: [Cluster 2 Characteristics]
- **Profile**: [Brief description]
- **Warehouses**: [List of warehouses]
- **Key Characteristics**: [Key metrics]
- **Recommendations**: [Suggested actions]

## 🔧 Model Architecture

```
Input Features (5 features)
    ↓
StandardScaler (normalize features)
    ↓
KMeans (n_clusters=3, random_state=42)
    ↓
Cluster Assignment (0, 1, or 2)
    ↓
PCA (2 components for visualization)
```

## 📦 Files Generated

- **warehouse_segmentation_kmeans.pkl** - Trained KMeans model
- **warehouse_segmentation_scaler.pkl** - StandardScaler for feature normalization
- **warehouse_segmentation_pca.pkl** - PCA model for visualization
- **warehouse_segmentation_metadata.json** - Model metadata & evaluation metrics

## 🔗 Backend Integration

### Service Location
- File: `backend/services/warehouse_segmentation.py` (will be created)

### API Endpoints
```
GET /api/segment/info           - Get model info & cluster profiles
GET /api/segment/warehouses     - Get all warehouses with cluster assignments
POST /api/segment/classify      - Classify a new warehouse
POST /api/segment/batch         - Batch classify multiple warehouses
```

## 📝 API Usage Examples

### 1. Get Model Information
```bash
curl -X GET "http://localhost:8000/api/segment/info"
```

**Response:**
```json
{
  "model_type": "KMeans Warehouse Segmentation",
  "n_clusters": 3,
  "features": ["Avg_Daily_Sales", "Days_of_Inventory", ...],
  "silhouette_score": 0.567,
  "cluster_profiles": {
    "0": { "profile": "High Demand", "warehouses": ["WH001", "WH002"] },
    "1": { "profile": "Medium Demand", "warehouses": ["WH003"] },
    "2": { "profile": "Low Demand", "warehouses": ["WH004", "WH005"] }
  }
}
```

### 2. Classify Single Warehouse
```bash
curl -X POST "http://localhost:8000/api/segment/classify" \
  -H "Content-Type: application/json" \
  -d '{
    "warehouse_name": "WH_NEW",
    "avg_daily_sales": 120.5,
    "days_of_inventory": 45.2,
    "lead_time_days": 6,
    "supplier_ontime_pct": 94.3,
    "total_inventory_value_usd": 12000
  }'
```

**Response:**
```json
{
  "warehouse_name": "WH_NEW",
  "predicted_cluster": 0,
  "cluster_profile": "High Demand",
  "similar_warehouses": ["WH001", "WH002"],
  "recommended_strategy": "Priority for stock availability"
}
```

### 3. Batch Classify
```bash
curl -X POST "http://localhost:8000/api/segment/batch" \
  -H "Content-Type: application/json" \
  -d '{
    "warehouses": [
      { "warehouse_name": "WH_NEW1", ... },
      { "warehouse_name": "WH_NEW2", ... }
    ]
  }'
```

## 💡 Use Cases

1. **Inventory Strategy Optimization**
   - Apply same inventory policies to warehouses in same cluster
   - Reduce complexity in multi-warehouse management

2. **Supplier Relationship Management**
   - Group warehouses with similar supplier performance
   - Negotiate better terms for high-demand clusters

3. **Resource Allocation**
   - Allocate staff/resources based on cluster characteristics
   - High-turnover warehouses need more attention

4. **Capacity Planning**
   - Plan warehouse expansions based on cluster growth trends
   - Prepare for demand changes in each cluster

## 📊 Cluster Visualization

- **PCA Plot**: Shows warehouse positions in 2D space (component 1 vs component 2)
- **Heatmap**: Shows normalized cluster characteristics
- **Elbow Plot**: Shows optimal number of clusters
- **Silhouette Plot**: Shows cluster quality

## ⚠️ Important Notes

1. **Retraining**: Model should be retrained quarterly or when warehouse structure changes
2. **Data Requirements**: Need at least 2-3 months of operational data for accuracy
3. **Feature Scaling**: All input features must be scaled before prediction
4. **Stability**: Keep K=3 unless cluster quality metrics suggest otherwise

## 🚀 Future Improvements

- [ ] Add hierarchical clustering for nested segmentation
- [ ] Implement time-series analysis for cluster stability
- [ ] Add anomaly detection for outlier warehouses
- [ ] Create warehouse profiling based on product categories
- [ ] Implement dynamic re-clustering based on seasonal patterns

---

**Last Updated**: May 23, 2026
**Model Version**: 1.0 (K-Means with K=3)
