import { 
  MlRegionCluster, 
  DimWarehouse, 
  DimSku, 
  DimSupplier, 
  MlDemandPrediction, 
  FactPlanningMetric, 
  FactInventorySnapshot, 
  AiGeminiInsight,
  MarketBasketRule
} from '../types';

export const MOCK_CLUSTERS: MlRegionCluster[] = [
  { 
    cluster_id: 1, 
    cluster_name: 'Cluster Alpha (High-Value)', 
    cluster_profile: 'Maintain premium service levels and prioritize rapid air-freight logistics for these high-margin corridors.' 
  },
  { 
    cluster_id: 2, 
    cluster_name: 'Cluster Beta (Price-Sensitive)', 
    cluster_profile: 'Optimize for volume-based discounts and lean ocean-freight options to preserve competitive pricing.' 
  },
  { 
    cluster_id: 3, 
    cluster_name: 'Cluster Gamma (High-Demand)', 
    cluster_profile: 'Implement automated sorting and high-frequency hub transfers to manage the sheer volume of daily transactions.' 
  },
  { 
    cluster_id: 4, 
    cluster_name: 'Cluster Delta (Low-Engagement)', 
    cluster_profile: 'Re-evaluate logistics partnerships or pivot marketing focus to under-served niche industrial sectors.' 
  }
];

export const MOCK_WAREHOUSES: DimWarehouse[] = [
  { warehouse_id: 'JKT-CTR', location_name: 'Jakarta Central Hub', cluster_id: 1 },
  { warehouse_id: 'BDG-HUB', location_name: 'Bandung Hub', cluster_id: 2 },
  { warehouse_id: 'SBY-PRT', location_name: 'Surabaya Port Depot', cluster_id: 3 },
  { warehouse_id: 'MDN-WH', location_name: 'Medan Warehouse', cluster_id: 4 }
];

export const MOCK_SKUS: DimSku[] = [
  { sku_id: 'JKT-EL-001', sku_name: 'Logitech MX Keys Keyboard', category: 'Elektronik', abc_class: 'A' },
  { sku_id: 'BDG-CL-042', sku_name: 'Cotton Polo Shirt Premium', category: 'Pakaian', abc_class: 'B' },
  { sku_id: 'SBY-FD-901', sku_name: 'Premium Arabica Coffee Beans', category: 'F&B', abc_class: 'A' },
  { sku_id: 'MDN-HM-221', sku_name: 'Ergonomic Wooden Desk Study', category: 'Home Decor', abc_class: 'B' },
  { sku_id: 'JKT-EL-090', sku_name: 'Anker PowerExpand USB-C Hub', category: 'Elektronik', abc_class: 'A' },
];

export const MOCK_SUPPLIERS: DimSupplier[] = [
  { supplier_id: 'SUP-ELEC', supplier_name: 'Mega Electronics Indonesia', supplier_ontime_pct: 95.8 },
  { supplier_id: 'SUP-TEX', supplier_name: 'Tekstil Bandung Utama', supplier_ontime_pct: 92.4 },
  { supplier_id: 'SUP-AGRO', supplier_name: 'Agro Makmur F&B', supplier_ontime_pct: 94.0 },
  { supplier_id: 'SUP-FURN', supplier_name: 'Furnitur Medan Jaya', supplier_ontime_pct: 89.5 }
];

export const MOCK_PLANNING_METRICS: FactPlanningMetric[] = [
  { plan_id: 'PL-001', sku_id: 'JKT-EL-001', warehouse_id: 'JKT-CTR', avg_daily_sales: 3.5, reorder_point: 20, safety_stock: 10, lead_time_days: 5, demand_forecast_accuracy_pct: 88.5 },
  { plan_id: 'PL-002', sku_id: 'BDG-CL-042', warehouse_id: 'BDG-HUB', avg_daily_sales: 15.0, reorder_point: 200, safety_stock: 100, lead_time_days: 7, demand_forecast_accuracy_pct: 82.0 },
  { plan_id: 'PL-003', sku_id: 'SBY-FD-901', warehouse_id: 'SBY-PRT', avg_daily_sales: 8.5, reorder_point: 100, safety_stock: 50, lead_time_days: 6, demand_forecast_accuracy_pct: 85.6 },
  { plan_id: 'PL-004', sku_id: 'MDN-HM-221', warehouse_id: 'MDN-WH', avg_daily_sales: 2.1, reorder_point: 30, safety_stock: 15, lead_time_days: 10, demand_forecast_accuracy_pct: 81.2 },
  { plan_id: 'PL-005', sku_id: 'JKT-EL-090', warehouse_id: 'JKT-CTR', avg_daily_sales: 2.8, reorder_point: 15, safety_stock: 8, lead_time_days: 5, demand_forecast_accuracy_pct: 89.7 }
];

export const MOCK_INVENTORY_SNAPSHOTS: FactInventorySnapshot[] = [
  {
    snapshot_id: 'SN-001',
    sku_id: 'JKT-EL-001',
    warehouse_id: 'JKT-CTR',
    supplier_id: 'SUP-ELEC',
    record_date: '2026-05-24',
    quantity_on_hand: 42, 
    quantity_reserved: 2,
    quantity_committed: 8,
    damaged_qty: 0,
    returns_qty: 1,
    received_date: '2026-05-15',
    expiry_date: '2029-05-15',
    stock_age_days: 9,
    total_inventory_value_usd: 7770,
    inventory_status: 'Low Stock', // Critical in UI table
    audit_variance_pct: 0.0
  },
  {
    snapshot_id: 'SN-002',
    sku_id: 'BDG-CL-042',
    warehouse_id: 'BDG-HUB',
    supplier_id: 'SUP-TEX',
    record_date: '2026-05-24',
    quantity_on_hand: 890, 
    quantity_reserved: 20,
    quantity_committed: 50,
    damaged_qty: 2,
    returns_qty: 4,
    received_date: '2026-05-10',
    expiry_date: '2031-05-10',
    stock_age_days: 14,
    total_inventory_value_usd: 17800,
    inventory_status: 'Overstocked',
    audit_variance_pct: 0.1
  },
  {
    snapshot_id: 'SN-003',
    sku_id: 'SBY-FD-901',
    warehouse_id: 'SBY-PRT',
    supplier_id: 'SUP-AGRO',
    record_date: '2026-05-24',
    quantity_on_hand: 450, 
    quantity_reserved: 10,
    quantity_committed: 30,
    damaged_qty: 0,
    returns_qty: 0,
    received_date: '2026-05-18',
    expiry_date: '2027-11-18',
    stock_age_days: 6,
    total_inventory_value_usd: 5400,
    inventory_status: 'Safe', // Optimal in UI table
    audit_variance_pct: 0.0
  },
  {
    snapshot_id: 'SN-004',
    sku_id: 'MDN-HM-221',
    warehouse_id: 'MDN-WH',
    supplier_id: 'SUP-FURN',
    record_date: '2026-05-24',
    quantity_on_hand: 120, 
    quantity_reserved: 5,
    quantity_committed: 15,
    damaged_qty: 1,
    returns_qty: 1,
    received_date: '2026-04-20',
    expiry_date: '2036-04-20',
    stock_age_days: 34,
    total_inventory_value_usd: 16800,
    inventory_status: 'Safe', // Optimal in UI table
    audit_variance_pct: -0.2
  },
  {
    snapshot_id: 'SN-005',
    sku_id: 'JKT-EL-090',
    warehouse_id: 'JKT-CTR',
    supplier_id: 'SUP-ELEC',
    record_date: '2026-05-24',
    quantity_on_hand: 12, 
    quantity_reserved: 0,
    quantity_committed: 4,
    damaged_qty: 0,
    returns_qty: 0,
    received_date: '2026-05-01',
    expiry_date: '2031-05-01',
    stock_age_days: 23,
    total_inventory_value_usd: 900,
    inventory_status: 'Out of Stock',
    audit_variance_pct: 0.0
  }
];

export const MOCK_DEMAND_PREDICTIONS: MlDemandPrediction[] = [
  // Predictions matching week format or timeline for Jakarta
  { prediction_id: 'PR-001', sku_id: 'JKT-EL-001', warehouse_id: 'JKT-CTR', predicted_qty: 120, target_date: 'Minggu 1' },
  { prediction_id: 'PR-002', sku_id: 'JKT-EL-001', warehouse_id: 'JKT-CTR', predicted_qty: 110, target_date: 'Minggu 2' },
  { prediction_id: 'PR-003', sku_id: 'JKT-EL-001', warehouse_id: 'JKT-CTR', predicted_qty: 150, target_date: 'Minggu 3' },
  { prediction_id: 'PR-004', sku_id: 'JKT-EL-001', warehouse_id: 'JKT-CTR', predicted_qty: 135, target_date: 'Minggu 4' },
  
  // Bandung
  { prediction_id: 'PR-011', sku_id: 'BDG-CL-042', warehouse_id: 'BDG-HUB', predicted_qty: 90, target_date: 'Minggu 1' },
  { prediction_id: 'PR-012', sku_id: 'BDG-CL-042', warehouse_id: 'BDG-HUB', predicted_qty: 85, target_date: 'Minggu 2' },
  { prediction_id: 'PR-013', sku_id: 'BDG-CL-042', warehouse_id: 'BDG-HUB', predicted_qty: 110, target_date: 'Minggu 3' },
  { prediction_id: 'PR-014', sku_id: 'BDG-CL-042', warehouse_id: 'BDG-HUB', predicted_qty: 95, target_date: 'Minggu 4' },

  // Surabaya
  { prediction_id: 'PR-021', sku_id: 'SBY-FD-901', warehouse_id: 'SBY-PRT', predicted_qty: 140, target_date: 'Minggu 1' },
  { prediction_id: 'PR-022', sku_id: 'SBY-FD-901', warehouse_id: 'SBY-PRT', predicted_qty: 135, target_date: 'Minggu 2' },
  { prediction_id: 'PR-023', sku_id: 'SBY-FD-901', warehouse_id: 'SBY-PRT', predicted_qty: 130, target_date: 'Minggu 3' },
  { prediction_id: 'PR-024', sku_id: 'SBY-FD-901', warehouse_id: 'SBY-PRT', predicted_qty: 148, target_date: 'Minggu 4' },

  // Medan
  { prediction_id: 'PR-031', sku_id: 'MDN-HM-221', warehouse_id: 'MDN-WH', predicted_qty: 60, target_date: 'Minggu 1' },
  { prediction_id: 'PR-032', sku_id: 'MDN-HM-221', warehouse_id: 'MDN-WH', predicted_qty: 65, target_date: 'Minggu 2' },
  { prediction_id: 'PR-033', sku_id: 'MDN-HM-221', warehouse_id: 'MDN-WH', predicted_qty: 55, target_date: 'Minggu 3' },
  { prediction_id: 'PR-034', sku_id: 'MDN-HM-221', warehouse_id: 'MDN-WH', predicted_qty: 70, target_date: 'Minggu 4' }
];

export const MOCK_GEMINI_INSIGHTS: AiGeminiInsight[] = [
  {
    insight_id: 'INS-001',
    warehouse_id: 'all',
    created_at: '2026-05-24T10:00:00Z',
    recommendations: [
      {
        id: 'rec1',
        title: 'STOK KRITIS',
        message: 'Reduksi stok di Jakarta Warehouse diprediksi terjadi dalam 48 jam. Segera restock SKU #4421.',
        severity: 'critical',
        status: 'pending',
        type: 'reorder',
        sku_id: 'JKT-EL-001',
        suggested_action: 'Segera restock SKU #4421'
      },
      {
        id: 'rec2',
        title: 'OPTIMASI RUTE',
        message: 'Penggabungan pengiriman Bandung-Medan dapat menghemat biaya logistik sebesar 12%.',
        severity: 'warning',
        status: 'pending',
        type: 'anomaly',
        sku_id: 'BDG-CL-042',
        suggested_action: 'Konsolidasikan rute Bandung-Medan'
      },
      {
        id: 'rec3',
        title: 'ANOMALI DETEKSI',
        message: 'Ada kenaikan permintaan tidak wajar untuk kategori Elektronik di wilayah Surabaya.',
        severity: 'info',
        status: 'pending',
        type: 'overstock',
        sku_id: 'JKT-EL-090',
        suggested_action: 'Tinjau volume order Surabaya'
      }
    ]
  }
];

export const MOCK_BASKET_RULES: MarketBasketRule[] = [
  { id: 'r1', itemA_sku_id: 'JKT-EL-001', itemA_name: 'Logitech MX Keys Keyboard', itemB_sku_id: 'JKT-EL-090', itemB_name: 'Anker PowerExpand USB-C Hub', support: 0.18, confidence: 0.82, lift: 2.9, frequency: 154 }
];
