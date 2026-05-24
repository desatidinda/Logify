'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, MapPin, RefreshCw, Sparkles } from 'lucide-react';
import { segmentationApi, warehouseApi, inventoryApi } from '../services/api';
import type { DimWarehouse, WarehouseSegmentationInput, WarehouseSegmentationResult } from '../types';

const DEFAULT_FORM: WarehouseSegmentationInput = {
  warehouse_name: '',
  avg_daily_sales: 120,
  days_of_inventory: 24,
  lead_time_days: 7,
  supplier_ontime_pct: 92,
  total_inventory_value_usd: 380000,
};

export default function WarehouseSegmentationPage() {
  const [warehouses, setWarehouses] = useState<DimWarehouse[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [form, setForm] = useState<WarehouseSegmentationInput>(DEFAULT_FORM);
  const [result, setResult] = useState<WarehouseSegmentationResult | null>(null);
  const [loadingWarehouses, setLoadingWarehouses] = useState(true);
  const [loadingWarehouseMetrics, setLoadingWarehouseMetrics] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadWarehouses = async () => {
      try {
        const items = await warehouseApi.getWarehouses();
        setWarehouses(items);

        if (items.length > 0) {
          const firstWarehouse = items[0];
          setSelectedWarehouseId(firstWarehouse.warehouse_id);
          setForm(prev => ({
            ...prev,
            warehouse_name: firstWarehouse.location_name,
          }));
        }
      } catch (error) {
        console.error(error);
        setToast('Gagal memuat daftar warehouse.');
      } finally {
        setLoadingWarehouses(false);
      }
    };

    void loadWarehouses();
  }, []);

  useEffect(() => {
    const loadWarehouseMetrics = async () => {
      if (!selectedWarehouseId) return;

      setLoadingWarehouseMetrics(true);
      try {
        const warehouse = warehouses.find(item => item.warehouse_id === selectedWarehouseId);
        const items = await inventoryApi.getProducts(selectedWarehouseId);

        if (items.length === 0) {
          return;
        }

        const totalSales = items.reduce((sum, item) => sum + (item.avg_daily_sales || 0), 0);
        const avgDailySales = items.length > 0 ? totalSales / items.length : 0;
        const totalOnHand = items.reduce((sum, item) => sum + (item.quantity_on_hand || 0), 0);
        const daysOfInventory = totalSales > 0 ? totalOnHand / totalSales : 0;
        const leadTimeDays = items.length > 0 ? items.reduce((sum, item) => sum + (item.lead_time_days || 0), 0) / items.length : 0;
        const totalInventoryValueUsd = items.reduce((sum, item) => sum + (item.total_inventory_value_usd || 0), 0);

        const supplierOnTimePct = warehouse?.location_name.includes('Jakarta')
          ? 95
          : warehouse?.location_name.includes('Bandung')
            ? 92
            : warehouse?.location_name.includes('Surabaya')
              ? 94
              : warehouse?.location_name.includes('Medan')
                ? 89
                : 90;

        setForm(prev => ({
          ...prev,
          warehouse_name: warehouse?.location_name || prev.warehouse_name,
          avg_daily_sales: Math.round(avgDailySales * 10) / 10,
          days_of_inventory: Math.round(daysOfInventory * 10) / 10,
          lead_time_days: Math.round(leadTimeDays * 10) / 10,
          supplier_ontime_pct: supplierOnTimePct,
          total_inventory_value_usd: Math.round(totalInventoryValueUsd * 10) / 10,
        }));
      } catch (error) {
        console.error(error);
      } finally {
        setLoadingWarehouseMetrics(false);
      }
    };

    void loadWarehouseMetrics();
  }, [selectedWarehouseId, warehouses]);

  const selectedWarehouse = useMemo(
    () => warehouses.find(item => item.warehouse_id === selectedWarehouseId) || null,
    [warehouses, selectedWarehouseId]
  );

  const handleChange = (field: keyof WarehouseSegmentationInput, value: string | number) => {
    setForm(prev => ({
      ...prev,
      [field]: typeof prev[field] === 'number' ? Number(value) : value,
    }));
  };

  const handleWarehouseChange = (warehouseId: string) => {
    setSelectedWarehouseId(warehouseId);
    const warehouse = warehouses.find(item => item.warehouse_id === warehouseId);

    setForm(prev => ({
      ...prev,
      warehouse_name: warehouse?.location_name || warehouseId,
    }));
  };

  const handleClassify = async (event: React.FormEvent) => {
    event.preventDefault();
    setClassifying(true);
    try {
      const data = await segmentationApi.classifyWarehouse({
        ...form,
        warehouse_name: selectedWarehouse?.location_name || form.warehouse_name,
      });
      setResult(data);
      setToast('Warehouse berhasil diklasifikasikan.');
      window.setTimeout(() => setToast(null), 2500);
    } catch (error) {
      console.error(error);
      setToast('Klasifikasi gagal dijalankan.');
      window.setTimeout(() => setToast(null), 2500);
    } finally {
      setClassifying(false);
    }
  };

  const clusterInsight = result?.predicted_cluster === 0
    ? 'High Velocity Fulfillment: warehouse dengan pergerakan barang cepat, throughput tinggi, dan cocok untuk stok yang harus selalu siap.'
    : result?.predicted_cluster === 1
      ? 'Stable Replenishment Hub: warehouse yang seimbang, stabil, dan konsisten untuk operasi harian.'
      : result?.predicted_cluster !== undefined
        ? 'Balanced Operations Hub: profil operasional yang berada di tengah, tidak terlalu agresif dan tidak terlalu lambat.'
        : 'Belum ada insight cluster.';

  const clusterLabel = result?.predicted_cluster === 0
    ? 'High Velocity Fulfillment'
    : result?.predicted_cluster === 1
      ? 'Stable Replenishment Hub'
      : result?.predicted_cluster !== undefined
        ? 'Balanced Operations Hub'
        : 'N/A';

  return (
    <div className="space-y-8">
      <div className="rounded-3xl border border-zinc-850 bg-linear-to-br from-zinc-950 via-zinc-950 to-slate-950 p-6 shadow-lg">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">
          <Sparkles size={14} /> Warehouse Segmentation
        </div>
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">Pilih warehouse, lalu jalankan segmentasi</h2>
            <p className="mt-2 max-w-3xl text-sm text-zinc-400">
              Pilih warehouse dari data yang ada, isi angka operasional jika perlu, lalu lihat cluster hasilnya.
            </p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-bold text-zinc-300 transition-colors hover:bg-zinc-900"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-teal-500/20 bg-teal-500/10 p-4 text-xs font-semibold text-teal-300 shadow-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>{toast}</span>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">Warehouse Classification</h3>
              <p className="text-xs text-zinc-500">Semua warehouse dipilih dari data yang tersedia.</p>
            </div>
            <MapPin size={18} className="text-cyan-400" />
          </div>

          <form onSubmit={handleClassify} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-zinc-400">Warehouse</span>
              <select
                value={selectedWarehouseId}
                onChange={event => handleWarehouseChange(event.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                disabled={loadingWarehouses}
              >
                {warehouses.map(item => (
                  <option key={item.warehouse_id} value={item.warehouse_id}>
                    {item.warehouse_id} - {item.location_name}
                  </option>
                ))}
              </select>
              {loadingWarehouseMetrics && (
                <span className="mt-1 text-[11px] text-zinc-500">Mengisi data warehouse dari inventory...</span>
              )}
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-400">Avg Daily Sales</span>
                <input
                  type="number"
                  value={form.avg_daily_sales}
                  onChange={event => handleChange('avg_daily_sales', event.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-400">Days of Inventory</span>
                <input
                  type="number"
                  value={form.days_of_inventory}
                  onChange={event => handleChange('days_of_inventory', event.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-400">Lead Time Days</span>
                <input
                  type="number"
                  value={form.lead_time_days}
                  onChange={event => handleChange('lead_time_days', event.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-zinc-400">Supplier On-Time %</span>
                <input
                  type="number"
                  value={form.supplier_ontime_pct}
                  onChange={event => handleChange('supplier_ontime_pct', event.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-zinc-400">Total Inventory Value USD</span>
              <input
                type="number"
                value={form.total_inventory_value_usd}
                onChange={event => handleChange('total_inventory_value_usd', event.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white outline-none focus:border-cyan-500"
              />
            </label>

            <button
              type="submit"
              disabled={classifying || loadingWarehouses || loadingWarehouseMetrics}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Sparkles size={14} className={classifying ? 'animate-pulse' : ''} />
              {classifying ? 'Classifying...' : 'Run Segmentation'}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">Classification Result</h3>
              <p className="text-xs text-zinc-500">Hasil cluster dari warehouse yang dipilih.</p>
            </div>
            <CheckCircle2 size={18} className="text-emerald-400" />
          </div>

          <div className="mt-6 rounded-2xl border border-zinc-850 bg-zinc-900 p-5">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Warehouse</div>
            <div className="mt-2 text-lg font-bold text-white">
              {selectedWarehouse ? `${selectedWarehouse.warehouse_id} - ${selectedWarehouse.location_name}` : form.warehouse_name}
            </div>
            <div className="mt-1 text-xs text-zinc-400">{selectedWarehouse?.warehouse_id || 'No warehouse selected'}</div>
            <div className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Predicted Cluster</div>
            <div className="mt-2 text-2xl font-bold text-cyan-400">{clusterLabel}</div>
            <div className="mt-2 text-sm text-zinc-300">
              {result ? `Hasil klasifikasi untuk ${result.warehouse_name}` : 'Belum ada hasil klasifikasi.'}
            </div>
            <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm leading-relaxed text-zinc-300">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Cluster Insight</div>
              <p>{clusterInsight}</p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Avg Daily Sales</div>
              <div className="mt-2 text-lg font-bold text-white">{form.avg_daily_sales.toFixed(2)}</div>
            </div>
            <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Days of Inventory</div>
              <div className="mt-2 text-lg font-bold text-white">{form.days_of_inventory.toFixed(2)}</div>
            </div>
            <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Lead Time</div>
              <div className="mt-2 text-lg font-bold text-white">{form.lead_time_days.toFixed(2)}</div>
            </div>
            <div className="rounded-2xl border border-zinc-850 bg-zinc-900 p-4">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Supplier On-Time</div>
              <div className="mt-2 text-lg font-bold text-white">{form.supplier_ontime_pct.toFixed(2)}%</div>
            </div>
          </div>
        </section>
      </div>

    </div>
  );
}
