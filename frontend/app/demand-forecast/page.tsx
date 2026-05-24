'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { 
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  Package,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Zap
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { demandPredictionApi, DemandPredictionInput, DemandPredictionResponse } from '../services/api';

type ForecastPoint = {
  name: string;
  Forecast: number;
  Lower: number;
  Upper: number;
  Stock: number;
};

const DEFAULT_FORM: DemandPredictionInput = {
  Category: 'Pantry',
  Warehouse_ID: 'WHJKT',
  ABC_Class: 'B',
  Quantity_On_Hand: 0,
  Safety_Stock: 0,
  Reorder_Point: 0,
  Lead_Time_Days: 0,
  Supplier_OnTime_Pct: 0,
  Total_Inventory_Value_USD: 0,
};

const forecastWindowOptions = [
  { label: '30 Hari', value: 30 },
  { label: '60 Hari', value: 60 },
  { label: '90 Hari', value: 90 },
];

function buildForecastSeries(
  response: DemandPredictionResponse,
  horizon: number,
  currentStock: number
): ForecastPoint[] {
  const base = response.prediction.predicted_avg_daily_sales;
  const error = response.prediction.expected_error_rate;
  const seasonalPattern = [0.01, 0.03, 0.05, 0.02, -0.01, -0.04, -0.02];

  return Array.from({ length: horizon }, (_, index) => {
    const day = index + 1;
    const seasonalFactor = seasonalPattern[index % seasonalPattern.length];
    const forecast = Math.max(0, Math.round(base * (1 + seasonalFactor) * 10) / 10);

    return {
      name: `Day ${day}`,
      Forecast: forecast,
      Lower: Math.max(0, Math.round((forecast - error) * 10) / 10),
      Upper: Math.round((forecast + error) * 10) / 10,
      Stock: currentStock,
    };
  });
}

export default function DemandForecast() {
  const [form, setForm] = useState<DemandPredictionInput>(DEFAULT_FORM);
  const [forecastWindow, setForecastWindow] = useState<number>(30);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [response, setResponse] = useState<DemandPredictionResponse | null>(null);
  const [chartData, setChartData] = useState<ForecastPoint[]>([]);

  const runPrediction = async (payload: DemandPredictionInput = form) => {
    setLoading(true);
    setErrorMessage('');

    try {
      const result = await demandPredictionApi.predict(payload);
      setResponse(result);
      setChartData(buildForecastSeries(result, forecastWindow, payload.Quantity_On_Hand));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Prediction failed';
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runPrediction(DEFAULT_FORM);
    // Only run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!response) {
      return;
    }

    setChartData(buildForecastSeries(response, forecastWindow, form.Quantity_On_Hand));
  }, [forecastWindow, form.Quantity_On_Hand, response]);

  const summaryCards = useMemo(() => {
    if (!response) {
      return null;
    }

    return {
      predictedSales: response.prediction.predicted_avg_daily_sales,
      errorMargin: response.prediction.expected_error_rate,
      confidence: response.stock_strategy.demand_forecast.confidence_level,
      minimumStock: response.stock_strategy.stock_analysis.minimum_stock_level,
      orderQuantity: response.stock_strategy.recommendation.order_quantity,
      urgency: response.stock_strategy.recommendation.urgency,
    };
  }, [response]);

  const handleChange = <K extends keyof DemandPredictionInput>(field: K, value: DemandPredictionInput[K]) => {
    setForm(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await runPrediction(form);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 rounded-3xl border border-zinc-850 bg-linear-to-br from-zinc-950 via-zinc-950 to-slate-950 p-6 shadow-lg">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
          <Sparkles size={14} /> Demand Forecast Workspace
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Backend-driven demand prediction</h2>
          <p className="mt-2 max-w-3xl text-sm text-zinc-400">
            Isi parameter inventori, kemudian lihat hasil prediksi, rekomendasi stok, dan grafik forecast.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">Input Prediksi</h3>
              <p className="text-xs text-zinc-500">Field ini mengikuti payload backend yang dipakai model XGBoost.</p>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Memprediksi...' : 'Run Forecast'}
            </button>
          </div>

          {errorMessage && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300">
              <AlertTriangle size={14} />
              {errorMessage}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Category
              <select
                value={form.Category}
                onChange={e => handleChange('Category', e.target.value)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              >
                <option value="Pantry">Pantry</option>
                <option value="Fresh Produce">Fresh Produce</option>
                <option value="Meat">Meat</option>
                <option value="Seafood">Seafood</option>
                <option value="Beverages">Beverages</option>
                <option value="Frozen">Frozen</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Warehouse ID
              <select
                value={form.Warehouse_ID}
                onChange={e => handleChange('Warehouse_ID', e.target.value)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              >
                <option value="WHJKT">WHJKT - Jakarta</option>
                <option value="WHBDG">WHBDG - Bandung</option>
                <option value="WHDPS">WHDPS - Denpasar</option>
                <option value="WHSBY">WHSBY - Surabaya</option>
                <option value="WHMDN">WHMDN - Medan</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              ABC Class
              <select
                value={form.ABC_Class}
                onChange={e => handleChange('ABC_Class', e.target.value)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              >
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
              </select>
              <div className="mt-2 text-xs text-zinc-500">
                <div><strong>A</strong>: High-priority — fast-moving / high-value</div>
                <div><strong>B</strong>: Medium-priority — moderate turnover</div>
                <div><strong>C</strong>: Low-priority — slow-moving / low-value</div>
              </div>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Quantity On Hand
              <input
                type="number"
                min={0}
                value={form.Quantity_On_Hand}
                onChange={e => handleChange('Quantity_On_Hand', Number(e.target.value))}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Safety Stock
              <input
                type="number"
                min={0}
                value={form.Safety_Stock}
                onChange={e => handleChange('Safety_Stock', Number(e.target.value))}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Reorder Point
              <input
                type="number"
                min={0}
                value={form.Reorder_Point}
                onChange={e => handleChange('Reorder_Point', Number(e.target.value))}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Lead Time Days
              <input
                type="number"
                min={1}
                value={form.Lead_Time_Days}
                onChange={e => handleChange('Lead_Time_Days', Number(e.target.value))}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Supplier On-Time %
              <input
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={form.Supplier_OnTime_Pct}
                onChange={e => handleChange('Supplier_OnTime_Pct', Number(e.target.value))}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Total Inventory Value (USD)
              <input
                type="number"
                min={0}
                step={0.01}
                value={form.Total_Inventory_Value_USD}
                onChange={e => handleChange('Total_Inventory_Value_USD', Number(e.target.value))}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-zinc-900 pt-5">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-zinc-400">
              Forecast Window
              <select
                value={forecastWindow}
                onChange={e => setForecastWindow(Number(e.target.value))}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              >
                {forecastWindowOptions.map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-xs text-zinc-400">
              <div className="font-semibold text-zinc-200">Endpoint</div>
              <div>/api/predict/demand</div>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">Hasil Prediksi</h3>
              <p className="text-xs text-zinc-500">Ringkasan output model dan strategi stok.</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-400">
              LIVE FROM BACKEND
            </div>
          </div>

          {summaryCards ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Predicted Avg. Daily Sales</span>
                  <TrendingUp size={14} className="text-indigo-400" />
                </div>
                <div className="mt-3 text-2xl font-bold text-white">
                  {summaryCards.predictedSales.toFixed(1)} <span className="text-xs font-normal text-zinc-500">units/day</span>
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Error Margin</span>
                  <Target size={14} className="text-amber-400" />
                </div>
                <div className="mt-3 text-2xl font-bold text-white">
                  {summaryCards.errorMargin.toFixed(1)} <span className="text-xs font-normal text-zinc-500">units</span>
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Minimum Stock Level</span>
                  <Package size={14} className="text-cyan-400" />
                </div>
                <div className="mt-3 text-2xl font-bold text-white">
                  {summaryCards.minimumStock.toFixed(0)}
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Urgency</span>
                  <Zap size={14} className="text-emerald-400" />
                </div>
                <div className="mt-3 text-2xl font-bold text-white">{summaryCards.urgency}</div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-5 text-sm text-zinc-400">
              Menunggu hasil prediksi.
            </div>
          )}

          {response && (
            <div className="mt-5 rounded-2xl border border-zinc-850 bg-zinc-900 p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.22em] text-zinc-500">Recommendation</div>
                  <div className="mt-1 text-lg font-bold text-white">{response.stock_strategy.recommendation.action}</div>
                </div>
                <div className="rounded-xl border border-zinc-700 px-3 py-2 text-xs font-bold text-zinc-300">
                  Order Qty: {response.stock_strategy.recommendation.order_quantity}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                {response.stock_strategy.recommendation.reason}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-zinc-950 p-3 text-xs text-zinc-400">
                  Current Stock
                  <div className="mt-1 text-base font-bold text-white">{response.stock_strategy.current_situation.current_stock}</div>
                </div>
                <div className="rounded-xl bg-zinc-950 p-3 text-xs text-zinc-400">
                  Reorder Point
                  <div className="mt-1 text-base font-bold text-white">{response.stock_strategy.recommendation.reorder_point.toFixed(0)}</div>
                </div>
                <div className="rounded-xl bg-zinc-950 p-3 text-xs text-zinc-400">
                  Days of Inventory
                  <div className="mt-1 text-base font-bold text-white">{String(response.stock_strategy.current_situation.days_of_inventory)}</div>
                </div>
              </div>
            </div>
          )}
        </section>
      </form>

      <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Forecast Chart</h3>
            <p className="text-xs text-zinc-500">Grafik hasil forecast harian yang dibangun dari response prediksi backend.</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <CheckCircle2 size={14} className="text-emerald-400" />
            Derived from model output
          </div>
        </div>

        <div className="h-105 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
              <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: 8 }}
                labelClassName="font-bold text-xs"
              />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              <ReferenceLine
                y={form.Quantity_On_Hand}
                stroke="#f59e0b"
                strokeDasharray="6 4"
                label={{ value: 'Current Stock', position: 'insideTopRight', fill: '#f59e0b', fontSize: 11 }}
              />
              <Line name="Forecast" type="monotone" dataKey="Forecast" stroke="#3b82f6" strokeWidth={3} dot={{ r: 3 }} />
              <Line name="Lower Band" type="monotone" dataKey="Lower" stroke="#64748b" strokeDasharray="4 4" strokeWidth={2} dot={false} />
              <Line name="Upper Band" type="monotone" dataKey="Upper" stroke="#64748b" strokeDasharray="4 4" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">How it works</h3>
              <p className="text-xs text-zinc-500">Frontend mengirim payload ke backend, lalu menampilkan output satu sumber kebenaran.</p>
            </div>
            <Calendar size={16} className="text-cyan-400" />
          </div>
          <div className="space-y-3 text-sm text-zinc-400">
            <p>1. Form input akan diprediksi.</p>
            <p>2. Endpoint `/api/predict/demand` mengembalikan prediksi harian dan strategi stok.</p>
            <p>3. Frontend membangun grafik forecast dari output.</p>
          </div>
        </div>

        <div className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Download & Export</h3>
              <p className="text-xs text-zinc-500">Tempat lanjut untuk export chart atau response JSON.</p>
            </div>
            <Download size={16} className="text-emerald-400" />
          </div>
          <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4 text-sm text-zinc-400">
            Export CSV / JSON bisa ditambahkan dari response <span className="text-zinc-200">prediction</span> dan <span className="text-zinc-200">stock_strategy</span> yang sudah tersedia.
          </div>
        </div>
      </section>
    </div>
  );
}
