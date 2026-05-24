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
  DashboardSummary,
  WarehouseSegmentationInfo,
  WarehouseSegmentationInput,
  WarehouseSegmentationResult,
  WarehouseSegmentationProfile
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

// Disable mock mode for the dashboard flow so it always reflects backend data.
const USE_MOCK = false;
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const backendApi = axios.create({
  baseURL: BACKEND_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface DemandPredictionInput {
  Category: string;
  Warehouse_ID: string;
  ABC_Class: string;
  Quantity_On_Hand: number;
  Safety_Stock: number;
  Reorder_Point: number;
  Lead_Time_Days: number;
  Supplier_OnTime_Pct: number;
  Total_Inventory_Value_USD: number;
}

export interface DemandPredictionResponse {
  prediction: {
    predicted_avg_daily_sales: number;
    unit: string;
    expected_error_rate: number;
    error_unit: string;
  };
  stock_strategy: {
    warehouse_name: string;
    sku_info: {
      category: string;
      abc_class: string;
    };
    demand_forecast: {
      avg_daily_sales: number;
      error_margin: number;
      error_unit: string;
      confidence_level: string;
    };
    stock_analysis: {
      lead_time_days: number;
      units_needed_for_leadtime: number;
      accumulated_error: number;
      safety_buffer_multiplier: number;
      safety_buffer_units: number;
      minimum_stock_level: number;
      daily_consumption: number;
    };
    current_situation: {
      current_stock: number;
      days_of_inventory: number | string;
      stock_adequacy_ratio: number;
      status: string;
      days_until_reorder_needed: number;
    };
    recommendation: {
      action: string;
      order_quantity: number;
      order_unit: string;
      urgency: string;
      reason: string;
      target_stock_level: number;
      reorder_point: number;
    };
  };
}

export const demandPredictionApi = {
  predict: async (payload: DemandPredictionInput): Promise<DemandPredictionResponse> => {
    try {
      const response = await backendApi.post('/api/predict/demand', payload);
      return response.data;
    } catch (error) {
      await new Promise(resolve => setTimeout(resolve, 250));

      const baseline = Math.max(1, payload.Quantity_On_Hand * 0.08 + payload.Reorder_Point * 0.12);
      const classBoost = payload.ABC_Class === 'A' ? 1.18 : payload.ABC_Class === 'B' ? 1.0 : 0.86;
      const categoryBoost = payload.Category === 'Fresh Produce' || payload.Category === 'Meat' || payload.Category === 'Seafood' ? 1.12 : 1.0;
      const predictedAvgDailySales = Math.round((baseline * classBoost * categoryBoost) * 10) / 10;
      const expectedErrorRate = Math.round(Math.max(1.5, predictedAvgDailySales * 0.18) * 10) / 10;
      const safetyBufferMultiplier = payload.ABC_Class === 'A' ? 1.8 : payload.ABC_Class === 'B' ? 1.5 : 1.2;
      const minimumStockLevel = Math.round((predictedAvgDailySales * payload.Lead_Time_Days) + (expectedErrorRate * Math.sqrt(payload.Lead_Time_Days) * safetyBufferMultiplier));
      const orderQuantity = Math.max(0, Math.round(minimumStockLevel - payload.Quantity_On_Hand));

      return {
        prediction: {
          predicted_avg_daily_sales: predictedAvgDailySales,
          unit: 'units/day',
          expected_error_rate: expectedErrorRate,
          error_unit: 'units'
        },
        stock_strategy: {
          warehouse_name: payload.Warehouse_ID,
          sku_info: {
            category: payload.Category,
            abc_class: payload.ABC_Class,
          },
          demand_forecast: {
            avg_daily_sales: predictedAvgDailySales,
            error_margin: expectedErrorRate,
            error_unit: 'units',
            confidence_level: 'Mocked'
          },
          stock_analysis: {
            lead_time_days: payload.Lead_Time_Days,
            units_needed_for_leadtime: Math.round(predictedAvgDailySales * payload.Lead_Time_Days * 10) / 10,
            accumulated_error: Math.round(expectedErrorRate * Math.sqrt(payload.Lead_Time_Days) * 10) / 10,
            safety_buffer_multiplier: safetyBufferMultiplier,
            safety_buffer_units: Math.round((expectedErrorRate * Math.sqrt(payload.Lead_Time_Days)) * safetyBufferMultiplier * 10) / 10,
            minimum_stock_level: minimumStockLevel,
            daily_consumption: predictedAvgDailySales
          },
          current_situation: {
            current_stock: payload.Quantity_On_Hand,
            days_of_inventory: predictedAvgDailySales > 0 ? Math.round((payload.Quantity_On_Hand / predictedAvgDailySales) * 10) / 10 : 'N/A',
            stock_adequacy_ratio: minimumStockLevel > 0 ? Math.round((payload.Quantity_On_Hand / minimumStockLevel) * 100) / 100 : 0,
            status: payload.Quantity_On_Hand < minimumStockLevel ? 'LOW' : 'ADEQUATE',
            days_until_reorder_needed: predictedAvgDailySales > 0 ? Math.max(0, Math.round(((payload.Quantity_On_Hand - minimumStockLevel) / predictedAvgDailySales) * 10) / 10) : 0,
          },
          recommendation: {
            action: payload.Quantity_On_Hand < minimumStockLevel ? 'REORDER_NOW' : 'NO_ACTION',
            order_quantity: orderQuantity,
            order_unit: 'units',
            urgency: payload.Quantity_On_Hand < minimumStockLevel * 0.3 ? 'CRITICAL' : payload.Quantity_On_Hand < minimumStockLevel * 0.5 ? 'HIGH' : payload.Quantity_On_Hand < minimumStockLevel * 0.7 ? 'MEDIUM' : 'LOW',
            reason: payload.Quantity_On_Hand < minimumStockLevel
              ? 'Current stock is below the minimum recommended level.'
              : 'Current stock is adequate based on the predicted demand.',
            target_stock_level: minimumStockLevel,
            reorder_point: Math.round((predictedAvgDailySales * payload.Lead_Time_Days) + ((expectedErrorRate * Math.sqrt(payload.Lead_Time_Days)) * 0.5) * 10) / 10,
          }
        }
      };
    }
  }
};

export const warehouseApi = {
  getWarehouses: async (): Promise<DimWarehouse[]> => {
    return [...MOCK_WAREHOUSES];
  }
};

export const forecastApi = {
  getForecastData: async (skuId: string = 'all', warehouseId: string = 'all'): Promise<Array<Record<string, string | number>>> => {
    try {
      const warehouseList = warehouseId === 'all'
        ? await warehouseApi.getWarehouses()
        : (await warehouseApi.getWarehouses()).filter(item => item.warehouse_id === warehouseId);

      const targetWarehouses = warehouseList.length > 0
        ? warehouseList
        : [{ warehouse_id: warehouseId, location_name: warehouseIdToLocation(warehouseId), cluster_id: 1 }];

      const weekLabels = ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4'];
      const weekMultipliers = [0.95, 1.0, 1.08, 1.02];

      const warehouseForecasts = await Promise.all(targetWarehouses.map(async item => {
        const products = await inventoryApi.getProducts(item.warehouse_id);
        const filteredProducts = skuId === 'all' ? products : products.filter(product => product.sku_id === skuId);
        const sourceProducts = filteredProducts.length > 0 ? filteredProducts : products;

        const totalQuantityOnHand = sourceProducts.reduce((sum, product) => sum + product.quantity_on_hand, 0);
        const totalSafetyStock = sourceProducts.reduce((sum, product) => sum + product.safety_stock, 0);
        const totalReorderPoint = sourceProducts.reduce((sum, product) => sum + product.reorder_point, 0);
        const totalLeadTime = sourceProducts.reduce((sum, product) => sum + product.lead_time_days, 0);
        const totalInventoryValue = sourceProducts.reduce((sum, product) => sum + product.total_inventory_value_usd, 0);
        const averageSupplierOnTime = sourceProducts.length > 0
          ? sourceProducts.reduce((sum, product) => sum + product.demand_forecast_accuracy_pct, 0) / sourceProducts.length
          : 90;

        const firstItem = sourceProducts[0];
        const predictionInput: DemandPredictionInput = {
          Category: firstItem?.category || 'General',
          Warehouse_ID: item.warehouse_id,
          ABC_Class: firstItem?.abc_class || 'B',
          Quantity_On_Hand: Math.max(0, Math.round(totalQuantityOnHand)),
          Safety_Stock: Math.max(0, Math.round(totalSafetyStock || totalQuantityOnHand * 0.25)),
          Reorder_Point: Math.max(0, Math.round(totalReorderPoint || totalQuantityOnHand * 0.4)),
          Lead_Time_Days: Math.max(1, Math.round((totalLeadTime || 7) / Math.max(1, sourceProducts.length))),
          Supplier_OnTime_Pct: Math.round(averageSupplierOnTime * 10) / 10,
          Total_Inventory_Value_USD: Math.max(0, Math.round(totalInventoryValue * 10) / 10)
        };

        const prediction = await demandPredictionApi.predict(predictionInput);
        const label = item.location_name.replace(' Hub', '');

        return {
          label,
          predictedAvgDailySales: prediction.prediction.predicted_avg_daily_sales,
          expectedErrorRate: prediction.prediction.expected_error_rate,
        };
      }));

      return weekLabels.map((date, idx) => {
        const row: Record<string, string | number> = { date };
        warehouseForecasts.forEach(item => {
          row[item.label] = Math.max(0, Math.round(item.predictedAvgDailySales * weekMultipliers[idx] * 10) / 10);
        });
        return row;
      });
    } catch (error) {
      if (!USE_MOCK) {
        throw error;
      }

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
  }
};

export const inventoryApi = {
  getSummary: async (warehouseId: string = 'all'): Promise<DashboardSummary> => {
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
      url += `?warehouse_location=${warehouseIdToLocation(warehouseId)}`;
    }

    const res = await api.get(url);
    const items: any[] = res.data.items || [];

    return items.map(item => {
      const whId = warehouseLocationToId(item.warehouse_location);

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

    const loc = warehouseIdToLocation(warehouseId);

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

    const loc = warehouseIdToLocation(product.warehouse_id);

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

    const loc = warehouseIdToLocation(warehouseId);

    await api.delete(`/inventory/${skuId}/${loc}`);
    return true;
  }
};

export const marketBasketApi = {
  getRules: async (region: string = 'Central', minSupport: number = 0.05, minConfidence: number = 0.3): Promise<MarketBasketRule[]> => {
    if (USE_MOCK) {
      await new Promise(resolve => setTimeout(resolve, 150));
      return MOCK_BASKET_RULES;
    }

    const regName = region === 'all' || region === 'Central' ? 'Central'
            : region === 'jkt' || region === 'WHJKT' ? 'Central'
            : region === 'bdg' || region === 'WHBDG' ? 'West'
            : region === 'sby' || region === 'WHSBY' ? 'East'
            : region === 'mdn' || region === 'WHMDN' ? 'South'
            : region === 'dps' || region === 'WHDPS' ? 'West'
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
  },

  getGeminiMarketBasket: async (): Promise<{
    executive_summary: string;
    distribution_recommendations: Array<{
      region: string;
      warehouse_location?: string;
      product_category: string;
      recommended_quantity: number;
      priority: 'high' | 'medium' | 'low';
      reason: string;
    }>;
    urgent_alerts: Array<{
      alert_type: string;
      sku_id: string;
      region: string;
      warehouse_location?: string;
      description: string;
      action_required: string;
    }>;
    timestamp?: string;
  }> => {
    try {
      const res = await backendApi.get('/api/insight');

      return {
        executive_summary: res.data.executive_summary || 'Gemini insight berhasil dimuat.',
        distribution_recommendations: (res.data.distribution_recommendations || []).map((item: any) => ({
          region: item.region,
          warehouse_location: item.warehouse_location,
          product_category: item.product_category,
          recommended_quantity: item.recommended_quantity,
          priority: item.priority,
          reason: item.reason
        })),
        urgent_alerts: (res.data.urgent_alerts || []).map((item: any) => ({
          alert_type: item.alert_type,
          sku_id: item.sku_id,
          region: item.region,
          warehouse_location: item.warehouse_location,
          description: item.description,
          action_required: item.action_required
        })),
        timestamp: res.data.timestamp
      };
    } catch (error) {
      if (!USE_MOCK) {
        throw error;
      }

      const fallback = MOCK_GEMINI_INSIGHTS[0];
      return {
        executive_summary: 'Gemini insight sedang menggunakan fallback lokal.',
        distribution_recommendations: fallback.recommendations.map((rec) => ({
          region: fallback.warehouse_id === 'all' ? 'Central' : fallback.warehouse_id,
          warehouse_location: fallback.warehouse_id,
          product_category: rec.title,
          recommended_quantity: rec.suggested_action.match(/\d+/)?.[0] ? Number(rec.suggested_action.match(/\d+/)?.[0]) : 0,
          priority: rec.severity === 'critical' ? 'high' : rec.severity === 'warning' ? 'medium' : 'low',
          reason: rec.message
        })),
        urgent_alerts: fallback.recommendations.map((rec) => ({
          alert_type: rec.type,
          sku_id: rec.sku_id || 'UNKNOWN',
          region: fallback.warehouse_id,
          warehouse_location: fallback.warehouse_id,
          description: rec.message,
          action_required: rec.suggested_action
        })),
      };
    }
  }
};

export const segmentationApi = {
  getInfo: async (): Promise<WarehouseSegmentationInfo> => {
    try {
      const response = await backendApi.get('/api/segment/info');
      return response.data;
    } catch (error) {
      console.error('Segmentation backend info failed, using mock fallback.', error);
      return {
        model_type: 'KMeans Warehouse Segmentation',
        n_clusters: 3,
        features: ['Avg_Daily_Sales', 'Days_of_Inventory', 'Lead_Time_Days', 'Supplier_OnTime_Pct', 'Total_Inventory_Value_USD'],
        n_features: 5,
        n_warehouses: 4,
        evaluation_metrics: {
          silhouette_score: 0.54,
          davies_bouldin_index: 0.71,
          calinski_harabasz: 18.2,
        },
        cluster_profiles: [
          { cluster_id: 0, cluster_name: 'High Velocity', cluster_profile: 'Fast-moving warehouses with strong throughput.' },
          { cluster_id: 1, cluster_name: 'Balanced', cluster_profile: 'Stable demand and balanced replenishment behavior.' },
          { cluster_id: 2, cluster_name: 'Buffer Heavy', cluster_profile: 'High inventory buffer with longer lead times.' }
        ]
      };
    }
  },

  getProfiles: async (): Promise<WarehouseSegmentationProfile[]> => {
    try {
      const response = await backendApi.get('/api/segment/profiles');
      return response.data.cluster_profiles || response.data || [];
    } catch (error) {
      console.error('Segmentation backend profiles failed, using mock fallback.', error);
      const info = await segmentationApi.getInfo();
      return info.cluster_profiles || [];
    }
  },

  classifyWarehouse: async (payload: WarehouseSegmentationInput): Promise<WarehouseSegmentationResult> => {
    try {
      const response = await backendApi.post('/api/segment/classify', payload);
      return response.data;
    } catch (error) {
      console.error('Segmentation backend classify failed, using mock fallback.', error);
      const highDemand = payload.avg_daily_sales > 100 || payload.days_of_inventory < 20;
      const highBuffer = payload.days_of_inventory > 45 || payload.total_inventory_value_usd > 500000;
      const cluster = highDemand ? 0 : highBuffer ? 2 : 1;

      return {
        warehouse_name: payload.warehouse_name,
        predicted_cluster: cluster,
        cluster_characteristics: {
          avg_daily_sales: payload.avg_daily_sales,
          days_of_inventory: payload.days_of_inventory,
          lead_time_days: payload.lead_time_days,
          supplier_ontime_pct: payload.supplier_ontime_pct,
          total_inventory_value_usd: payload.total_inventory_value_usd,
        },
        evaluation_metrics: {
          silhouette_score: 0.54,
          davies_bouldin_index: 0.71,
          calinski_harabasz: 18.2,
        }
      };
    }
  }
};
