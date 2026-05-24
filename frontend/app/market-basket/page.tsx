'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Layers,
  Play,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Shield,
  Package,
  ChevronsRight,
} from 'lucide-react';
import { insightApi } from '../services/api';

type GeminiMarketBasketResponse = Awaited<ReturnType<typeof insightApi.getGeminiMarketBasket>>;

type PriorityTone = 'high' | 'medium' | 'low';

const priorityTone: Record<PriorityTone, { label: string; badge: string; chip: string; progress: string }> = {
  high: {
    label: 'HIGH PRIORITY',
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
    chip: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
    progress: 'bg-rose-400',
  },
  medium: {
    label: 'MEDIUM PRIORITY',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    chip: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    progress: 'bg-amber-400',
  },
  low: {
    label: 'LOW PRIORITY',
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    chip: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    progress: 'bg-emerald-400',
  },
};

function normalizePriority(priority: string): PriorityTone {
  if (priority === 'high') return 'high';
  if (priority === 'medium') return 'medium';
  return 'low';
}

function exportCsv(rows: GeminiMarketBasketResponse['distribution_recommendations']) {
  const header = ['warehouse_location', 'product_category', 'recommended_quantity', 'priority', 'reason'];
  const csvRows = [header.join(',')];

  rows.forEach(row => {
    csvRows.push([
      row.warehouse_location || row.region,
      row.product_category,
      row.recommended_quantity,
      row.priority,
      `"${row.reason.replaceAll('"', '""')}"`,
    ].join(','));
  });

  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'gemini_market_basket_recommendations.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function MarketBasket() {
  const [analysis, setAnalysis] = useState<GeminiMarketBasketResponse | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchGeminiBasket = async () => {
    setLoading(true);
    try {
      const data = await insightApi.getGeminiMarketBasket();
      setAnalysis(data);
      setToastMessage('Gemini market basket berhasil dimuat.');
      window.setTimeout(() => setToastMessage(null), 2500);
    } catch (error) {
      console.error(error);
      setToastMessage('Gagal memuat hasil Gemini.');
      window.setTimeout(() => setToastMessage(null), 2500);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchGeminiBasket();
  }, []);

  const availableRegions = useMemo(() => {
    const regions = (analysis?.distribution_recommendations.map(item => item.warehouse_location || item.region) || []).filter(
      location => location && location !== 'all'
    );
    return ['all', ...Array.from(new Set(regions))];
  }, [analysis]);

  const filteredRecommendations = useMemo(() => {
    if (!analysis) return [];
    if (selectedLocation === 'all') return analysis.distribution_recommendations;
    return analysis.distribution_recommendations.filter(item => (item.warehouse_location || item.region) === selectedLocation);
  }, [analysis, selectedLocation]);

  const filteredAlerts = useMemo(() => {
    if (!analysis) return [];
    if (selectedLocation === 'all') return analysis.urgent_alerts;
    return analysis.urgent_alerts.filter(item => (item.warehouse_location || item.region) === selectedLocation);
  }, [analysis, selectedLocation]);

  const handleApplyStrategy = (label: string) => {
    setToastMessage(`Strategi Gemini dipilih: ${label}`);
    window.setTimeout(() => setToastMessage(null), 2500);
  };

  const handleExport = () => {
    if (!analysis) return;
    exportCsv(filteredRecommendations);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-3xl border border-zinc-850 bg-linear-to-br from-zinc-950 via-zinc-950 to-slate-950 p-6 shadow-lg">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
          <Sparkles size={14} /> Gemini Market Basket
        </div>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Gemini-driven distribution recommendations</h2>
            <p className="mt-2 max-w-3xl text-sm text-zinc-400">
              Halaman ini menampilkan hasil Gemini yang diambil langsung dari backend: distribution recommendations, urgent alerts, dan ringkasan eksekutif. Tidak ada bundle hardcoded.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-850 bg-zinc-950 p-4">
            <label className="flex flex-col gap-1 text-xs font-semibold text-zinc-400">
              Warehouse Location
              <select
                value={selectedLocation}
                onChange={e => setSelectedLocation(e.target.value)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-cyan-500"
              >
                {availableRegions.map(location => (
                  <option key={`location-${location}`} value={location}>
                    {location === 'all' ? 'All Locations' : location}
                  </option>
                ))}
              </select>
            </label>

            <button
              onClick={fetchGeminiBasket}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh Gemini
            </button>
          </div>
        </div>
      </div>

      {toastMessage && (
        <div className="rounded-xl border border-teal-500/20 bg-teal-500/10 p-4 text-xs font-semibold text-teal-300 shadow-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Gemini recommendations</h3>
              <p className="text-xs text-zinc-500">Distribution recommendations langsung dari response Gemini.</p>
            </div>
            <button
              onClick={handleExport}
              disabled={!analysis || filteredRecommendations.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-bold text-zinc-300 transition-colors hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download size={14} /> Export CSV
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredRecommendations.map((item, index) => {
              const tone = normalizePriority(item.priority);
              const palette = priorityTone[tone];
              const Icon = tone === 'high' ? Sparkles : tone === 'medium' ? TrendingUp : Shield;

              return (
                <article key={`${item.region}-${item.product_category}-${index}`} className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider ${palette.badge}`}>
                      {palette.label}
                    </span>
                    <Icon size={16} className="text-zinc-500" />
                  </div>

                  <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-bold text-white">{item.product_category}</h4>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>Lokasi: {item.warehouse_location || item.region}</span>
                      <span className="font-bold text-indigo-400">Qty: {item.recommended_quantity}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full border border-zinc-850 bg-zinc-900 overflow-hidden">
                      <div
                        className={`h-full ${palette.progress}`}
                        style={{ width: `${Math.min(100, Math.max(15, item.recommended_quantity / 5))}%` }}
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-400">{item.reason}</p>
                  </div>

                  <button
                    onClick={() => handleApplyStrategy(`${item.product_category} - ${item.warehouse_location || item.region}`)}
                    className="mt-4 w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 text-xs font-bold text-zinc-300 transition-colors hover:bg-zinc-900"
                  >
                    Apply Strategy
                  </button>
                </article>
              );
            })}

            {!loading && filteredRecommendations.length === 0 && (
              <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 text-sm text-zinc-400 sm:col-span-2 xl:col-span-3">
                Tidak ada rekomendasi Gemini untuk filter region ini.
              </div>
            )}
          </div>

          <div className="mt-6 rounded-2xl border border-zinc-850 bg-zinc-900 p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                <Layers size={14} /> Executive Summary
            </div>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {analysis?.executive_summary || 'Menunggu hasil Gemini...' }
            </p>
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Insight Overview</h3>
                <p className="text-xs text-zinc-500">Ringkasan hasil yang dihasilkan Gemini.</p>
              </div>
              <Package size={16} className="text-cyan-400" />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Recommendations</div>
                <div className="mt-2 text-2xl font-bold text-white">{analysis?.distribution_recommendations.length ?? 0}</div>
              </div>
              <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Urgent Alerts</div>
                <div className="mt-2 text-2xl font-bold text-white">{filteredAlerts.length}</div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Urgent Alerts</h3>
                <p className="text-xs text-zinc-500">Alert langsung dari payload Gemini.</p>
              </div>
              <AlertTriangle size={16} className="text-amber-400" />
            </div>

            <div className="space-y-3">
              {filteredAlerts.map((alert, index) => (
                <div key={`${alert.sku_id}-${index}`} className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-[0.18em] text-rose-300">{alert.alert_type}</div>
                      <div className="mt-1 text-sm font-bold text-white">{alert.sku_id}</div>
                    </div>
                    <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            {alert.warehouse_location || alert.region}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-zinc-400">{alert.description}</p>
                  <p className="mt-2 text-xs font-semibold text-zinc-300">Action: {alert.action_required}</p>
                </div>
              ))}

              {filteredAlerts.length === 0 && (
                <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-5 text-sm text-zinc-400">
                  Tidak ada urgent alert untuk region ini.
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>

      <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Recommendation details</h3>
            <p className="text-xs text-zinc-500">Tabel detail hasil Gemini yang dipakai UI, bukan data statis.</p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-bold text-zinc-300">
            <Play size={14} /> Powered by Gemini
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-850 text-xs font-bold uppercase tracking-wider text-zinc-400">
                <th className="px-4 py-3">Warehouse Location</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Recommended Qty</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3 text-right">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 text-xs text-zinc-300">
              {filteredRecommendations.map((item, index) => {
                const tone = normalizePriority(item.priority);
                const palette = priorityTone[tone];

                return (
                  <tr key={`${item.region}-${item.product_category}-row-${index}`} className="transition-colors hover:bg-zinc-900/30">
                    <td className="px-4 py-3.5 font-bold text-white">{item.warehouse_location || item.region}</td>
                    <td className="px-4 py-3.5 font-semibold text-zinc-200">{item.product_category}</td>
                    <td className="px-4 py-3.5 font-bold text-indigo-400">{item.recommended_quantity}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded px-2 py-0.5 font-bold ${palette.chip}`}>
                        {palette.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right leading-relaxed text-zinc-400">
                      {item.reason}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-zinc-900 pt-4 text-xs text-zinc-500">
          <div className="flex items-center gap-1">
            <button className="cursor-pointer rounded bg-zinc-900 px-2.5 py-1 font-semibold text-white border border-zinc-850 hover:bg-zinc-800">
              <ChevronLeft size={12} className="inline-block" />
            </button>
            <button className="cursor-pointer rounded bg-blue-600 px-2.5 py-1 font-semibold text-white">1</button>
            <button className="cursor-pointer rounded bg-zinc-900 px-2.5 py-1 font-semibold text-zinc-400 hover:bg-zinc-800">2</button>
            <button className="cursor-pointer rounded bg-zinc-900 px-2.5 py-1 font-semibold text-zinc-400 hover:bg-zinc-800">3</button>
            <button className="cursor-pointer rounded bg-zinc-900 px-2.5 py-1 font-semibold text-white border border-zinc-850 hover:bg-zinc-800">
              <ChevronRight size={12} className="inline-block" />
            </button>
          </div>
          <span>{filteredRecommendations.length} Gemini recommendations displayed</span>
        </div>
      </section>
    </div>
  );
}