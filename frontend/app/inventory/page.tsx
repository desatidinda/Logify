'use client';

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  ChevronLeft, 
  ChevronRight, 
  Edit2, 
  Trash2,
  X,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Plus
} from 'lucide-react';
import { inventoryApi } from '../services/api';

interface InventoryItem {
  sku_id: string;
  name: string;
  category: string;
  location: string;
  warehouse_id: string;
  stock: number;
  reorder_pt: number;
  forecast_30d: number; // percentage change
  status: 'IN STOCK' | 'LOW STOCK' | 'OUT OF STOCK' | 'EXPIRING SOON';
  expiry: string; // '--' or specific date
}

export default function InventoryTable() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  
  // Triggers filtering state
  const [appliedSearch, setAppliedSearch] = useState('');
  const [appliedStatus, setAppliedStatus] = useState('all');
  const [appliedLocation, setAppliedLocation] = useState('all');
  const [appliedCategory, setAppliedCategory] = useState('all');

  // Modal State
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [activeItem, setActiveItem] = useState<InventoryItem | null>(null);
  
  // Forms State
  const [formData, setFormData] = useState({
    sku_id: '',
    name: '',
    category: 'Electronics',
    location: 'WHJKT',
    stock: 0,
    reorder_pt: 10,
    forecast_30d: 0,
    expiry: '--'
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchInventoryItems = async () => {
    setLoading(true);
    try {
      const data = await inventoryApi.getProducts('all');
      const mapped: InventoryItem[] = data.map(item => {
        let status: InventoryItem['status'] = 'IN STOCK';
        const rawStatus = item.inventory_status.toLowerCase();
        if (rawStatus === 'out of stock' || item.quantity_on_hand === 0) status = 'OUT OF STOCK';
        else if (rawStatus === 'low stock' || rawStatus === 'critical') status = 'LOW STOCK';
        else if (rawStatus === 'expiring soon') status = 'EXPIRING SOON';

        return {
          sku_id: item.sku_id,
          name: item.sku_name,
          category: item.category,
          location: item.location_name.replace(' Hub', ''),
          warehouse_id: item.warehouse_id,
          stock: item.quantity_on_hand,
          reorder_pt: item.reorder_point,
          forecast_30d: 5.0, // fallback forecast value
          status,
          expiry: item.expiry_date || '--'
        };
      });
      setItems(mapped);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryItems();
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleApplyFilter = () => {
    setAppliedSearch(searchQuery);
    setAppliedStatus(statusFilter);
    setAppliedLocation(locationFilter);
    setAppliedCategory(categoryFilter);
  };

  const handleResetFilter = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setLocationFilter('all');
    setCategoryFilter('all');
    setAppliedSearch('');
    setAppliedStatus('all');
    setAppliedLocation('all');
    setAppliedCategory('all');
  };

  const handleDelete = async (skuId: string, warehouseId: string) => {
    if (window.confirm(`Hapus item ${skuId} dari inventaris?`)) {
      try {
        await inventoryApi.deleteProduct(skuId, warehouseId);
        setItems(prev => prev.filter(item => !(item.sku_id === skuId && item.warehouse_id === warehouseId)));
        triggerToast("Item berhasil dihapus dari inventaris.");
      } catch (err) {
        console.error(err);
        triggerToast("Gagal menghapus item.");
      }
    }
  };

  const handleOpenEdit = (item: InventoryItem) => {
    setActiveItem(item);
    setFormData({
      sku_id: item.sku_id,
      name: item.name,
      category: item.category,
      location: item.warehouse_id,
      stock: item.stock,
      reorder_pt: item.reorder_pt,
      forecast_30d: item.forecast_30d,
      expiry: item.expiry
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    const updatedStock = Number(formData.stock);
    const updatedReorder = Number(formData.reorder_pt);
    
    // Automatically recalculate status
    let status: InventoryItem['status'] = 'IN STOCK';
    if (updatedStock === 0) {
      status = 'OUT OF STOCK';
    } else if (formData.expiry !== '--') {
      status = 'EXPIRING SOON';
    } else if (updatedStock <= updatedReorder) {
      status = 'LOW STOCK';
    }

    try {
      await inventoryApi.updateProduct(activeItem.sku_id, activeItem.warehouse_id, {
        quantity_on_hand: updatedStock,
        reorder_point: updatedReorder,
        expiry_date: formData.expiry === '--' ? undefined : formData.expiry,
        inventory_status: status.replace('IN STOCK', 'Safe').replace('LOW STOCK', 'Low Stock').replace('OUT OF STOCK', 'Out of Stock')
      });
      
      await fetchInventoryItems();
      setIsEditOpen(false);
      setActiveItem(null);
      triggerToast("Data inventaris berhasil diperbarui.");
    } catch (err) {
      console.error(err);
      triggerToast("Gagal memperbarui inventaris.");
    }
  };

  const handleOpenAdd = () => {
    setFormData({
      sku_id: '',
      name: '',
      category: 'Electronics',
      location: 'WHJKT',
      stock: 100,
      reorder_pt: 20,
      forecast_30d: 5.0,
      expiry: '--'
    });
    setIsAddOpen(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      await inventoryApi.addProduct({
        sku_id: formData.sku_id || `SKU-${Math.floor(1000 + Math.random() * 9000)}-N`,
        sku_name: formData.name,
        category: formData.category,
        warehouse_id: formData.location,
        quantity_on_hand: Number(formData.stock),
        price: 150.0,
        supplier_id: 'SUP-901',
        expiry_date: formData.expiry
      });

      await fetchInventoryItems();
      setIsAddOpen(false);
      triggerToast("SKU baru berhasil ditambahkan.");
    } catch (err) {
      console.error(err);
      triggerToast("Gagal menambahkan SKU baru.");
    }
  };

  // Filter Logic
  const filteredItems = items.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(appliedSearch.toLowerCase()) || 
                          item.sku_id.toLowerCase().includes(appliedSearch.toLowerCase());
    const matchesStatus = appliedStatus === 'all' || item.status === appliedStatus;
    const matchesLocation = appliedLocation === 'all' || item.location === appliedLocation;
    const matchesCategory = appliedCategory === 'all' || item.category === appliedCategory;

    return matchesSearch && matchesStatus && matchesLocation && matchesCategory;
  });

  // Unique lists for selectors
  const locations = ['all', ...Array.from(new Set(items.map(i => i.location)))];
  const categories = ['all', ...Array.from(new Set(items.map(i => i.category)))];

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Inventory Table</h2>
          <p className="text-xs text-zinc-500 font-medium mt-1">Real-time stock monitoring and replenishment forecasting across global nodes.</p>
        </div>
        <button 
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 transition-all cursor-pointer shadow-md self-start sm:self-auto"
        >
          <Plus size={14} /> Add Product SKU
        </button>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="rounded-xl bg-teal-500/10 border border-teal-500/20 p-4 text-xs text-teal-400 font-semibold flex items-center gap-2 animate-fade-in shadow-md">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Filter Card Section (Figma style) */}
      <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg space-y-4">
        <div className="grid gap-4 sm:grid-cols-4">
          {/* Search SKU */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase">Search Product / SKU</label>
            <div className="relative">
              <Search className="absolute top-2.5 left-3 text-zinc-650" size={14} />
              <input 
                type="text"
                placeholder="Search by SKU ID or Name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-1.5 pl-9 pr-3 text-xs text-zinc-300 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Status Select */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="IN STOCK">🟢 IN STOCK</option>
              <option value="LOW STOCK">🔴 LOW STOCK</option>
              <option value="OUT OF STOCK">🟥 OUT OF STOCK</option>
              <option value="EXPIRING SOON">🟤 EXPIRING SOON</option>
            </select>
          </div>

          {/* Warehouse Location Select */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase">Warehouse Location</label>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 focus:outline-none"
            >
              <option value="all">All Locations</option>
              {locations.filter(l => l !== 'all').map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          {/* Category Select */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.filter(c => c !== 'all').map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Buttons Action */}
        <div className="flex justify-end gap-2 pt-2 border-t border-zinc-900">
          <button 
            onClick={handleResetFilter}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-bold text-zinc-400 hover:text-white cursor-pointer"
          >
            Clear Filter
          </button>
          <button 
            onClick={handleApplyFilter}
            className="rounded-xl bg-blue-650 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-all cursor-pointer shadow-md"
          >
            Filter
          </button>
        </div>
      </div>

      {/* Main Inventory Table */}
      <div className="rounded-2xl border border-zinc-850 bg-zinc-950 p-6 shadow-lg">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base font-bold text-white">Stock Allocation Database</h3>
          <button className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-900 transition-all cursor-pointer">
            <Download size={14} /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-850 text-xs text-zinc-400 font-bold uppercase select-none">
                <th className="py-3 px-4">SKU ID</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4">Reorder Pt</th>
                <th className="py-3 px-4">Forecast 30d</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Expiry</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 text-xs text-zinc-350">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-zinc-550 font-semibold">
                    No items found matching filter criteria.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isExpiring = item.status === 'EXPIRING SOON';
                  const isLow = item.status === 'LOW STOCK';
                  const isOut = item.status === 'OUT OF STOCK';
                  
                  return (
                    <tr key={item.sku_id} className="hover:bg-zinc-900/30 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-zinc-500">{item.sku_id}</td>
                      <td className="py-3.5 px-4 font-bold text-white">{item.name}</td>
                      <td className="py-3.5 px-4 text-zinc-400">{item.category}</td>
                      <td className="py-3.5 px-4 font-semibold text-zinc-450">{item.location}</td>
                      
                      {/* Stock quantity cell */}
                      <td className={`py-3.5 px-4 font-bold ${
                        isLow || isExpiring ? 'text-amber-500' : isOut ? 'text-rose-500' : 'text-zinc-200'
                      }`}>
                        {item.stock.toLocaleString('en-US')}
                      </td>
                      
                      <td className="py-3.5 px-4 text-zinc-450">{item.reorder_pt.toLocaleString('en-US')}</td>
                      
                      {/* Forecast cell */}
                      <td className={`py-3.5 px-4 font-bold ${
                        item.forecast_30d > 0 ? 'text-blue-400' : item.forecast_30d < 0 ? 'text-rose-450' : 'text-zinc-500'
                      }`}>
                        {item.forecast_30d > 0 ? '+' : ''}{item.forecast_30d.toFixed(1)}%
                      </td>

                      {/* Status Badges */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[9px] font-bold uppercase border ${
                          isOut 
                            ? 'bg-rose-500/15 text-rose-400 border-rose-500/25' 
                            : isLow
                            ? 'bg-red-500/10 text-red-400 border-red-500/20'
                            : isExpiring
                            ? 'bg-amber-500/10 text-amber-500 border-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        }`}>
                          {isExpiring && <AlertTriangle size={8} />}
                          {item.status}
                        </span>
                      </td>

                      {/* Expiry cell */}
                      <td className={`py-3.5 px-4 font-semibold ${isExpiring ? 'text-amber-500' : 'text-zinc-500'}`}>
                        {item.expiry}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right flex items-center justify-end gap-1.5">
                        <button 
                          onClick={() => handleOpenEdit(item)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-850 text-zinc-455 hover:text-indigo-400 hover:bg-indigo-500/5 transition-all cursor-pointer"
                          title="Adjust stock values"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button 
                          onClick={() => handleDelete(item.sku_id, item.warehouse_id)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-850 text-zinc-455 hover:text-rose-500 hover:bg-rose-500/5 transition-all cursor-pointer"
                          title="Delete SKU record"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer pagination */}
        <div className="mt-4 flex items-center justify-between border-t border-zinc-900 pt-4 text-xs text-zinc-500">
          <span>Showing 1 - {filteredItems.length} of {items.length} items</span>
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
        </div>
      </div>

      {/* Edit / Adjust Product Modal */}
      {isEditOpen && activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Adjust SKU Parameters
              </h3>
              <button 
                onClick={() => { setIsEditOpen(false); setActiveItem(null); }} 
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">Product Name</label>
                <input 
                  type="text"
                  value={formData.name}
                  disabled
                  className="w-full rounded-xl border border-zinc-900 bg-zinc-900/40 px-3 py-2 text-xs text-zinc-500 cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">SKU ID</label>
                  <input 
                    type="text"
                    value={formData.sku_id}
                    disabled
                    className="w-full rounded-xl border border-zinc-900 bg-zinc-900/40 px-3 py-2 text-xs text-zinc-500 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">Location</label>
                  <input 
                    type="text"
                    value={formData.location}
                    disabled
                    className="w-full rounded-xl border border-zinc-900 bg-zinc-900/40 px-3 py-2 text-xs text-zinc-500 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-zinc-900 pt-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-indigo-400 block mb-1">Qty on Hand</label>
                  <input 
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({...formData, stock: Number(e.target.value)})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">Reorder Point</label>
                  <input 
                    type="number"
                    value={formData.reorder_pt}
                    onChange={(e) => setFormData({...formData, reorder_pt: Number(e.target.value)})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">Forecast 30d (%)</label>
                  <input 
                    type="number"
                    step="0.1"
                    value={formData.forecast_30d}
                    onChange={(e) => setFormData({...formData, forecast_30d: Number(e.target.value)})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-zinc-550 block mb-1">Expiry Date</label>
                <input 
                  type="text"
                  value={formData.expiry}
                  onChange={(e) => setFormData({...formData, expiry: e.target.value})}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                  required
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-zinc-900">
                <button 
                  type="button"
                  onClick={() => { setIsEditOpen(false); setActiveItem(null); }}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-all cursor-pointer shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Product Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <h3 className="text-base font-bold text-white">Create Inventory SKU</h3>
              <button 
                onClick={() => setIsAddOpen(false)} 
                className="text-zinc-500 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">SKU ID</label>
                  <input 
                    type="text"
                    placeholder="e.g. SKU-9912-A"
                    value={formData.sku_id}
                    onChange={(e) => setFormData({...formData, sku_id: e.target.value})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">Product Name</label>
                  <input 
                    type="text"
                    placeholder="e.g. Chipset Core i9"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({...formData, category: e.target.value})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Perishables">Perishables</option>
                    <option value="Automotive">Automotive</option>
                    <option value="Infrastructure">Infrastructure</option>
                    <option value="Chemicals">Chemicals</option>
                    <option value="Logistics Gear">Logistics Gear</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">Warehouse Location</label>
                  <select
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                  >
                    <option value="WHJKT">Jakarta Hub</option>
                    <option value="WHBDG">Bandung Hub</option>
                    <option value="WHDPS">Denpasar Hub</option>
                    <option value="WHSBY">Surabaya Hub</option>
                    <option value="WHMDN">Medan Hub</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-zinc-900 pt-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-indigo-400 block mb-1">Initial Stock</label>
                  <input 
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({...formData, stock: Number(e.target.value)})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">Reorder Point</label>
                  <input 
                    type="number"
                    value={formData.reorder_pt}
                    onChange={(e) => setFormData({...formData, reorder_pt: Number(e.target.value)})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">Forecast 30d (%)</label>
                  <input 
                    type="number"
                    step="0.1"
                    value={formData.forecast_30d}
                    onChange={(e) => setFormData({...formData, forecast_30d: Number(e.target.value)})}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-zinc-400 block mb-1">Expiry Date</label>
                <input 
                  type="text"
                  placeholder="e.g. 12 Oct 2023 or --"
                  value={formData.expiry}
                  onChange={(e) => setFormData({...formData, expiry: e.target.value})}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:outline-none"
                  required
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-zinc-900">
                <button 
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-all cursor-pointer shadow-md"
                >
                  Create SKU
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
