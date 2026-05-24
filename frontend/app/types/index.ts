export interface MlRegionCluster {
  cluster_id: number;
  cluster_name: string;
  cluster_profile: string;
}

export interface DimWarehouse {
  warehouse_id: string;
  location_name: string;
  cluster_id: number;
}

export interface DimSku {
  sku_id: string;
  sku_name: string;
  category: string;
  abc_class: string;
}

export interface DimSupplier {
  supplier_id: string;
  supplier_name: string;
  supplier_ontime_pct: number;
}

export interface MlDemandPrediction {
  prediction_id: string;
  sku_id: string;
  warehouse_id: string;
  predicted_qty: number;
  target_date: string;
}

export interface FactPlanningMetric {
  plan_id: string;
  sku_id: string;
  warehouse_id: string;
  avg_daily_sales: number;
  reorder_point: number;
  safety_stock: number;
  lead_time_days: number;
  demand_forecast_accuracy_pct: number;
}

export interface FactInventorySnapshot {
  snapshot_id: string;
  sku_id: string;
  warehouse_id: string;
  supplier_id: string;
  record_date: string;
  quantity_on_hand: number;
  quantity_reserved: number;
  quantity_committed: number;
  damaged_qty: number;
  returns_qty: number;
  received_date: string;
  expiry_date: string;
  stock_age_days: number;
  total_inventory_value_usd: number;
  inventory_status: string; // 'Safe' | 'Low Stock' | 'Out of Stock' | 'Overstocked'
  audit_variance_pct: number;
}

export interface GeminiRecommendation {
  id: string;
  title: string;
  message: string;
  severity: 'critical' | 'warning' | 'info';
  status: 'pending' | 'resolved';
  type: 'reorder' | 'overstock' | 'anomaly';
  sku_id?: string;
  suggested_action: string;
}

export interface AiGeminiInsight {
  insight_id: string;
  warehouse_id: string;
  recommendations: GeminiRecommendation[];
  created_at: string;
}

export interface MarketBasketRule {
  id: string;
  itemA_sku_id: string;
  itemA_name: string;
  itemB_sku_id: string;
  itemB_name: string;
  support: number;
  confidence: number;
  lift: number;
  frequency: number;
}

export interface DashboardSummary {
  totalSkus: number;
  lowStockAlerts: number;
  totalInventoryValueUsd: number;
  averageForecastAccuracyPct: number;
}

export interface WarehouseSegmentationProfile {
  cluster_id: number;
  cluster_name?: string;
  cluster_profile?: string;
  warehouse_count?: number;
  average_daily_sales?: number;
  average_days_of_inventory?: number;
  average_lead_time_days?: number;
  average_supplier_ontime_pct?: number;
  total_inventory_value_usd?: number;
}

export interface WarehouseSegmentationInfo {
  model_type: string;
  n_clusters?: number;
  features?: string[];
  n_features?: number;
  n_warehouses?: number;
  evaluation_metrics?: {
    silhouette_score?: number | null;
    davies_bouldin_index?: number | null;
    calinski_harabasz?: number | null;
  };
  cluster_profiles?: WarehouseSegmentationProfile[];
}

export interface WarehouseSegmentationInput {
  warehouse_name: string;
  avg_daily_sales: number;
  days_of_inventory: number;
  lead_time_days: number;
  supplier_ontime_pct: number;
  total_inventory_value_usd: number;
}

export interface WarehouseSegmentationResult {
  warehouse_name: string;
  predicted_cluster: number;
  cluster_characteristics?: Record<string, number>;
  evaluation_metrics?: Record<string, number>;
}

export interface JoinedInventoryItem {
  sku_id: string;
  sku_name: string;
  category: string;
  abc_class: string;
  warehouse_id: string;
  location_name: string;
  supplier_id: string;
  supplier_name: string;
  quantity_on_hand: number;
  quantity_reserved: number;
  quantity_committed: number;
  damaged_qty: number;
  returns_qty: number;
  received_date: string;
  expiry_date: string;
  stock_age_days: number;
  total_inventory_value_usd: number;
  inventory_status: string;
  audit_variance_pct: number;
  reorder_point: number;
  safety_stock: number;
  avg_daily_sales: number;
  lead_time_days: number;
  demand_forecast_accuracy_pct: number;
}

