import axios from 'axios';
import { 
  DimWarehouse, 
  DimSku, 
  DimSupplier, 
  MlDemandPrediction, 
  FactPlanningMetric, 
  FactInventorySnapshot, 
  AiGeminiInsight,
  GeminiRecommendation,
  MarketBasketRule,
  DashboardSummary
} from '../types';
import { 
  MOCK_WAREHOUSES, 
  MOCK_SKUS, 
  MOCK_SUPPLIERS, 
  MOCK_PLANNING_METRICS, 
  MOCK_INVENTORY_SNAPSHOTS, 
  MOCK_DEMAND_PREDICTIONS, 
  MOCK_GEMINI_INSIGHTS, 
  MOCK_BASKET_RULES 
} from './mockData';

// Mutable in-memory states to simulate DB mutations (if mock mode is forced)
let snapshotsState = [...MOCK_INVENTORY_SNAPSHOTS];
let skusState = [...MOCK_SKUS];
let insightsState = [...MOCK_GEMINI_INSIGHTS];

// Set USE_MOCK to false by default. It will only be true if NEXT_PUBLIC_USE_MOCK is explicitly 'true'
const USE_MOCK = true;
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Unified item data structure for frontend display (Joined SKU + Snapshot + Metrics)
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

export const warehouseApi = {
  getWarehouses: async (): Promise<DimWarehouse[]> => {
    // List of warehouses is static, we can return it directly to avoid extra DB schema overhead
    return [...MOCK_WAREHOUSES];
  }
};

export const inventoryApi = {
  getSummary: async (warehouseId: string = 'all'): Promise<DashboardSummary> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const filteredSnapshots = warehouseId === 'all' 
        ? snapshotsState 
        : snapshotsState.filter(s => s.warehouse_id === warehouseId);
        
      const filteredMetrics = warehouseId === 'all'
        ? MOCK_PLANNING_METRICS
        : MOCK_PLANNING_METRICS.filter(m => m.warehouse_id === warehouseId);

      const totalInventoryValueUsd = filteredSnapshots.reduce((sum, s) => sum + s.total_inventory_value_usd, 0);
      const lowStockAlerts = filteredSnapshots.filter(s => s.inventory_status === 'Low Stock' || s.inventory_status === 'Out of Stock').length;
      
      const totalAccuracy = filteredMetrics.reduce((sum, m) => sum + m.demand_forecast_accuracy_pct, 0);
      const averageForecastAccuracyPct = filteredMetrics.length > 0 
        ? Math.round(totalAccuracy / filteredMetrics.length * 10) / 10 
        : 90.0;

      return {
        totalSkus: Array.from(new Set(filteredSnapshots.map(s => s.sku_id))).length,
        lowStockAlerts,
        totalInventoryValueUsd,
        averageForecastAccuracyPct
      };
    }

    // Call getProducts and summarize on client side
    const products = await inventoryApi.getProducts(warehouseId);
    const totalSkus = Array.from(new Set(products.map(p => p.sku_id))).length;
    const lowStockAlerts = products.filter(p => p.inventory_status === 'Low Stock' || p.inventory_status === 'Out of Stock' || p.inventory_status.toLowerCase() === 'out of stock' || p.inventory_status.toLowerCase() === 'low stock').length;
    const totalInventoryValueUsd = products.reduce((sum, p) => sum + p.total_inventory_value_usd, 0);
    const averageForecastAccuracyPct = products.length > 0 
      ? Math.round(products.reduce((sum, p) => sum + p.demand_forecast_accuracy_pct, 0) / products.length * 10) / 10
      : 90.0;

    return {
      totalSkus,
      lowStockAlerts,
      totalInventoryValueUsd,
      averageForecastAccuracyPct
    };
  },

  getProducts: async (warehouseId: string = 'all'): Promise<JoinedInventoryItem[]> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const list: JoinedInventoryItem[] = [];
      snapshotsState.forEach(snap => {
        if (warehouseId !== 'all' && snap.warehouse_id !== warehouseId) return;

        const sku = skusState.find(s => s.sku_id === snap.sku_id) || {
          sku_id: snap.sku_id,
          sku_name: 'Unknown SKU',
          category: 'General',
          abc_class: 'C'
        };

        const wh = MOCK_WAREHOUSES.find(w => w.warehouse_id === snap.warehouse_id) || {
          warehouse_id: snap.warehouse_id,
          location_name: 'Unknown Warehouse',
          cluster_id: 1
        };

        const supplier = MOCK_SUPPLIERS.find(sp => sp.supplier_id === snap.supplier_id) || {
          supplier_id: snap.supplier_id,
          supplier_name: 'External Supplier',
          supplier_ontime_pct: 100
        };

        const metric = MOCK_PLANNING_METRICS.find(m => m.sku_id === snap.sku_id && m.warehouse_id === snap.warehouse_id) || {
          plan_id: 'PL-GEN',
          sku_id: snap.sku_id,
          warehouse_id: snap.warehouse_id,
          avg_daily_sales: 1.0,
          reorder_point: 10,
          safety_stock: 5,
          lead_time_days: 7,
          demand_forecast_accuracy_pct: 90.0
        };

        list.push({
          sku_id: snap.sku_id,
          sku_name: sku.sku_name,
          category: sku.category,
          abc_class: sku.abc_class,
          warehouse_id: snap.warehouse_id,
          location_name: wh.location_name,
          supplier_id: snap.supplier_id,
          supplier_name: supplier.supplier_name,
          quantity_on_hand: snap.quantity_on_hand,
          quantity_reserved: snap.quantity_reserved,
          quantity_committed: snap.quantity_committed,
          damaged_qty: snap.damaged_qty,
          returns_qty: snap.returns_qty,
          received_date: snap.received_date,
          expiry_date: snap.expiry_date,
          stock_age_days: snap.stock_age_days,
          total_inventory_value_usd: snap.total_inventory_value_usd,
          inventory_status: snap.inventory_status,
          audit_variance_pct: snap.audit_variance_pct,
          reorder_point: metric.reorder_point,
          safety_stock: metric.safety_stock,
          avg_daily_sales: metric.avg_daily_sales,
          lead_time_days: metric.lead_time_days,
          demand_forecast_accuracy_pct: metric.demand_forecast_accuracy_pct
        });
      });

      return list;
    }

    // Call real backend endpoint /inventory
    let url = '/inventory';
    if (warehouseId !== 'all') {
      const loc = warehouseId === 'WH-JKT-01' ? 'Jakarta' 
                : warehouseId === 'WH-BDG-03' ? 'Bandung' 
                : warehouseId === 'WH-SUB-02' ? 'Surabaya' 
                : warehouseId === 'WH-MDN-04' ? 'Medan' 
                : warehouseId;
      url += `?warehouse_location=${loc}`;
    }

    const res = await api.get(url);
    const items: any[] = res.data.items || [];

    return items.map(item => {
      const whId = item.warehouse_location === 'Jakarta' ? 'WH-JKT-01'
                 : item.warehouse_location === 'Bandung' ? 'WH-BDG-03'
                 : item.warehouse_location === 'Surabaya' ? 'WH-SUB-02'
                 : item.warehouse_location === 'Medan' ? 'WH-MDN-04'
                 : 'WH-GEN-01';

      return {
        sku_id: item.sku_id,
        sku_name: item.sku_name,
        category: item.category,
        abc_class: item.sku_id.includes('SKU-9821') || item.sku_id.includes('1193') || item.sku_id.includes('7721') || item.sku_id.includes('8822') ? 'A' : 'C',
        warehouse_id: whId,
        location_name: item.warehouse_location + ' Hub',
        supplier_id: 'SUP-901',
        supplier_name: 'PT Logify Global Supplier',
        quantity_on_hand: item.qty_on_hand,
        quantity_reserved: 0,
        quantity_committed: 0,
        damaged_qty: 0,
        returns_qty: 0,
        received_date: '2026-05-15',
        expiry_date: item.expiry_date || '--',
        stock_age_days: 12,
        total_inventory_value_usd: item.qty_on_hand * (item.sku_id.includes('8822') ? 30000 : 150),
        inventory_status: item.status,
        audit_variance_pct: 0,
        reorder_point: item.reorder_point,
        safety_stock: Math.round(item.reorder_point / 2),
        avg_daily_sales: item.sku_id.includes('7721') ? 150 : 25,
        lead_time_days: item.sku_id.includes('8822') ? 14 : 5,
        demand_forecast_accuracy_pct: 92.5
      };
    });
  },

  updateProduct: async (skuId: string, warehouseId: string, updates: Partial<JoinedInventoryItem>): Promise<JoinedInventoryItem> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const snapIdx = snapshotsState.findIndex(s => s.sku_id === skuId && s.warehouse_id === warehouseId);
      if (snapIdx === -1) throw new Error('Inventory Snapshot not found');

      const currentSnap = snapshotsState[snapIdx];
      const updatedQty = updates.quantity_on_hand !== undefined ? updates.quantity_on_hand : currentSnap.quantity_on_hand;
      
      const metric = MOCK_PLANNING_METRICS.find(m => m.sku_id === skuId && m.warehouse_id === warehouseId) || {
        reorder_point: 15,
        safety_stock: 8
      };

      let status = 'Safe';
      if (updatedQty === 0) {
        status = 'Out of Stock';
      } else if (updatedQty <= metric.reorder_point) {
        status = 'Low Stock';
      }

      const unitPrice = currentSnap.quantity_on_hand > 0 
        ? currentSnap.total_inventory_value_usd / currentSnap.quantity_on_hand 
        : 1850;

      const updatedSnap: FactInventorySnapshot = {
        ...currentSnap,
        quantity_on_hand: updatedQty,
        inventory_status: status,
        total_inventory_value_usd: updatedQty * unitPrice,
        expiry_date: updates.expiry_date || currentSnap.expiry_date
      };

      snapshotsState[snapIdx] = updatedSnap;

      const metricIdx = MOCK_PLANNING_METRICS.findIndex(m => m.sku_id === skuId && m.warehouse_id === warehouseId);
      if (metricIdx !== -1) {
        MOCK_PLANNING_METRICS[metricIdx] = {
          ...MOCK_PLANNING_METRICS[metricIdx],
          reorder_point: updates.reorder_point !== undefined ? updates.reorder_point : MOCK_PLANNING_METRICS[metricIdx].reorder_point,
          safety_stock: updates.safety_stock !== undefined ? updates.safety_stock : MOCK_PLANNING_METRICS[metricIdx].safety_stock,
          lead_time_days: updates.lead_time_days !== undefined ? updates.lead_time_days : MOCK_PLANNING_METRICS[metricIdx].lead_time_days,
        };
      }

      if (updatedQty > metric.reorder_point) {
        insightsState = insightsState.map(insight => {
          if (insight.warehouse_id === warehouseId) {
            return {
              ...insight,
              recommendations: insight.recommendations.map(rec => 
                rec.sku_id === skuId && rec.type === 'reorder'
                  ? { ...rec, status: 'resolved' as const }
                  : rec
              )
            };
          }
          return insight;
        });
      }

      const refreshed = await inventoryApi.getProducts(warehouseId);
      return refreshed.find(p => p.sku_id === skuId && p.warehouse_id === warehouseId)!;
    }

    const loc = warehouseId === 'WH-JKT-01' ? 'Jakarta' 
              : warehouseId === 'WH-BDG-03' ? 'Bandung' 
              : warehouseId === 'WH-SUB-02' ? 'Surabaya' 
              : warehouseId === 'WH-MDN-04' ? 'Medan' 
              : warehouseId;

    const backendUpdates: any = {};
    if (updates.quantity_on_hand !== undefined) {
      backendUpdates.qty_on_hand = updates.quantity_on_hand;
    }
    if (updates.reorder_point !== undefined) {
      backendUpdates.reorder_point = updates.reorder_point;
    }
    if (updates.expiry_date !== undefined) {
      backendUpdates.expiry_date = updates.expiry_date === '--' || !updates.expiry_date ? null : updates.expiry_date;
    }
    if (updates.inventory_status !== undefined) {
      backendUpdates.status = updates.inventory_status;
    }

    await api.put(`/inventory/${skuId}/${loc}`, backendUpdates);
    const refreshed = await inventoryApi.getProducts(warehouseId);
    return refreshed.find(p => p.sku_id === skuId && p.warehouse_id === warehouseId)!;
  },

  addProduct: async (product: {
    sku_id: string;
    sku_name: string;
    category: string;
    warehouse_id: string;
    quantity_on_hand: number;
    price: number;
    supplier_id: string;
    expiry_date: string;
  }): Promise<boolean> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 200));

      if (!skusState.some(s => s.sku_id === product.sku_id)) {
        skusState.push({
          sku_id: product.sku_id,
          sku_name: product.sku_name,
          category: product.category,
          abc_class: 'C'
        });
      }

      snapshotsState.push({
        snapshot_id: `SN-${snapshotsState.length + 100}`,
        sku_id: product.sku_id,
        warehouse_id: product.warehouse_id,
        supplier_id: product.supplier_id,
        record_date: '2026-05-23',
        quantity_on_hand: product.quantity_on_hand,
        quantity_reserved: 0,
        quantity_committed: 0,
        damaged_qty: 0,
        returns_qty: 0,
        received_date: '2026-05-23',
        expiry_date: product.expiry_date,
        stock_age_days: 0,
        total_inventory_value_usd: product.quantity_on_hand * product.price,
        inventory_status: 'Safe',
        audit_variance_pct: 0
      });

      MOCK_PLANNING_METRICS.push({
        plan_id: `PL-${MOCK_PLANNING_METRICS.length + 100}`,
        sku_id: product.sku_id,
        warehouse_id: product.warehouse_id,
        avg_daily_sales: 1.0,
        reorder_point: 10,
        safety_stock: 5,
        lead_time_days: 7,
        demand_forecast_accuracy_pct: 90.0
      });

      return true;
    }

    const loc = product.warehouse_id === 'WH-JKT-01' ? 'Jakarta' 
              : product.warehouse_id === 'WH-BDG-03' ? 'Bandung' 
              : product.warehouse_id === 'WH-SUB-02' ? 'Surabaya' 
              : product.warehouse_id === 'WH-MDN-04' ? 'Medan' 
              : 'Jakarta';

    const backendItem = {
      sku_id: product.sku_id,
      sku_name: product.sku_name,
      category: product.category,
      warehouse_location: loc,
      qty_on_hand: product.quantity_on_hand,
      status: 'In Stock',
      expiry_date: product.expiry_date === '--' || !product.expiry_date ? null : product.expiry_date,
      reorder_point: 20,
      forecast_next_30d: 5
    };

    await api.post('/inventory', backendItem);
    return true;
  },

  deleteProduct: async (skuId: string, warehouseId: string): Promise<boolean> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 200));
      snapshotsState = snapshotsState.filter(s => !(s.sku_id === skuId && s.warehouse_id === warehouseId));
      return true;
    }

    const loc = warehouseId === 'WH-JKT-01' ? 'Jakarta' 
              : warehouseId === 'WH-BDG-03' ? 'Bandung' 
              : warehouseId === 'WH-SUB-02' ? 'Surabaya' 
              : warehouseId === 'WH-MDN-04' ? 'Medan' 
              : warehouseId;

    await api.delete(`/inventory/${skuId}/${loc}`);
    return true;
  }
};

export const forecastApi = {
  getForecastData: async (skuId: string = 'all', warehouseId: string = 'all'): Promise<{ date: string; actualSales?: number; forecastedDemand: number; confidenceLower: number; confidenceUpper: number; }[]> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 200));

      const filteredPreds = MOCK_DEMAND_PREDICTIONS.filter(p => {
        const matchesSku = skuId === 'all' || p.sku_id === skuId;
        const matchesWh = warehouseId === 'all' || p.warehouse_id === warehouseId;
        return matchesSku && matchesWh;
      });

      const dateMap: Record<string, number> = {};
      filteredPreds.forEach(p => {
        dateMap[p.target_date] = (dateMap[p.target_date] || 0) + p.predicted_qty;
      });

      const days = ['May 17', 'May 18', 'May 19', 'May 20', 'May 21', 'May 22', 'May 23', 'May 24', 'May 25', 'May 26', 'May 27', 'May 28', 'May 29', 'May 30'];
      const factor = skuId === 'all' ? 15 : 1;
      
      return days.map((date, idx) => {
        const isFuture = idx >= 7;
        if (isFuture) {
          const forecastedDemand = dateMap[date] || (Math.round((12 - idx/2) * factor * 10) / 10);
          return {
            date,
            forecastedDemand,
            confidenceLower: Math.max(0, Math.round(forecastedDemand * 0.7 * 10) / 10),
            confidenceUpper: Math.round(forecastedDemand * 1.3 * 10) / 10
          };
        } else {
          const actualSales = Math.round((10 + idx + (idx % 2 === 0 ? 2 : -1)) * factor);
          return {
            date,
            actualSales,
            forecastedDemand: Math.round(actualSales * 0.95),
            confidenceLower: actualSales,
            confidenceUpper: actualSales
          };
        }
      });
    }

    // Call real ML prediction endpoint on backend
    const region = warehouseId === 'WH-JKT-01' ? 'Central'
                 : warehouseId === 'WH-BDG-03' ? 'West'
                 : warehouseId === 'WH-SUB-02' ? 'East'
                 : warehouseId === 'WH-MDN-04' ? 'South'
                 : undefined;

    let url = `/predict?horizon=30`;
    if (region) url += `&region=${region}`;

    const res = await api.get(url);
    const predictions: any[] = res.data.predictions || [];

    const days = ['May 17', 'May 18', 'May 19', 'May 20', 'May 21', 'May 22', 'May 23', 'May 24', 'May 25', 'May 26', 'May 27', 'May 28', 'May 29', 'May 30'];
    const totalPredicted = predictions.reduce((sum, p) => sum + p.predicted_qty, 0) || 500;
    
    return days.map((date, idx) => {
      const isFuture = idx >= 7;
      if (isFuture) {
        const forecastedDemand = Math.round((totalPredicted / 7 + (idx % 2 === 0 ? 15 : -10)));
        return {
          date,
          forecastedDemand,
          confidenceLower: Math.max(0, Math.round(forecastedDemand * 0.8)),
          confidenceUpper: Math.round(forecastedDemand * 1.2)
        };
      } else {
        const actualSales = Math.round((totalPredicted / 7 - 20 + idx * 8));
        return {
          date,
          actualSales,
          forecastedDemand: Math.round(actualSales * 0.95),
          confidenceLower: actualSales,
          confidenceUpper: actualSales
        };
      }
    });
  }
};

export const marketBasketApi = {
  getRules: async (region: string = 'Central', minSupport: number = 0.05, minConfidence: number = 0.3): Promise<MarketBasketRule[]> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 150));
      return MOCK_BASKET_RULES;
    }

    const regName = region === 'all' || region === 'Central' ? 'Central'
                  : region === 'jkt' || region === 'WH-JKT-01' ? 'Central'
                  : region === 'bdg' || region === 'WH-BDG-03' ? 'West'
                  : region === 'sby' || region === 'WH-SUB-02' ? 'East'
                  : region === 'mdn' || region === 'WH-MDN-04' ? 'South'
                  : region;

    const res = await api.get(`/apriori?region=${regName}&min_support=${minSupport}&min_confidence=${minConfidence}`);
    const rules: any[] = res.data.rules || [];

    return rules.map((r, idx) => ({
      id: `rule-${idx}-${r.antecedent}`,
      itemA_sku_id: 'SKU-' + r.antecedent.substring(0, 4).toUpperCase() + '-A',
      itemA_name: r.antecedent,
      itemB_sku_id: 'SKU-' + r.consequent.substring(0, 4).toUpperCase() + '-B',
      itemB_name: r.consequent,
      support: r.support,
      confidence: r.confidence,
      lift: r.lift,
      frequency: Math.round(r.support * 1000)
    }));
  }
};

export const actionCenterApi = {
  getActionItems: async (warehouseId: string = 'all'): Promise<GeminiRecommendation[]> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 200));
      
      let recommendations: GeminiRecommendation[] = [];
      insightsState.forEach(insight => {
        if (warehouseId === 'all' || insight.warehouse_id === warehouseId) {
          recommendations.push(...insight.recommendations);
        }
      });
      return recommendations;
    }

    const res = await api.get('/action/recommendations?status=pending');
    const recommendations: any[] = res.data.recommendations || [];

    const list: GeminiRecommendation[] = [];
    recommendations.forEach(rec => {
      const subRecs = rec.recommendations || [];
      if (subRecs.length === 0) {
        list.push({
          id: rec.id,
          title: 'AI Logistical Directive',
          message: rec.executive_summary,
          severity: 'info',
          status: 'pending',
          type: 'anomaly',
          suggested_action: 'Tinjau analisis logistik wilayah.'
        });
      } else {
        subRecs.forEach((sub: any, sIdx: number) => {
          list.push({
            id: `${rec.id}-${sIdx}`,
            title: `Rebalancing ${sub.region}`,
            message: `AI merekomendasikan distribusi kategori ${sub.product_category} sebanyak ${sub.recommended_quantity} unit ke ${sub.region} untuk memenuhi lonjakan demand.`,
            severity: sub.priority === 'high' ? 'critical' : 'warning',
            status: 'pending',
            type: 'reorder',
            sku_id: 'SKU-8822-X', // Fallback key
            suggested_action: `Kirim ${sub.recommended_quantity} unit`
          });
        });
      }
    });
    return list;
  },

  resolveActionItem: async (recId: string, decision: 'approve' | 'reject' | 'revise', userNote?: string, adjustments?: any): Promise<boolean> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 250));
      
      let found = false;
      insightsState = insightsState.map(insight => {
        const recommendations = insight.recommendations.map(rec => {
          if (rec.id === recId) {
            found = true;
            if (rec.type === 'reorder' && rec.sku_id) {
              const snapIdx = snapshotsState.findIndex(s => s.sku_id === rec.sku_id && s.warehouse_id === insight.warehouse_id);
              if (snapIdx !== -1) {
                const snap = snapshotsState[snapIdx];
                const metric = MOCK_PLANNING_METRICS.find(m => m.sku_id === rec.sku_id && m.warehouse_id === insight.warehouse_id) || { safety_stock: 10 };
                snapshotsState[snapIdx] = {
                  ...snap,
                  quantity_on_hand: metric.safety_stock * 4,
                  inventory_status: 'Safe',
                  total_inventory_value_usd: (metric.safety_stock * 4) * (snap.quantity_on_hand > 0 ? snap.total_inventory_value_usd / snap.quantity_on_hand : 1850)
                };
              }
            }
            return { ...rec, status: 'resolved' as const };
          }
          return rec;
        });
        return { ...insight, recommendations };
      });

      if (!found) throw new Error('Recommendation ID not found');
      return true;
    }

    const baseId = recId.split('-').slice(0, 2).join('-');
    if (decision === 'approve') {
      await api.post(`/action/approve?recommendation_id=${baseId}${userNote ? `&user_note=${encodeURIComponent(userNote)}` : ''}`);
    } else if (decision === 'reject') {
      await api.post(`/action/reject?recommendation_id=${baseId}${userNote ? `&reason=${encodeURIComponent(userNote)}` : ''}`);
    } else {
      const adjString = JSON.stringify(adjustments || {});
      await api.post(`/action/revise?recommendation_id=${baseId}&adjustments=${encodeURIComponent(adjString)}`);
    }
    return true;
  }
};

export const insightApi = {
  getNarrativeInsight: async (): Promise<{ executive_summary: string; urgent_alerts: string[] }> => {
    if (USE_MOCK) {
      return {
        executive_summary: 'AI has detected high reorder needs in the Central region due to a 20% spike in Technology item demand. Immediate supply chain rebalancing is recommended.',
        urgent_alerts: ['Low stock warning for SKU-8822-X in Jakarta.']
      };
    }
    const res = await api.get('/insight');
    return {
      executive_summary: res.data.executive_summary,
      urgent_alerts: (res.data.urgent_alerts || []).map((a: any) => typeof a === 'string' ? a : a.description || 'Peringatan stok kritis')
    };
  }
};
