'use client';

/**
 * Dashboard — ringkasan gabungan dari Warehouse Segmentation & Demand Forecast
 *
 * Data flow (mengikuti pola demand-forecast/page.tsx dan warehouse-segmentation/page.tsx):
 *  - Input warehouse & params didefinisikan inline (seperti DEFAULT_FORM di kedua page tersebut)
 *  - segmentationApi.classifyBatch()    → POST /api/segment/batch    (real backend model K-Means)
 *  - demandPredictionApi.predictBatch() → POST /api/predict/demand/batch (real backend model XGBoost)
 *  - Tidak ada mock data, tidak ada inventoryApi, tidak ada warehouseApi
 */

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Layers,
  MapPin,
  Package,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { segmentationApi, demandPredictionApi } from './services/api';
import type { DemandPredictionInput, DemandPredictionResponse } from './services/api';
import type { WarehouseSegmentationInput, WarehouseSegmentationResult } from './types';

// ─── Warehouse definitions (inline, sama seperti dropdown hardcode di demand-forecast page) ──

type WarehouseDef = {
  id: string;
  name: string;
  segInput: WarehouseSegmentationInput;
  demInput: DemandPredictionInput;
};

/**
 * Input per warehouse — didefinisikan inline seperti DEFAULT_FORM di masing-masing page.
 * Nilai ini merepresentasikan profil operasional tiap gudang yang dikirim ke model backend.
 */
const WAREHOUSES: WarehouseDef[] = [
  {
    id: 'WHJKT',
    name: 'Jakarta',
    segInput: {
      warehouse_name: 'Jakarta',
      avg_daily_sales: 6.3,
      days_of_inventory: 8.6,
      lead_time_days: 5,
      supplier_ontime_pct: 95,
      total_inventory_value_usd: 8670,
    },
    demInput: {
      Category: 'Elektronik',
      Warehouse_ID: 'WHJKT',
      ABC_Class: 'A',
      Quantity_On_Hand: 54,
      Safety_Stock: 18,
      Reorder_Point: 35,
      Lead_Time_Days: 5,
      Supplier_OnTime_Pct: 95,
      Total_Inventory_Value_USD: 8670,
    },
  },
  {
    id: 'WHBDG',
    name: 'Bandung',
    segInput: {
      warehouse_name: 'Bandung',
      avg_daily_sales: 15.0,
      days_of_inventory: 59.3,
      lead_time_days: 7,
      supplier_ontime_pct: 92,
      total_inventory_value_usd: 17800,
    },
    demInput: {
      Category: 'Pakaian',
      Warehouse_ID: 'WHBDG',
      ABC_Class: 'B',
      Quantity_On_Hand: 890,
      Safety_Stock: 100,
      Reorder_Point: 200,
      Lead_Time_Days: 7,
      Supplier_OnTime_Pct: 92,
      Total_Inventory_Value_USD: 17800,
    },
  },
  {
    id: 'WHDPS',
    name: 'Denpasar',
    segInput: {
      warehouse_name: 'Denpasar',
      avg_daily_sales: 6.8,
      days_of_inventory: 45.6,
      lead_time_days: 8,
      supplier_ontime_pct: 90,
      total_inventory_value_usd: 8680,
    },
    demInput: {
      Category: 'F&B',
      Warehouse_ID: 'WHDPS',
      ABC_Class: 'B',
      Quantity_On_Hand: 310,
      Safety_Stock: 25,
      Reorder_Point: 55,
      Lead_Time_Days: 8,
      Supplier_OnTime_Pct: 90,
      Total_Inventory_Value_USD: 8680,
    },
  },
  {
    id: 'WHSBY',
    name: 'Surabaya',
    segInput: {
      warehouse_name: 'Surabaya',
      avg_daily_sales: 8.5,
      days_of_inventory: 52.9,
      lead_time_days: 6,
      supplier_ontime_pct: 94,
      total_inventory_value_usd: 5400,
    },
    demInput: {
      Category: 'F&B',
      Warehouse_ID: 'WHSBY',
      ABC_Class: 'A',
      Quantity_On_Hand: 450,
      Safety_Stock: 50,
      Reorder_Point: 100,
      Lead_Time_Days: 6,
      Supplier_OnTime_Pct: 94,
      Total_Inventory_Value_USD: 5400,
    },
  },
  {
    id: 'WHMDN',
    name: 'Medan',
    segInput: {
      warehouse_name: 'Medan',
      avg_daily_sales: 2.1,
      days_of_inventory: 57.1,
      lead_time_days: 10,
      supplier_ontime_pct: 89,
      total_inventory_value_usd: 16800,
    },
    demInput: {
      Category: 'Home Decor',
      Warehouse_ID: 'WHMDN',
      ABC_Class: 'B',
      Quantity_On_Hand: 120,
      Safety_Stock: 15,
      Reorder_Point: 30,
      Lead_Time_Days: 10,
      Supplier_OnTime_Pct: 89,
      Total_Inventory_Value_USD: 16800,
    },
  },
];

// ─── Cluster labels & colors (sama seperti warehouse-segmentation page) ──────

const CLUSTER_LABELS: Record<number, string> = {
  0: 'High Velocity Fulfillment',
  1: 'Stable Replenishment Hub',
  2: 'Balanced Operations Hub',
};

const CLUSTER_SHORT: Record<number, string> = {
  0: 'High Velocity',
  1: 'Stable Hub',
  2: 'Balanced Hub',
};

const CLUSTER_COLORS: Record<number, string> = {
  0: '#06b6d4',
  1: '#3b82f6',
  2: '#f59e0b',
};

const URGENCY_CLASS: Record<string, string> = {
  CRITICAL: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  HIGH: 'text-red-400 bg-red-500/10 border-red-500/20',
  MEDIUM: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  LOW: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
};

// ─── Result type ─────────────────────────────────────────────────────────────

type WarehouseResult = {
  def: WarehouseDef;
  segResult: WarehouseSegmentationResult;
  demResult: DemandPredictionResponse;
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function Dashboard() {
  const [results, setResults] = useState<WarehouseResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      // ── POST /api/segment/batch (real backend K-Means model) ──
      const segBatch = await segmentationApi.classifyBatch(
        WAREHOUSES.map(w => w.segInput)
      );

      // ── POST /api/predict/demand/batch (real backend XGBoost model) ──
      const demResults = await demandPredictionApi.predictBatch(
        WAREHOUSES.map(w => w.demInput)
      );

      setResults(
        WAREHOUSES.map((w, i) => ({
          def: w,
          segResult: segBatch.results[i],
          demResult: demResults[i],
        }))
      );
    } catch (err) {
      console.error('Dashboard load error:', err);
      setError('Gagal terhubung ke backend. Pastikan server berjalan di localhost:8000.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── KPIs ──────────────────────────────────────────────────────────────────

  const totalInventoryValue = useMemo(
    () => WAREHOUSES.reduce((s, w) => s + w.segInput.total_inventory_value_usd, 0),
    []
  );

  const avgDailySalesAll = useMemo(() => {
    if (results.length === 0) return 0;
    const sum = results.reduce(
      (s, r) => s + r.demResult.prediction.predicted_avg_daily_sales,
      0
    );
    return Math.round((sum / results.length) * 10) / 10;
  }, [results]);

  const criticalCount = useMemo(
    () =>
      results.filter(
        r =>
          r.demResult.stock_strategy.recommendation.urgency === 'CRITICAL' ||
          r.demResult.stock_strategy.recommendation.urgency === 'HIGH'
      ).length,
    [results]
  );

  // ── Charts ────────────────────────────────────────────────────────────────

  const demandBarData = useMemo(
    () =>
      results.map(r => ({
        name: r.def.name,
        'Pred. Sales/Day': r.demResult.prediction.predicted_avg_daily_sales,
        'Error Margin': r.demResult.prediction.expected_error_rate,
      })),
    [results]
  );

  const segBarData = useMemo(
    () =>
      results.map(r => ({
        name: r.def.name,
        'Days of Inventory': r.def.segInput.days_of_inventory,
        'Lead Time (Days)': r.def.segInput.lead_time_days,
        'Avg Daily Sales': r.def.segInput.avg_daily_sales,
      })),
    [results]
  );

  const clusterDonut = useMemo(() => {
    const counts: Record<number, number> = {};
    results.forEach(r => {
      const id = r.segResult?.predicted_cluster ?? 1;
      counts[id] = (counts[id] ?? 0) + 1;
    });
    return Object.entries(counts).map(([id, count]) => ({
      name: CLUSTER_LABELS[Number(id)] ?? `Cluster ${id}`,
      value: count,
      color: CLUSTER_COLORS[Number(id)] ?? '#6b7280',
    }));
  }, [results]);

  // ─── Loading / Error ──────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-cyan-500 border-t-transparent" />
        <p className="text-xs font-semibold text-zinc-500">
          Menghubungkan ke model backend — segmentation &amp; demand forecast...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4">
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-6 text-center">
          <p className="text-sm font-bold text-rose-400">Backend tidak dapat dijangkau</p>
          <p className="mt-1 text-xs text-zinc-400">{error}</p>
          <button
            onClick={() => void loadData()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-800"
          >
            <RefreshCw size={13} /> Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-8">
      {/* ── Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-400">
            <Sparkles size={13} /> Dashboard Logistik
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white">Ringkasan Semua Warehouse</h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-400">
            Gabungan hasil model dari{' '}
            <Link href="/warehouse-segmentation" className="text-cyan-400 hover:underline">
              Warehouse Segmentation
            </Link>{' '}
            dan{' '}
            <Link href="/demand-forecast" className="text-cyan-400 hover:underline">
              Demand Forecast
            </Link>{' '}
            untuk seluruh{' '}
            <span className="font-semibold text-white">{WAREHOUSES.length} warehouse</span>.
          </p>
        </div>
        <button
          onClick={() => void loadData(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-bold text-zinc-300 transition-colors hover:bg-zinc-900 disabled:opacity-60"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Memuat...' : 'Refresh'}
        </button>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Total Warehouse</span>
            <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
              <MapPin size={16} />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-white">{WAREHOUSES.length}</div>
          <p className="mt-1 text-[10px] text-zinc-500">Lokasi aktif dimonitor</p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Nilai Inventaris</span>
            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-400">
              <Package size={16} />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-white">
            ${totalInventoryValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <p className="mt-1 text-[10px] text-zinc-500">Gabungan semua gudang (USD)</p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Rata-rata Demand/Hari</span>
            <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-400">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-white">
            {avgDailySalesAll}{' '}
            <span className="text-sm font-normal text-zinc-500">unit</span>
          </div>
          <p className="mt-1 text-[10px] text-zinc-500">Prediksi XGBoost per gudang</p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Gudang Kritis</span>
            <div className="rounded-lg bg-rose-500/10 p-2 text-rose-400">
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-white">
            {criticalCount}{' '}
            <span className="text-sm font-normal text-zinc-500">/ {WAREHOUSES.length}</span>
          </div>
          <p className="mt-1 text-[10px] text-zinc-500">Urgency HIGH atau CRITICAL</p>
        </div>
      </div>

      {/* ── Charts Row ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Demand Forecast Bar */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-lg lg:col-span-2">
          <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">
            <TrendingUp size={12} /> Demand Forecast · POST /api/predict/demand/batch
          </div>
          <h3 className="text-base font-bold text-white">Prediksi Demand Per Warehouse</h3>
          <p className="mt-1 text-xs text-zinc-500">
            Output model XGBoost: prediksi rata-rata penjualan harian dan error margin per gudang.
          </p>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={demandBarData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: 8, fontSize: 11 }}
                />
                <Legend iconSize={8} wrapperStyle={{ fontSize: '10px' }} />
                <Bar dataKey="Pred. Sales/Day" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Error Margin" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Cluster Donut */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-lg">
          <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">
            <Brain size={12} /> Segmentation · POST /api/segment/batch
          </div>
          <h3 className="text-base font-bold text-white">Distribusi Cluster K-Means</h3>
          <p className="mt-1 text-xs text-zinc-500">
            Klasifikasi warehouse berdasarkan profil operasional logistik.
          </p>
          <div className="relative mt-5 flex h-48 items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={clusterDonut} cx="50%" cy="50%" innerRadius={48} outerRadius={68} paddingAngle={4} dataKey="value">
                  {clusterDonut.map((entry, i) => (
                    <Cell key={`c-${i}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: 8, fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute flex flex-col items-center justify-center">
              <span className="text-2xl font-black text-white">{WAREHOUSES.length}</span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Gudang</span>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {clusterDonut.map(item => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <div className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-zinc-400">{item.name}</span>
                </div>
                <span className="font-bold text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Segmentation Metrics Chart ── */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-lg">
        <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-400">
          <Layers size={12} /> Input Metrics · POST /api/segment/batch
        </div>
        <h3 className="text-base font-bold text-white">Profil Operasional Per Warehouse</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Parameter yang dikirim ke model K-Means: Days of Inventory, Lead Time, Avg Daily Sales.
        </p>
        <div className="mt-5 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={segBarData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
              <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
              <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: 8, fontSize: 11 }} />
              <Legend iconSize={8} wrapperStyle={{ fontSize: '10px' }} />
              <Bar dataKey="Days of Inventory" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Lead Time (Days)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Avg Daily Sales" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Per-Warehouse Cards ── */}
      <div>
        <h3 className="mb-4 text-base font-bold text-white">Ringkasan Per Warehouse</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {results.map(r => {
            const clusterId = r.segResult?.predicted_cluster ?? 1;
            const clusterColor = CLUSTER_COLORS[clusterId] ?? '#6b7280';
            const urgency = r.demResult.stock_strategy.recommendation.urgency;
            const urgencyClass = URGENCY_CLASS[urgency] ?? URGENCY_CLASS.LOW;
            const action = r.demResult.stock_strategy.recommendation.action;

            return (
              <div
                key={r.def.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-lg"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                      {r.def.id}
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-white">{r.def.name}</div>
                  </div>
                  <span
                    className="inline-flex shrink-0 rounded-lg border px-2 py-0.5 text-[9px] font-black uppercase"
                    style={{ color: clusterColor, backgroundColor: `${clusterColor}18`, borderColor: `${clusterColor}33` }}
                  >
                    {CLUSTER_SHORT[clusterId] ?? 'Cluster'}
                  </span>
                </div>

                {/* Segmentation — from /api/segment/batch */}
                <div className="mt-4 rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-3">
                  <div className="mb-2 text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                    Warehouse Segmentation
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                    <div>
                      <span className="text-zinc-500">Avg Daily Sales</span>
                      <div className="font-bold text-white">{r.def.segInput.avg_daily_sales} unit</div>
                    </div>
                    <div>
                      <span className="text-zinc-500">Days of Inventory</span>
                      <div className="font-bold text-white">{r.def.segInput.days_of_inventory} hari</div>
                    </div>
                    <div>
                      <span className="text-zinc-500">Lead Time</span>
                      <div className="font-bold text-white">{r.def.segInput.lead_time_days} hari</div>
                    </div>
                    <div>
                      <span className="text-zinc-500">Supplier On-Time</span>
                      <div className="font-bold text-white">{r.def.segInput.supplier_ontime_pct}%</div>
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] text-zinc-500">
                    Nilai Inventaris:{' '}
                    <span className="font-bold text-zinc-300">
                      ${r.def.segInput.total_inventory_value_usd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                  </div>
                </div>

                {/* Demand Forecast — from /api/predict/demand/batch */}
                <div className="mt-3 rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                      Demand Forecast
                    </div>
                    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[8px] font-black uppercase ${urgencyClass}`}>
                      {urgency}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                    <div>
                      <span className="text-zinc-500">Pred. Sales/Day</span>
                      <div className="font-bold text-white">
                        {r.demResult.prediction.predicted_avg_daily_sales.toFixed(1)} unit
                      </div>
                    </div>
                    <div>
                      <span className="text-zinc-500">Error Margin</span>
                      <div className="font-bold text-white">
                        ±{r.demResult.prediction.expected_error_rate.toFixed(1)} unit
                      </div>
                    </div>
                    <div>
                      <span className="text-zinc-500">Min. Stock</span>
                      <div className="font-bold text-white">
                        {r.demResult.stock_strategy.stock_analysis.minimum_stock_level} unit
                      </div>
                    </div>
                    <div>
                      <span className="text-zinc-500">Order Qty</span>
                      <div className="font-bold text-cyan-400">
                        {r.demResult.stock_strategy.recommendation.order_quantity} unit
                      </div>
                    </div>
                  </div>
                  <div className={`mt-3 rounded-lg border px-2 py-1.5 text-center text-[10px] font-bold ${urgencyClass}`}>
                    {action === 'REORDER_NOW' ? '🚨 PESAN ULANG SEGERA' : '✅ STOK AMAN'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Navigation ── */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/warehouse-segmentation"
          className="group flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-lg transition-colors hover:border-cyan-500/30 hover:bg-zinc-900"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-cyan-500/10 p-2.5 text-cyan-400">
              <Layers size={18} />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Warehouse Segmentation</div>
              <div className="text-xs text-zinc-500">Klasifikasi K-Means per warehouse</div>
            </div>
          </div>
          <ArrowRight size={16} className="text-zinc-600 transition-colors group-hover:text-cyan-400" />
        </Link>

        <Link
          href="/demand-forecast"
          className="group flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-lg transition-colors hover:border-indigo-500/30 hover:bg-zinc-900"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-500/10 p-2.5 text-indigo-400">
              <TrendingUp size={18} />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Demand Forecast</div>
              <div className="text-xs text-zinc-500">Prediksi stok dengan model XGBoost</div>
            </div>
          </div>
          <ArrowRight size={16} className="text-zinc-600 transition-colors group-hover:text-indigo-400" />
        </Link>
      </div>
    </div>
  );
}
