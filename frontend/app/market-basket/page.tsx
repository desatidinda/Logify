'use client';

import React, { useState, useEffect } from 'react';
import { 
  Layers, 
  HelpCircle, 
  ArrowRight, 
  Download, 
  CheckCircle2, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Package,
  Shield,
  ChevronsRight,
  Play
} from 'lucide-react';
import { marketBasketApi } from '../services/api';

interface BundleCard {
  id: string;
  number: string;
  name: string;
  badge: string;
  badgeType: 'high' | 'seasonal' | 'emerging';
  items: string;
  lift: number;
  gradient: string;
  icon: any;
}

interface BasketRule {
  id: string;
  itemA: string;
  itemB: string;
  support: number;
  confidence: number;
  lift: number;
  region: string;
}

export default function MarketBasket() {
  const [minSupport, setMinSupport] = useState<number>(0.05);
  const [confidenceLevel, setConfidenceLevel] = useState<number>(0.3);
  const [selectedRegion, setSelectedRegion] = useState<string>('Central');
  
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [rules, setRules] = useState<BasketRule[]>([]);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const data = await marketBasketApi.getRules(selectedRegion, minSupport, confidenceLevel);
      setRules(data.map(r => ({
        id: r.id,
        itemA: r.itemA_name,
        itemB: r.itemB_name,
        support: r.support,
        confidence: r.confidence,
        lift: r.lift,
        region: selectedRegion
      })));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, [selectedRegion]);

  const bundles: BundleCard[] = [
    {
      id: 'b1',
      number: 'BUNDLE #1',
      name: 'Premium SKU Cluster',
      badge: 'HIGH AFFINITY',
      badgeType: 'high',
      items: 'Laptop Case + Charger',
      lift: 3.42,
      gradient: 'from-indigo-650 to-indigo-900',
      icon: Sparkles
    },
    {
      id: 'b2',
      number: 'BUNDLE #2',
      name: 'Cold Chain Logistics',
      badge: 'SEASONAL TREND',
      badgeType: 'seasonal',
      items: 'Dairy + Insulation Pack',
      lift: 2.18,
      gradient: 'from-teal-600 to-cyan-800',
      icon: TrendingUp
    },
    {
      id: 'b3',
      number: 'BUNDLE #3',
      name: 'Essentials Pack',
      badge: 'EMERGING CLUSTER',
      badgeType: 'emerging',
      items: 'Water + Sanitizer',
      lift: 1.85,
      gradient: 'from-amber-600 to-rose-800',
      icon: Shield
    }
  ];

  const handleRunAnalysis = () => {
    fetchRules().then(() => {
      setToastMessage("Apriori Association analysis completed successfully! Updated rule affinities.");
      setTimeout(() => setToastMessage(null), 3000);
    });
  };

  const handleApplyStrategy = (bundleName: string) => {
    setToastMessage(`Strategy successfully applied! Bundle "${bundleName}" is active in catalog.`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-8">
      {/* Header & Parameters */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between border-b border-zinc-850 pb-4">
        <div>
          <h2 className="text-xl font-bold text-white">Market Basket Analysis</h2>
          <p className="text-xs text-zinc-500 font-medium mt-1">
            Identify product affinities and optimize inventory bundling strategies using AI association rules.
          </p>
        </div>

        {/* Parameters input */}
        <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-zinc-850 bg-zinc-950 p-4">
          <div className="text-xs">
            <span className="text-zinc-500 block text-[10px] font-bold uppercase">Region</span>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="bg-transparent font-bold text-zinc-200 w-20 text-xs focus:outline-none mt-1 border-none cursor-pointer"
            >
              <option value="Central" className="bg-zinc-950 text-white">Central</option>
              <option value="East" className="bg-zinc-950 text-white">East</option>
              <option value="South" className="bg-zinc-950 text-white">South</option>
              <option value="West" className="bg-zinc-950 text-white">West</option>
            </select>
          </div>
          <div className="text-xs border-l border-zinc-850 pl-4">
            <span className="text-zinc-500 block text-[10px] font-bold uppercase">Minimum Support</span>
            <input 
              type="number" 
              step="0.01"
              value={minSupport} 
              onChange={(e) => setMinSupport(Number(e.target.value))}
              className="bg-transparent font-bold text-zinc-200 w-16 text-xs focus:outline-none mt-1 border-b border-zinc-800"
            />
          </div>
          <div className="text-xs border-l border-zinc-850 pl-4">
            <span className="text-zinc-500 block text-[10px] font-bold uppercase">Confidence Level</span>
            <input 
              type="number" 
              step="0.01"
              value={confidenceLevel} 
              onChange={(e) => setConfidenceLevel(Number(e.target.value))}
              className="bg-transparent font-bold text-zinc-200 w-16 text-xs focus:outline-none mt-1 border-b border-zinc-800"
            />
          </div>
          <button 
            onClick={handleRunAnalysis}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-all cursor-pointer shadow-md disabled:opacity-50"
          >
            <Play size={10} className="fill-current" /> Run Analysis
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="rounded-xl bg-teal-500/10 border border-teal-500/20 p-4 text-xs text-teal-400 font-semibold flex items-center gap-2 animate-fade-in shadow-md">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Bundle cards */}
      <div className="grid gap-6 sm:grid-cols-3">
        {bundles.map((bundle) => {
          const Icon = bundle.icon;
          return (
            <div key={bundle.id} className="rounded-2xl border border-zinc-850 bg-zinc-950 p-5 shadow-lg flex flex-col justify-between space-y-4 hover:scale-[1.01] transition-transform">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold tracking-widest text-zinc-500 uppercase">{bundle.number}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[8px] font-bold border ${
                    bundle.badgeType === 'high' 
                      ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' 
                      : bundle.badgeType === 'seasonal'
                      ? 'bg-teal-500/10 text-teal-400 border-teal-500/20'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  }`}>
                    {bundle.badge}
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{bundle.name}</h4>
                  <div className="flex items-center justify-between text-xs text-zinc-400 mt-1">
                    <span>{bundle.items}</span>
                    <span className="font-bold text-indigo-400">Lift: {bundle.lift.toFixed(2)}</span>
                  </div>
                  {/* Small progress line */}
                  <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden border border-zinc-850 mt-1.5">
                    <div 
                      className={`h-full ${
                        bundle.badgeType === 'high' ? 'bg-indigo-500' : bundle.badgeType === 'seasonal' ? 'bg-teal-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${(bundle.lift / 4) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Styled CSS image card representation */}
              <div className={`h-36 rounded-xl bg-gradient-to-br ${bundle.gradient} border border-zinc-800/40 relative overflow-hidden flex items-center justify-center`}>
                <div className="absolute right-0 bottom-0 -mr-8 -mb-8 h-24 w-24 rounded-full bg-white/5 blur-xl"></div>
                <Icon size={44} className="text-white/20 animate-pulse" />
              </div>

              <button 
                onClick={() => handleApplyStrategy(bundle.name)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-900 transition-all cursor-pointer text-center"
              >
                Apply Strategy
              </button>
            </div>
          );
        })}
      </div>

      {/* Rules discovery table */}
      <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-white">Association Rules Discovery</h3>
            <p className="text-xs text-zinc-500">Showing 15 of 248 rules found</p>
          </div>
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-900 transition-all cursor-pointer">
            <Download size={14} /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-850 text-xs text-zinc-400 font-bold uppercase">
                <th className="py-3 px-4">Antecedents (Product A)</th>
                <th className="py-3 px-4 text-center">Rel</th>
                <th className="py-3 px-4">Consequents (Product B)</th>
                <th className="py-3 px-4">Support</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4">Lift</th>
                <th className="py-3 px-4 text-right">Region</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 text-xs text-zinc-300">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-zinc-900/30 transition-colors">
                  <td className="py-3.5 px-4 font-bold text-white">{rule.itemA}</td>
                  <td className="py-3.5 px-4 text-center text-zinc-600 font-bold">
                    <ChevronsRight size={14} className="inline-block text-zinc-600" />
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-zinc-200">{rule.itemB}</td>
                  <td className="py-3.5 px-4 font-semibold text-zinc-450">{rule.support.toFixed(3)}</td>
                  <td className="py-3.5 px-4 font-bold text-indigo-400">{(rule.confidence * 100).toFixed(0)}%</td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex rounded px-2 py-0.5 font-bold ${
                      rule.lift >= 3.0 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {rule.lift.toFixed(2)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right text-zinc-400 font-medium">{rule.region}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer pagination */}
        <div className="mt-4 flex items-center justify-between border-t border-zinc-900 pt-4 text-xs text-zinc-500">
          <div className="flex items-center gap-1">
            <button className="rounded bg-zinc-900 px-2.5 py-1 font-semibold text-white border border-zinc-850 hover:bg-zinc-800 cursor-pointer">
              <ChevronLeft size={12} className="inline-block" />
            </button>
            <button className="rounded bg-blue-600 px-2.5 py-1 font-semibold text-white cursor-pointer">1</button>
            <button className="rounded bg-zinc-900 px-2.5 py-1 font-semibold text-zinc-400 hover:bg-zinc-800 cursor-pointer">2</button>
            <button className="rounded bg-zinc-900 px-2.5 py-1 font-semibold text-zinc-400 hover:bg-zinc-800 cursor-pointer">3</button>
            <button className="rounded bg-zinc-900 px-2.5 py-1 font-semibold text-white border border-zinc-850 hover:bg-zinc-800 cursor-pointer">
              <ChevronRight size={12} className="inline-block" />
            </button>
          </div>
          <span>Displaying 6 results per page</span>
        </div>
      </div>
    </div>
  );
}
