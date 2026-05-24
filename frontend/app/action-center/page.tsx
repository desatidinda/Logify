'use client';

import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Check, 
  X as CloseIcon, 
  Edit2, 
  AlertTriangle, 
  CheckCircle2, 
  Truck, 
  Home, 
  ClipboardList,
  Info
} from 'lucide-react';
import { actionCenterApi } from '../services/api';

interface ActionIntervention {
  id: string;
  qty: number;
  productName: string;
  destination: string;
  reason: string;
  badge: 'HIGH IMPACT' | 'URGENT INTERVENTION' | 'OPPORTUNITY';
  status: 'pending' | 'disetujui' | 'ditolak';
  type: 'truck' | 'warehouse' | 'clipboard';
}

export default function ActionCenter() {
  const [interventions, setInterventions] = useState<ActionIntervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'disetujui' | 'ditolak'>('pending');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeItem, setActiveItem] = useState<ActionIntervention | null>(null);
  const [modalQty, setModalQty] = useState<number>(0);
  const [modalBadge, setModalBadge] = useState<ActionIntervention['badge']>('HIGH IMPACT');

  const fetchRecommendations = async () => {
    try {
      const data = await actionCenterApi.getActionItems();
      const mapped: ActionIntervention[] = data.map((item, idx) => {
        // Map types/badging
        let badge: ActionIntervention['badge'] = 'HIGH IMPACT';
        if (item.severity === 'critical') badge = 'URGENT INTERVENTION';
        else if (item.severity === 'info') badge = 'OPPORTUNITY';

        // Extract qty and destination
        const matchQty = item.message.match(/(\d+)\s+unit/);
        const qty = matchQty ? parseInt(matchQty[1]) : 150;
        
        const matchRegion = item.message.match(/ke\s+(\w+)/);
        const destination = matchRegion ? matchRegion[1] : 'Central';

        const nameMatch = item.message.match(/kategori\s+(\w+)/);
        const productName = nameMatch ? nameMatch[1] : 'Supply Item';

        return {
          id: item.id || `REC-${idx}`,
          qty,
          productName,
          destination,
          reason: item.message,
          badge,
          status: item.status === 'resolved' ? 'disetujui' : 'pending',
          type: item.type === 'reorder' ? 'warehouse' : 'truck'
        };
      });
      setInterventions(mapped);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleApprove = async (id: string, name: string) => {
    try {
      await actionCenterApi.resolveActionItem(id, 'approve', 'Approved by SC Manager');
      setInterventions(prev => prev.map(item => 
        item.id === id ? { ...item, status: 'disetujui' } : item
      ));
      triggerToast(`Rekomendasi disetujui! Pengiriman ${name} sedang diproses.`);
    } catch (err) {
      console.error(err);
      triggerToast('Gagal menyetujui rekomendasi.');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await actionCenterApi.resolveActionItem(id, 'reject', 'Rejected by SC Manager');
      setInterventions(prev => prev.map(item => 
        item.id === id ? { ...item, status: 'ditolak' } : item
      ));
      triggerToast("Rekomendasi ditolak.");
    } catch (err) {
      console.error(err);
      triggerToast('Gagal menolak rekomendasi.');
    }
  };

  const handleOpenReviseModal = (item: ActionIntervention) => {
    setActiveItem(item);
    setModalQty(item.qty);
    setModalBadge(item.badge);
    setIsModalOpen(true);
  };

  const handleSaveRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    
    try {
      const adjustments = {
        sku_id: activeItem.id,
        original_quantity: activeItem.qty,
        adjusted_quantity: modalQty,
        reason: 'Revised quantity in Action Center'
      };
      await actionCenterApi.resolveActionItem(activeItem.id, 'revise', 'Revised by SC Manager', adjustments);
      
      setInterventions(prev => prev.map(item => 
        item.id === activeItem.id 
          ? { ...item, qty: modalQty, badge: modalBadge } 
          : item
      ));
      
      setIsModalOpen(false);
      setActiveItem(null);
      triggerToast("Rekomendasi berhasil direvisi!");
    } catch (err) {
      console.error(err);
      triggerToast('Gagal mengirimkan revisi.');
    }
  };

  // Filter interventions based on selected tab
  const filteredItems = interventions.filter(item => {
    if (filterTab === 'pending') return item.status === 'pending';
    if (filterTab === 'disetujui') return item.status === 'disetujui';
    if (filterTab === 'ditolak') return item.status === 'ditolak';
    return true; // all
  });

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Title block */}
      <div>
        <h2 className="text-xl font-bold text-white">Action Center</h2>
        <p className="text-xs text-zinc-500 font-medium mt-1">AI-driven distribution recommendations and supply chain interventions.</p>
      </div>

      {/* Operational Health Narrative (Figma blue box) */}
      <div className="rounded-2xl border border-blue-500/20 bg-blue-500/[0.03] p-5 flex items-start gap-4 shadow-md">
        <div className="rounded-xl bg-blue-500/10 p-2 text-blue-400 shrink-0 border border-blue-500/20">
          <Info size={20} />
        </div>
        <div className="space-y-1.5">
          <h4 className="text-[10px] font-bold tracking-widest text-blue-400 uppercase">OPERATIONAL HEALTH NARRATIVE</h4>
          <p className="text-xs text-zinc-300 leading-relaxed">
            AI has detected a potential stockout risk in the Medan region for Electronics. We recommend immediate redistribution from the Jakarta Hub to mitigate a 15% loss in projected sales. Global lead times remain stable, but localized demand spikes in Northern regions require tactical rebalancing.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-zinc-800 pb-2">
        <div className="flex rounded-xl bg-zinc-950 p-1 border border-zinc-850">
          {(['pending', 'disetujui', 'ditolak', 'all'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterTab(tab)}
              className={`
                rounded-lg px-4 py-1.5 text-xs font-bold capitalize transition-all cursor-pointer
                ${filterTab === tab
                  ? 'bg-zinc-900 text-white shadow'
                  : 'text-zinc-400 hover:text-zinc-200'
                }
              `}
            >
              {tab === 'pending' ? 'Tertunda' : tab === 'disetujui' ? 'Disetujui' : tab === 'ditolak' ? 'Ditolak' : 'Semua'}
            </button>
          ))}
        </div>
      </div>

      {/* Toast alert */}
      {toastMessage && (
        <div className="rounded-xl bg-teal-500/10 border border-teal-500/20 p-4 text-xs text-teal-400 font-semibold flex items-center gap-2 animate-fade-in shadow-md">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Interventions Stream List */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider text-zinc-400">Prioritized Interventions</h3>
        
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center p-12 rounded-2xl border border-zinc-850 bg-zinc-950">
            <CheckCircle2 className="text-teal-400 mb-2" size={32} />
            <h4 className="text-xs font-bold text-white">Tidak ada intervensi</h4>
            <p className="text-[10px] text-zinc-500 mt-1 max-w-sm">
              Semua tindakan operasional rantai pasok telah diproses.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isDisetujui = item.status === 'disetujui';
            const isDitolak = item.status === 'ditolak';
            
            // Map icons
            const Icon = item.type === 'truck' ? Truck : item.type === 'warehouse' ? Home : ClipboardList;
            
            return (
              <div 
                key={item.id}
                className={`
                  relative overflow-hidden rounded-2xl border bg-zinc-950 p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6 transition-transform hover:scale-[1.005]
                  ${isDisetujui 
                    ? 'border-emerald-500/20 bg-emerald-500/[0.005]' 
                    : isDitolak
                    ? 'border-rose-500/10 opacity-60'
                    : 'border-zinc-850'
                  }
                `}
              >
                {/* Visual Status Indicator Line */}
                <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                  isDisetujui 
                    ? 'bg-emerald-500' 
                    : isDitolak 
                    ? 'bg-rose-500/40' 
                    : 'bg-indigo-500'
                }`}></div>

                {/* Left Side: Icon + Descriptions */}
                <div className="flex items-start gap-4 flex-1">
                  <div className={`mt-0.5 rounded-xl p-2.5 border ${
                    isDisetujui 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                      : isDitolak
                      ? 'bg-zinc-900 text-zinc-500 border-zinc-850'
                      : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 shadow-md'
                  }`}>
                    <Icon size={20} />
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-sm font-bold text-white">
                      Kirim {item.qty} unit {item.productName} ke {item.destination}
                    </h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      <span className="font-semibold text-zinc-500">Reason:</span> {item.reason}
                    </p>
                    
                    {/* Badges */}
                    <div className="flex flex-wrap items-center gap-2 pt-1.5">
                      <span className={`rounded px-1.5 py-0.5 text-[8px] font-bold border ${
                        item.badge === 'URGENT INTERVENTION' 
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                          : item.badge === 'HIGH IMPACT'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                      }`}>
                        {item.badge}
                      </span>
                      <span className="rounded bg-zinc-900 border border-zinc-850 px-1.5 py-0.5 text-[8px] font-semibold text-zinc-500">
                        ID: {item.id}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Side: Operational Action Buttons */}
                <div className="flex items-center gap-2 shrink-0 md:self-center">
                  {item.status === 'pending' ? (
                    <>
                      {/* Tolak */}
                      <button
                        onClick={() => handleReject(item.id)}
                        className="flex items-center gap-1 rounded-xl bg-zinc-900 border border-zinc-850 px-3.5 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/20 transition-all cursor-pointer shadow"
                      >
                        <CloseIcon size={12} /> Tolak
                      </button>

                      {/* Revisi */}
                      <button
                        onClick={() => handleOpenReviseModal(item)}
                        className="flex items-center gap-1 rounded-xl bg-zinc-900 border border-zinc-850 px-3.5 py-2 text-xs font-bold text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/20 transition-all cursor-pointer shadow"
                      >
                        <Edit2 size={12} /> Revisi
                      </button>

                      {/* Setujui */}
                      <button
                        onClick={() => handleApprove(item.id, item.productName)}
                        className="flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-all cursor-pointer shadow-md"
                      >
                        <Check size={12} /> Setujui
                      </button>
                    </>
                  ) : (
                    <span className={`text-xs font-bold uppercase rounded px-2.5 py-1 ${
                      isDisetujui ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-900 text-zinc-500'
                    }`}>
                      {isDisetujui ? '✓ DISETUJUI' : '✗ DITOLAK'}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Revision Modal Popup */}
      {isModalOpen && activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit2 size={16} className="text-amber-400" /> Revisi Rekomendasi
              </h3>
              <button 
                onClick={() => { setIsModalOpen(false); setActiveItem(null); }} 
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveRevision} className="space-y-4">
              {/* Product Info Display */}
              <div className="rounded-xl bg-zinc-900/50 border border-zinc-900 p-3 text-xs text-zinc-400">
                <p><span className="font-semibold text-zinc-500">ID Rekomendasi:</span> {activeItem.id}</p>
                <p className="mt-1"><span className="font-semibold text-zinc-500">Tujuan:</span> {activeItem.destination}</p>
              </div>

              {/* Quantity Input */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500 block">Jumlah Kirim (Stok)</label>
                <input 
                  type="number"
                  value={modalQty}
                  onChange={(e) => setModalQty(Number(e.target.value))}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              {/* Priority Select */}
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-zinc-500 block">Prioritas Intervensi</label>
                <select
                  value={modalBadge}
                  onChange={(e) => setModalBadge(e.target.value as ActionIntervention['badge'])}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                >
                  <option value="HIGH IMPACT">HIGH IMPACT</option>
                  <option value="URGENT INTERVENTION">URGENT INTERVENTION</option>
                  <option value="OPPORTUNITY">OPPORTUNITY</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end pt-4 border-t border-zinc-900">
                <button 
                  type="button"
                  onClick={() => { setIsModalOpen(false); setActiveItem(null); }}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-600 transition-all cursor-pointer shadow-md"
                >
                  Simpan Revisi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
