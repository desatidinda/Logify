'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  inventoryApi, 
  forecastApi, 
  actionCenterApi,
  insightApi,
  JoinedInventoryItem
} from './services/api';
import { 
  DimWarehouse,
  GeminiRecommendation,
  DashboardSummary 
} from './types';
import { 
  TrendingUp, 
  Package, 
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Plus,
  MapPin,
  
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend 
} from 'recharts';

export default function Dashboard() {
  const [warehouses, setWarehouses] = useState<DimWarehouse[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('all');
  const [forecastChartData, setForecastChartData] = useState<Array<Record<string, string | number>>>([]);
  
  const [alerts, setAlerts] = useState<GeminiRecommendation[]>([]);
  const [products, setProducts] = useState<JoinedInventoryItem[]>([]);
  const [summary, setSummary] = useState<DashboardSummary>({
    totalSkus: 0,
    lowStockAlerts: 0,
    totalInventoryValueUsd: 0,
    averageForecastAccuracyPct: 90.0
  });
  const [narrativeInsight, setNarrativeInsight] = useState<{ executive_summary: string; urgent_alerts: string[] }>({
    executive_summary: 'Memuat analisis AI...',
    urgent_alerts: []
  });
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInitialData = async () => {
    try {
      const allProducts = await inventoryApi.getProducts('all');
      const uniqueWarehouses = Array.from(
        allProducts.reduce((map, product) => {
          if (!map.has(product.warehouse_id)) {
            map.set(product.warehouse_id, {
              warehouse_id: product.warehouse_id,
              location_name: product.location_name,
              cluster_id: 0
            });
          }
          return map;
        }, new Map<string, DimWarehouse>()).values()
      );
      setWarehouses(uniqueWarehouses);
    } catch (err) {
      console.error('Gagal mengambil daftar gudang:', err);
      setWarehouses([]);
    }
  };

  const fetchWarehouseData = async (whId: string) => {
    try {
      const [act, prod, summ, ins] = await Promise.all([
        actionCenterApi.getActionItems(whId),
        inventoryApi.getProducts(whId),
        inventoryApi.getSummary(whId),
        insightApi.getNarrativeInsight()
      ]);
      setAlerts(act.filter(item => item.status === 'pending'));
      setProducts(prod);
      setSummary(summ);
      setNarrativeInsight(ins);
      if (whId === 'all') {
        const uniqueWarehouses = Array.from(
          prod.reduce((map, product) => {
            if (!map.has(product.warehouse_id)) {
              map.set(product.warehouse_id, {
                warehouse_id: product.warehouse_id,
                location_name: product.location_name,
                cluster_id: 0
              });
            }
            return map;
          }, new Map<string, DimWarehouse>()).values()
        );
        setWarehouses(uniqueWarehouses);
      }
      setLoading(false);
    } catch (err: any) {
      console.error(err);
      setError('Gagal memuat data dashboard.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchWarehouseData(selectedWarehouseId);
  }, [selectedWarehouseId]);

  useEffect(() => {
    const loadForecastChart = async () => {
      try {
        const data = await forecastApi.getForecastData('all', selectedWarehouseId);
        setForecastChartData(data);
      } catch (error) {
        console.error('Gagal memuat grafik forecast:', error);
        setForecastChartData([]);
      }
    };

    void loadForecastChart();
  }, [selectedWarehouseId]);

  const chartSeriesKeys = React.useMemo(
    () => (forecastChartData.length > 0 ? Object.keys(forecastChartData[0]).filter(key => key !== 'date') : []),
    [forecastChartData]
  );

  const chartColors = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981', '#ef4444'];

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Selamat datang, Manajer</h2>
          <p className="text-xs text-zinc-500 font-semibold mt-1">🗓️ 24 Mei 2024</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-xs font-bold text-zinc-300 hover:bg-zinc-900 transition-all cursor-pointer shadow-md">
            <FileText size={14} /> Export PDF
          </button>
          <Link href="/action-center" className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition-all cursor-pointer shadow-md">
            <Plus size={14} /> Request Stock
          </Link>
        </div>
      </div>      {/* KPI Cards Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total SKU */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Total SKU</span>
            <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-400">
              <Package size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-white">{summary.totalSkus}</h3>
            <p className="text-[10px] text-zinc-500 mt-1">Item aktif dimonitor</p>
          </div>
        </div>

        {/* Stockout Rate */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Stockout Rate (Kritis)</span>
            <div className="rounded-lg bg-rose-500/10 p-2 text-rose-400">
              <AlertTriangle size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <h3 className="text-2xl font-bold text-white">{summary.lowStockAlerts} <span className="text-xs font-normal text-zinc-500">item</span></h3>
          </div>
          <p className="text-[10px] text-zinc-500 mt-1">Gudang kosong/critical</p>
        </div>

        {/* Total Inventory Value */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Nilai Inventaris</span>
            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-400">
              <Package size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-white">${summary.totalInventoryValueUsd.toLocaleString()}</h3>
            <p className="text-[10px] text-zinc-500 mt-1">Estimasi nilai logistik</p>
          </div>
        </div>

        {/* Forecast Accuracy */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Forecast Accuracy</span>
            <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <h3 className="text-2xl font-bold text-white">{summary.averageForecastAccuracyPct}%</h3>
          </div>
          <p className="text-[10px] text-zinc-500 mt-1">Akurasi peramalan model</p>
        </div>
      </div>

      {/* Main Charts & Visualizations */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Sales Forecast Graph */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white">Demand Forecast 30 Hari</h3>
            <p className="text-xs text-zinc-500">Hasil prediksi berbasis backend untuk warehouse yang dipilih.</p>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecastChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="date" stroke="#9ca3af" fontSize={11} tickLine={false} />
                <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: 8 }}
                  labelClassName="font-bold text-xs"
                />
                <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                {chartSeriesKeys.map((seriesKey, index) => (
                  <Line
                    key={seriesKey}
                    name={seriesKey}
                    type="monotone"
                    dataKey={seriesKey}
                    stroke={chartColors[index % chartColors.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Insight Hari Ini */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              ✨ AI Insight Hari Ini
            </h3>
            <p className="text-xs text-zinc-500 mt-1">Rekomendasi taktis rantai pasok Anda</p>
          </div>

          <div className="space-y-4 flex-1 overflow-y-auto pr-1">
            <div className="border-l-2 border-indigo-500 pl-4 py-1 space-y-1">
              <span className="text-[9px] font-bold tracking-widest text-indigo-400 block uppercase">NARRATIVE ANALYTICS</span>
              <p className="text-xs text-zinc-300 leading-relaxed">
                {narrativeInsight.executive_summary}
              </p>
            </div>
            
            {narrativeInsight.urgent_alerts && narrativeInsight.urgent_alerts.map((alert, idx) => (
              <div key={idx} className="border-l-2 border-rose-500 pl-4 py-1 space-y-1">
                <span className="text-[9px] font-bold tracking-widest text-rose-400 block uppercase">PERINGATAN SISTEM</span>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {alert}
                </p>
              </div>
            ))}
          </div>

          <Link href="/action-center" className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-semibold mt-4 border-t border-zinc-900 pt-3">
            Lihat Semua Insight <ArrowRight size={12} />
          </Link>
        </div>
      </div>
      {/* Bottom Section: Ringkasan Inventaris */}
      <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Ringkasan Inventaris</h3>
            <p className="text-xs text-zinc-500 mt-1">Daftar stok pergudangan operasional</p>
          </div>
          
          <div className="flex items-center gap-2 rounded-xl bg-zinc-900 px-3 py-1.5 border border-zinc-800 self-start">
            <MapPin className="text-indigo-400" size={14} />
            <select 
              value={selectedWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-zinc-300 focus:outline-none cursor-pointer"
            >
              <option value="all">Semua Lokasi</option>
              {warehouses.map(w => (
                <option key={w.warehouse_id} value={w.warehouse_id}>
                  {w.location_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-850 text-xs text-zinc-400 font-bold uppercase">
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">KATEGORI</th>
                <th className="py-3 px-4">LOKASI</th>
                <th className="py-3 px-4">STOK</th>
                <th className="py-3 px-4">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 text-xs">
              {products.map((product) => {
                const isCritical = product.inventory_status === 'Low Stock';
                const isOutOfStock = product.inventory_status === 'Out of Stock';
                const isOverstock = product.inventory_status === 'Overstocked';
                
                return (
                  <tr key={`${product.sku_id}-${product.warehouse_id}`} className="hover:bg-zinc-900/30 text-zinc-300 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-zinc-200">
                      <div>{product.sku_id}</div>
                      <div className="text-[10px] text-zinc-500 font-normal">{product.sku_name}</div>
                    </td>
                    <td className="py-3.5 px-4 text-zinc-400">{product.category}</td>
                    <td className="py-3.5 px-4 font-semibold text-zinc-400">{product.location_name}</td>
                    <td className="py-3.5 px-4 font-bold">{product.quantity_on_hand} pcs</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex rounded px-2 py-0.5 text-[9px] font-bold uppercase border ${
                        isOutOfStock 
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                          : isCritical
                          ? 'bg-red-500/10 text-red-400 border-red-500/20 animate-pulse'
                          : isOverstock
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }`}>
                        {isOutOfStock ? 'OUT OF STOCK' : isCritical ? 'CRITICAL' : isOverstock ? 'OVERSTOCK' : 'OPTIMAL'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
