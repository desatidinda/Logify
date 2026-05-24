'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Layers, 
  Grid2x2,
  Bell, 
  Table, 
  Package, 
  Menu, 
  X,
  AlertTriangle
} from 'lucide-react';
import { actionCenterApi } from '../services/api';

export default function Sidebar({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingAlertsCount, setPendingAlertsCount] = useState(0);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const items = await actionCenterApi.getActionItems();
        const pending = items.filter(item => item.status === 'pending').length;
        setPendingAlertsCount(pending);
      } catch (err) {
        console.error(err);
      }
    };
    
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 3000);
    return () => clearInterval(interval);
  }, []);

  const menuItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Demand Forecast', path: '/demand-forecast', icon: TrendingUp },
    { name: 'Market Basket', path: '/market-basket', icon: Layers },
    { name: 'Warehouse Segmentation', path: '/warehouse-segmentation', icon: Grid2x2 },
    { 
      name: 'Action Center', 
      path: '/action-center', 
      icon: Bell, 
      badge: pendingAlertsCount > 0 ? pendingAlertsCount : undefined 
    },
    { name: 'Inventory Table', path: '/inventory', icon: Table },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 font-sans text-zinc-100">
      {/* Mobile menu toggle */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 rounded-lg bg-zinc-900 p-2 text-zinc-400 hover:text-white md:hidden border border-zinc-800"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Sidebar container */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-zinc-900 bg-zinc-950 px-4 py-6 transition-transform duration-300 md:static md:translate-x-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Brand Logo */}
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-tr from-blue-600 to-indigo-500 shadow-lg shadow-indigo-500/20">
            <Package className="text-white" size={22} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight bg-linear-to-r from-white to-zinc-400 bg-clip-text text-transparent">Logify</h1>
            <p className="text-xs text-zinc-500 font-medium">Global Logistics AI</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1">
          {menuItems.map((item) => {
            const isActive = pathname === item.path;
            const Icon = item.icon;
            return (
              <Link 
                key={item.path} 
                href={item.path}
                onClick={() => setIsOpen(false)}
                className={`
                  flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 group
                  ${isActive 
                    ? 'bg-linear-to-r from-indigo-950 to-zinc-900 text-indigo-400 border-l-2 border-indigo-500 shadow-inner'
                    : 'text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <Icon size={18} className={isActive ? 'text-indigo-400' : 'text-zinc-400 group-hover:text-zinc-200 transition-colors'} />
                  <span>{item.name}</span>
                </div>
                {item.badge !== undefined && (
                  <span className={`
                    flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-bold shadow-md
                    ${item.name === 'Action Center' && pendingAlertsCount > 0 
                      ? 'bg-rose-500/20 text-rose-400 animate-pulse border border-rose-500/30' 
                      : 'bg-zinc-800 text-zinc-400'
                    }
                  `}>
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer Area */}
        <div className="border-t border-zinc-900 pt-4 px-2">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800 text-xs font-semibold text-zinc-300">
              MO
            </div>
            <div>
              <p className="text-xs font-semibold text-zinc-300">Manajer Operasi</p>
              <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-1 text-[10px] font-medium text-amber-400 border border-amber-500/20">
                <AlertTriangle size={8} /> Mode Mock
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-zinc-900 overflow-y-auto">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-850 bg-zinc-950/50 px-6 backdrop-blur-md">
          {/* Mock Search input as shown in Figma */}
          <div className="relative w-64 max-w-xs hidden sm:block">
            <input 
              type="text" 
              placeholder="Cari SKU, lokasi, atau laporan..."
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 py-1.5 pl-3 pr-3 text-xs text-zinc-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              readOnly
            />
          </div>
          <div className="flex items-center gap-4 ml-auto">
            {pendingAlertsCount > 0 && (
              <Link href="/action-center" className="flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 transition-all">
                <Bell size={12} className="animate-bounce" />
                <span>{pendingAlertsCount} Alert Baru</span>
              </Link>
            )}
            <div className="text-xs text-zinc-500 font-medium">
              Tanggal Sistem: 24 Mei 2024
            </div>
          </div>
        </header>
        <div className="flex-1 p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
