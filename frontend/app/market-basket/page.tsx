'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  
  Download,
  Layers,
  
  RefreshCw,
  Sparkles,
  TrendingUp,
  Shield,
  
  ArrowRightLeft,
  Cpu,
} from 'lucide-react';
import { insightApi, marketBasketApi } from '../services/api';
import type { MarketBasketRule } from '../types';

type GeminiMarketBasketResponse = Awaited<ReturnType<typeof insightApi.getGeminiMarketBasket>>;
type PriorityTone = 'high' | 'medium' | 'low';

const priorityTone: Record<PriorityTone, { label: string; badge: string; chip: string; progress: string }> = {
  high: {
    label: 'PRIORITAS TINGGI',
    badge: 'bg-rose-500/10 text-rose-400 border-rose-500/20 shadow-rose-500/5',
    chip: 'bg-rose-500/15 text-rose-300 border-rose-500/20',
    progress: 'bg-gradient-to-r from-rose-500 to-red-500 shadow-lg shadow-rose-500/50',
  },
  medium: {
    label: 'PRIORITAS SEDANG',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-amber-500/5',
    chip: 'bg-amber-500/15 text-amber-300 border-amber-500/20',
    progress: 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-lg shadow-amber-500/50',
  },
  low: {
    label: 'PRIORITAS RENDAH',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-emerald-500/5',
    chip: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20',
    progress: 'bg-gradient-to-r from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/50',
  },
};

function normalizePriority(priority: string): PriorityTone {
  const p = priority?.toLowerCase();
  if (p === 'high' || p === 'critical' || p === 'prioritas tinggi') return 'high';
  if (p === 'medium' || p === 'warning' || p === 'prioritas sedang') return 'medium';
  return 'low';
}

function exportCsv(rows: GeminiMarketBasketResponse['distribution_recommendations']) {
  const header = ['Warehouse Location', 'Product Category', 'Recommended Qty', 'Priority', 'Reason'];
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
  const [page, setPage] = useState(1);
  const itemsPerPage = 5;
  const [rules, setRules] = useState<MarketBasketRule[]>([]);

  const fetchFPGrowthRules = async () => {
    try {
      const r = await marketBasketApi.getRules('Central', 0.02, 0.25);
      setRules(r || []);
    } catch (err) {
      console.error('Failed to fetch FP-Growth rules', err);
      setRules([]);
    }
  };

  const fetchGeminiBasket = async () => {
    setLoading(true);
    try {
      const data = await insightApi.getGeminiMarketBasket();
      setAnalysis(data);
      setToastMessage('Gemini market basket berhasil dimuat.');
      window.setTimeout(() => setToastMessage(null), 2500);
    } catch (error) {
      console.error('Error fetching Gemini Market Basket:', error);
      setToastMessage('Gagal memuat hasil Gemini. Menggunakan fallback lokal.');
      window.setTimeout(() => setToastMessage(null), 2500);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      await fetchGeminiBasket();
      await fetchFPGrowthRules();
    })();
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

  // Paginated rules table
  const paginatedRecommendations = useMemo(() => {
    const startIdx = (page - 1) * itemsPerPage;
    return filteredRecommendations.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredRecommendations, page]);

  const totalPages = Math.max(1, Math.ceil(filteredRecommendations.length / itemsPerPage));

  const handleApplyStrategy = (label: string) => {
    setToastMessage(`Strategi diterapkan: ${label}`);
    window.setTimeout(() => setToastMessage(null), 2500);
  };

  const handleExport = () => {
    if (!analysis) return;
    exportCsv(filteredRecommendations);
  };

  return (
    <div className="space-y-8 relative pb-12">
      {/* Dynamic Background Glows */}
      <div className="absolute top-0 right-1/4 -z-15 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/3 left-10 -z-15 h-96 w-96 rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none" />

      {/* ── Header & Workspace Controls ── */}
      <div className="flex flex-col gap-4 rounded-3xl border border-zinc-850 bg-gradient-to-br from-zinc-950 via-zinc-950 to-slate-950 p-6 shadow-xl relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
          <Sparkles size={14} className="animate-pulse" /> Gemini AI Market Basket
        </div>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between relative z-10">
          <div>
            <h2 className="text-2xl font-black text-white bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
              Rekomendasi Distribusi AI
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-zinc-400 leading-relaxed">
              Analisis asosiasi keranjang pasar (MBA) terintegrasi dengan model generator **FP-Growth** dan **Google Gemini AI** untuk menyusun strategi pasokan cerdas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-850/80 bg-zinc-950/80 p-3 backdrop-blur-md">
            <label className="flex flex-col gap-1 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
              Warehouse Location
              <select
                value={selectedLocation}
                onChange={e => {
                  setSelectedLocation(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs font-semibold text-zinc-150 outline-none focus:border-cyan-500 transition-all"
              >
                {availableRegions.map(location => (
                  <option key={`location-${location}`} value={location}>
                    {location === 'all' ? 'Semua Lokasi' : `${location} Hub`}
                  </option>
                ))}
              </select>
            </label>

            <button
              onClick={fetchGeminiBasket}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 px-4 py-2.5 text-xs font-bold text-white transition-all shadow-md shadow-indigo-600/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 self-end"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Memuat Gemini...' : 'Refresh Gemini'}
            </button>
          </div>
        </div>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="rounded-2xl border border-teal-500/20 bg-teal-500/10 p-4 text-xs font-semibold text-teal-300 shadow-md animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-teal-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* ── Main Layout Grid ── */}
      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        
        {/* LEFT COLUMN: Recommendations & Executive Summary */}
        <div className="space-y-6">
          <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-xl relative">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Cpu size={16} className="text-cyan-400" /> Rekomendasi Distribusi AI
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">Dihasilkan oleh kombinasi aturan asosiasi FP-Growth dan Large Language Model.</p>
              </div>
              <button
                onClick={handleExport}
                disabled={loading || filteredRecommendations.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 px-3.5 py-2 text-xs font-bold text-zinc-300 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download size={13} /> Export CSV
              </button>
            </div>

            {/* Skeletons Loading */}
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="rounded-2xl border border-zinc-900 bg-zinc-950 p-5 space-y-4 animate-pulse">
                    <div className="h-4 w-1/3 bg-zinc-800 rounded" />
                    <div className="space-y-2">
                      <div className="h-5 w-2/3 bg-zinc-800 rounded" />
                      <div className="h-3 w-1/2 bg-zinc-800 rounded" />
                    </div>
                    <div className="h-2 w-full bg-zinc-900 rounded-full" />
                    <div className="h-8 w-full bg-zinc-900 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredRecommendations.map((item, index) => {
                  const tone = normalizePriority(item.priority);
                  const palette = priorityTone[tone];
                  const Icon = tone === 'high' ? Sparkles : tone === 'medium' ? TrendingUp : Shield;

                  return (
                    <article
                      key={`${item.region}-${item.product_category}-${index}`}
                      className="rounded-2xl border border-zinc-850 bg-zinc-950/60 p-5 shadow-md flex flex-col justify-between hover:border-zinc-700/80 transition-all duration-300 group hover:shadow-indigo-500/5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <span className={`rounded-lg border px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${palette.badge}`}>
                            {palette.label}
                          </span>
                          <Icon size={15} className="text-zinc-650 group-hover:text-cyan-400 transition-colors" />
                        </div>

                        <div className="mt-4 space-y-2.5">
                          <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                            Kategori: {item.product_category}
                          </h4>
                          <div className="flex items-center justify-between text-xs font-semibold text-zinc-400">
                            <span className="flex items-center gap-1">
                              Gudang: <span className="text-zinc-150 font-bold">{item.warehouse_location || item.region}</span>
                            </span>
                            <span className="text-indigo-400 font-extrabold bg-indigo-500/5 border border-indigo-500/10 px-2 py-0.5 rounded-lg">
                              Qty: {item.recommended_quantity}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full border border-zinc-900 bg-zinc-950 overflow-hidden">
                            <div
                              className={`h-full ${palette.progress}`}
                              style={{ width: `${Math.min(100, Math.max(10, (item.recommended_quantity / 250) * 100))}%` }}
                            />
                          </div>
                          <p className="text-xs text-zinc-450 leading-relaxed pt-1">{item.reason}</p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleApplyStrategy(`${item.product_category} - ${item.warehouse_location || item.region}`)}
                        className="mt-5 w-full rounded-xl border border-zinc-800 hover:border-zinc-700 bg-zinc-900/40 hover:bg-zinc-900/90 py-2.5 text-xs font-bold text-zinc-300 transition-all"
                      >
                        Terapkan Strategi
                      </button>
                    </article>
                  );
                })}

                {filteredRecommendations.length === 0 && (
                  <div className="rounded-2xl border border-zinc-850/60 bg-zinc-900/10 p-6 text-center text-xs text-zinc-500 sm:col-span-2">
                    <AlertTriangle className="mx-auto mb-2 text-zinc-650" size={18} />
                    Tidak ada rekomendasi alokasi AI untuk gudang terpilih.
                  </div>
                )}
              </div>
            )}

            {/* Executive Summary Narrative */}
            <div className="mt-6 rounded-2xl border border-zinc-850 bg-gradient-to-br from-zinc-950 via-zinc-900/40 to-zinc-950 p-5 relative overflow-hidden group">
              <div className="absolute top-0 right-0 h-24 w-24 rounded-full bg-indigo-500/5 blur-[50px]" />
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-450">
                <Layers size={13} className="text-indigo-400" /> Ringkasan Eksekutif AI
              </div>
              {loading ? (
                <div className="space-y-2 mt-3 animate-pulse">
                  <div className="h-3.5 w-full bg-zinc-800 rounded" />
                  <div className="h-3.5 w-5/6 bg-zinc-800 rounded" />
                  <div className="h-3.5 w-4/5 bg-zinc-800 rounded" />
                </div>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-zinc-350 font-medium whitespace-pre-line">
                  {analysis?.executive_summary || 'Menunggu hasil analisis Gemini...' }
                </p>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Urgent Alerts & Service Status */}
        <div className="space-y-6">
          {/* Urgent Alerts section */}
          <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <AlertTriangle size={16} className="text-amber-400" /> Peringatan Kritis (Urgent Alerts)
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">Kondisi mendesak yang butuh mitigasi segera.</p>
              </div>
            </div>

            <div className="space-y-3">
              {loading ? (
                [1, 2].map(i => (
                  <div key={i} className="rounded-2xl border border-zinc-900 bg-zinc-950 p-4 space-y-3 animate-pulse">
                    <div className="flex justify-between">
                      <div className="h-4 w-1/3 bg-zinc-800 rounded" />
                      <div className="h-4 w-1/4 bg-zinc-800 rounded" />
                    </div>
                    <div className="h-3 w-5/6 bg-zinc-800 rounded" />
                  </div>
                ))
              ) : (
                filteredAlerts.map((alert, index) => (
                  <div
                    key={`${alert.sku_id}-${index}`}
                    className="rounded-2xl border border-rose-500/10 hover:border-rose-500/20 bg-rose-500/5 p-4 shadow-sm animate-in fade-in-20 duration-500"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[10px] font-extrabold uppercase tracking-widest text-rose-400">
                          {alert.alert_type.toUpperCase().replace('_', ' ')}
                        </div>
                        <div className="mt-0.5 text-xs font-black text-white">{alert.sku_id}</div>
                      </div>
                      <span className="rounded-lg border border-amber-500/15 bg-amber-500/10 px-2 py-0.5 text-[9px] font-extrabold text-amber-300">
                        {alert.warehouse_location || alert.region}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-zinc-450 font-medium">{alert.description}</p>
                    <div className="mt-2.5 rounded-lg bg-zinc-900/60 border border-zinc-850 px-2.5 py-1.5 text-[11px] font-bold text-zinc-300 flex items-center gap-1.5">
                      <span className="text-[9px] font-extrabold text-cyan-400 tracking-wider">ACTION:</span>
                      {alert.action_required}
                    </div>
                  </div>
                ))
              )}

              {!loading && filteredAlerts.length === 0 && (
                <div className="rounded-2xl border border-zinc-850 bg-zinc-900/10 p-5 text-center text-xs text-zinc-500">
                  Tidak ada urgent alert untuk lokasi terpilih.
                </div>
              )}
            </div>
          </section>

          {/* Model Status Section */}
          <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-xl bg-linear-to-br from-zinc-950 to-zinc-900/20 relative">
            <h3 className="text-sm font-bold text-white mb-4">Informasi Operasional Model</h3>
            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5">
                <span className="text-zinc-500">Data Source</span>
                <span className="font-semibold text-zinc-300">inventory_data.csv</span>
              </div>
              <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5">
                <span className="text-zinc-500">AI Engine</span>
                <span className="font-bold text-cyan-400 flex items-center gap-1">
                  <Sparkles size={11} /> Google Gemini AI
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">Cache Status</span>
                <span className="rounded bg-teal-500/10 border border-teal-500/20 px-1.5 py-0.5 text-[9px] font-black text-teal-400">
                  AKTIF (6 Jam)
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ── Recommendations Detail Table ── */}
      <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-xl">
        {/* Aturan Asosiasi (FP-Growth) */}
        <div className="mb-5">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ArrowRightLeft size={16} className="text-indigo-400" /> Aturan Asosiasi (MBA)
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">Contoh: Jika beli A maka beli B — daftar aturan asosiasi teratas.</p>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          {rules.length === 0 ? (
            <div className="rounded-2xl border border-zinc-850/60 bg-zinc-900/10 p-4 text-xs text-zinc-500 sm:col-span-2">Tidak ada aturan asosiasi yang tersedia.</div>
          ) : (
            rules.slice(0, 8).map(rule => (
              <div key={rule.id} className="rounded-2xl border border-zinc-850 bg-zinc-950/60 p-4">
                <div className="text-sm font-bold text-white">Jika beli <span className="text-cyan-300">{rule.itemA_name || rule.itemA_sku_id}</span> maka beli <span className="text-cyan-300">{rule.itemB_name || rule.itemB_sku_id}</span></div>
                <div className="mt-2 text-xs text-zinc-400">Confidence: {(rule.confidence * 100).toFixed(1)}% · Support: {(rule.support * 100).toFixed(2)}%</div>
              </div>
            ))
          )}
        </div>
        <div className="mb-5">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ArrowRightLeft size={16} className="text-indigo-400" /> Detail Asosiasi Produk
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">Tabel detail hasil Gemini yang aktif dan terperinci untuk analisis distribusi.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-850 text-xs font-extrabold uppercase tracking-wider text-zinc-400 select-none">
                <th className="px-4 py-3">Warehouse Location</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Recommended Qty</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3 text-right">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 text-xs text-zinc-300 font-medium">
              {loading ? (
                [1, 2, 3].map(i => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3.5"><div className="h-4 w-20 bg-zinc-800 rounded" /></td>
                    <td className="px-4 py-3.5"><div className="h-4 w-24 bg-zinc-800 rounded" /></td>
                    <td className="px-4 py-3.5"><div className="h-4 w-12 bg-zinc-800 rounded" /></td>
                    <td className="px-4 py-3.5"><div className="h-5 w-16 bg-zinc-800 rounded" /></td>
                    <td className="px-4 py-3.5 text-right"><div className="h-4 w-40 bg-zinc-800 ml-auto rounded" /></td>
                  </tr>
                ))
              ) : (
                paginatedRecommendations.map((item, index) => {
                  const tone = normalizePriority(item.priority);
                  const palette = priorityTone[tone];

                  return (
                    <tr key={`${item.region}-${item.product_category}-row-${index}`} className="transition-all hover:bg-zinc-900/30">
                      <td className="px-4 py-4 font-bold text-white">{item.warehouse_location || item.region}</td>
                      <td className="px-4 py-4 text-zinc-200">{item.product_category}</td>
                      <td className="px-4 py-4 font-black text-indigo-400 bg-indigo-500/5 border border-indigo-500/5 rounded-lg inline-block my-2">{item.recommended_quantity}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-lg px-2.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide border ${palette.chip}`}>
                          {palette.label}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right text-zinc-450 leading-relaxed">
                        {item.reason}
                      </td>
                    </tr>
                  );
                })
              )}

              {!loading && filteredRecommendations.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-550 font-bold">
                    Tidak ada data rekomendasi Gemini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-zinc-900 pt-4 text-xs text-zinc-500">
          <span>
            Menampilkan {(page - 1) * itemsPerPage + 1} - {Math.min(page * itemsPerPage, filteredRecommendations.length)} dari {filteredRecommendations.length} item
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="cursor-pointer rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 px-3 py-1.5 font-bold text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Previous
            </button>
            <span className="font-semibold text-zinc-350 px-2 select-none">
              Halaman {page} dari {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="cursor-pointer rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 px-3 py-1.5 font-bold text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}