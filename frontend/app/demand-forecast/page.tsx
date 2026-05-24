'use client';

import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  MapPin, 
  Package, 
  Calendar, 
  RefreshCw, 
  Download, 
  CheckCircle2,
  Zap,
  Target,
  Sparkles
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
import { forecastApi } from '../services/api';

export default function DemandForecast() {
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [forecastWindow, setForecastWindow] = useState<string>('30d');
  
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [chartData, setChartData] = useState<any[]>([]);

  const fetchForecast = async () => {
    setLoading(true);
    try {
      // Map selector values to actual backend parameters
      const data = await forecastApi.getForecastData(selectedCategory, selectedRegion);
      
      // Let's reformat data to line chart format expected
      // Since getForecastData returns an array of dates, we can map them:
      const mapped = data.map(item => {
        const row: any = { name: item.date };
        if (item.actualSales !== undefined) {
          row.Actual = item.actualSales;
        }
        row.Forecast = item.forecastedDemand;
        row.Lower = item.confidenceLower;
        row.Upper = item.confidenceUpper;
        return row;
      });
      setChartData(mapped);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForecast();
  }, [selectedRegion, selectedCategory]);

  const handleUpdateForecast = () => {
    setLoading(true);
    fetchForecast().then(() => {
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    });
  };

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div>
        <h2 className="text-xl font-bold text-white">Demand Forecast Projections</h2>
        <p className="text-xs text-zinc-500 font-medium mt-1">AI-driven predictive demand modeling across global regional hubs</p>
      </div>

      {/* Filter / Action Toolbar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl border border-zinc-850 bg-zinc-950 p-4">
        {/* Region selector */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-zinc-500 uppercase">Region</label>
          <select 
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All Regions (Indonesia)</option>
            <option value="jkt">Jakarta (DKI)</option>
            <option value="bdg">Bandung (Jabar)</option>
            <option value="sby">Surabaya (Jatim)</option>
            <option value="mdn">Medan (Sumut)</option>
          </select>
        </div>

        {/* Category selector */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-zinc-500 uppercase">Category</label>
          <select 
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="all">All Categories</option>
            <option value="elec">Electronics</option>
            <option value="apparel">Apparel</option>
            <option value="fmcg">FMCG</option>
            <option value="auto">Automotive</option>
          </select>
        </div>

        {/* Forecast Window */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[10px] font-bold text-zinc-500 uppercase">Forecast Window</label>
          <select 
            value={forecastWindow}
            onChange={(e) => setForecastWindow(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="30d">Next 30 Days (Predictive)</option>
            <option value="60d">Next 60 Days (Predictive)</option>
            <option value="90d">Next 90 Days (Predictive)</option>
          </select>
        </div>

        {/* Update Button */}
        <div className="flex items-end">
          <button 
            onClick={handleUpdateForecast}
            disabled={loading}
            className="w-full flex h-9 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-all cursor-pointer shadow-md disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Update Forecast
          </button>
        </div>
      </div>

      {/* Toast message */}
      {showToast && (
        <div className="rounded-xl bg-teal-500/10 border border-teal-500/20 p-4 text-xs text-teal-400 font-semibold flex items-center gap-2 animate-fade-in shadow-md">
          <CheckCircle2 size={16} />
          <span>Forecast models successfully re-trained with latest database transactions!</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Avg Demand Prediction */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Avg. Demand Prediction</span>
            <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-400">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <h3 className="text-2xl font-bold text-white">4,820 <span className="text-xs text-zinc-500 font-normal">units/day</span></h3>
          </div>
          <p className="text-[10px] text-emerald-500 font-bold mt-1">↗ +12.4% vs last mo.</p>
        </div>

        {/* Forecast Accuracy */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Forecast Accuracy</span>
            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-400">
              <Target size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-white">94.2%</h3>
            <p className="text-[10px] text-zinc-500 mt-1">Last 7 days benchmark</p>
          </div>
        </div>

        {/* Peak Demand Day */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">Peak Demand Day</span>
            <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400">
              <Calendar size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-white">Oct 14</h3>
            <p className="text-[10px] text-zinc-500 mt-1">Projected volume: 6.2k</p>
          </div>
        </div>

        {/* AI Confidence Score */}
        <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">AI Confidence Score</span>
            <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
              <Zap size={16} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-emerald-400">High</h3>
            <p className="text-[10px] text-zinc-500 mt-1">Robust data coverage</p>
          </div>
        </div>
      </div>

      {/* Main forecast graph */}
      <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
        <div className="mb-6">
          <h3 className="text-base font-bold text-white">Prediksi Demand 30 Hari ke Depan</h3>
          <p className="text-xs text-zinc-500">Multivariate regression analysis across 4 key regional hubs.</p>
        </div>

        <div className="h-96 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} tickLine={false} />
              <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#09090b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: 8 }}
                labelClassName="font-bold text-xs"
              />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
              <Line name="Actual Sales" type="monotone" dataKey="Actual" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              <Line name="Forecasted Demand" type="monotone" dataKey="Forecast" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
              <Line name="Confidence Lower" type="monotone" dataKey="Lower" stroke="#6b7280" strokeDasharray="3 3" strokeWidth={1} dot={false} />
              <Line name="Confidence Upper" type="monotone" dataKey="Upper" stroke="#6b7280" strokeDasharray="3 3" strokeWidth={1} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Table: Regional Forecast Granularity */}
      <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Regional Forecast Granularity</h3>
            <p className="text-xs text-zinc-500">Detailed item-level prediction analysis and trend indicators.</p>
          </div>
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-900 transition-all cursor-pointer">
            <Download size={14} /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-850 text-xs text-zinc-400 font-bold uppercase">
                <th className="py-3 px-4">Region</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Predicted Qty</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4 text-right">Trend</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 text-xs text-zinc-300">
              {/* Row 1 */}
              <tr className="hover:bg-zinc-900/30 transition-colors">
                <td className="py-3.5 px-4 font-bold text-white">Jakarta (DKI)</td>
                <td className="py-3.5 px-4">
                  <span className="rounded bg-indigo-500/10 px-2 py-0.5 text-[9px] font-bold text-indigo-400 border border-indigo-500/20">
                    ELECTRONICS
                  </span>
                </td>
                <td className="py-3.5 px-4 font-bold text-zinc-200">124,500</td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 rounded-full bg-zinc-900 overflow-hidden border border-zinc-850">
                      <div className="h-full bg-blue-600" style={{ width: '92%' }}></div>
                    </div>
                    <span className="font-bold text-zinc-400">92%</span>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-emerald-500">8.4% ↗</td>
              </tr>

              {/* Row 2 */}
              <tr className="hover:bg-zinc-900/30 transition-colors">
                <td className="py-3.5 px-4 font-bold text-white">Bandung (Jabar)</td>
                <td className="py-3.5 px-4">
                  <span className="rounded bg-teal-500/10 px-2 py-0.5 text-[9px] font-bold text-teal-400 border border-teal-500/20">
                    APPAREL
                  </span>
                </td>
                <td className="py-3.5 px-4 font-bold text-zinc-200">86,210</td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 rounded-full bg-zinc-900 overflow-hidden border border-zinc-850">
                      <div className="h-full bg-blue-650" style={{ width: '78%' }}></div>
                    </div>
                    <span className="font-bold text-zinc-400">78%</span>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-rose-500">2.1% ↘</td>
              </tr>

              {/* Row 3 */}
              <tr className="hover:bg-zinc-900/30 transition-colors">
                <td className="py-3.5 px-4 font-bold text-white">Surabaya (Jatim)</td>
                <td className="py-3.5 px-4">
                  <span className="rounded bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold text-amber-400 border border-amber-500/20">
                    FMCG
                  </span>
                </td>
                <td className="py-3.5 px-4 font-bold text-zinc-200">242,000</td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 rounded-full bg-zinc-900 overflow-hidden border border-zinc-850">
                      <div className="h-full bg-blue-600" style={{ width: '88%' }}></div>
                    </div>
                    <span className="font-bold text-zinc-400">88%</span>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-emerald-500">15.2% ↗</td>
              </tr>

              {/* Row 4 */}
              <tr className="hover:bg-zinc-900/30 transition-colors">
                <td className="py-3.5 px-4 font-bold text-white">Medan (Sumut)</td>
                <td className="py-3.5 px-4">
                  <span className="rounded bg-purple-500/10 px-2 py-0.5 text-[9px] font-bold text-purple-400 border border-purple-500/20">
                    AUTOMOTIVE
                  </span>
                </td>
                <td className="py-3.5 px-4 font-bold text-zinc-200">42,900</td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 rounded-full bg-zinc-900 overflow-hidden border border-zinc-850">
                      <div className="h-full bg-blue-650" style={{ width: '64%' }}></div>
                    </div>
                    <span className="font-bold text-zinc-400">64%</span>
                  </div>
                </td>
                <td className="py-3.5 px-4 text-right font-bold text-zinc-500">0.5% —</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer pagination */}
        <div className="mt-4 flex items-center justify-between border-t border-zinc-900 pt-4 text-xs text-zinc-500">
          <span>Showing 4 of 24 filtered regions</span>
          <div className="flex items-center gap-1">
            <button className="rounded bg-zinc-900 px-2.5 py-1 font-semibold text-white border border-zinc-850 hover:bg-zinc-800 cursor-pointer">&lt;</button>
            <button className="rounded bg-blue-600 px-2.5 py-1 font-semibold text-white cursor-pointer">1</button>
            <button className="rounded bg-zinc-900 px-2.5 py-1 font-semibold text-zinc-400 hover:bg-zinc-800 cursor-pointer">2</button>
            <button className="rounded bg-zinc-900 px-2.5 py-1 font-semibold text-zinc-400 hover:bg-zinc-800 cursor-pointer">3</button>
            <button className="rounded bg-zinc-900 px-2.5 py-1 font-semibold text-white border border-zinc-850 hover:bg-zinc-800 cursor-pointer">&gt;</button>
          </div>
        </div>
      </div>
    </div>
  );
}
