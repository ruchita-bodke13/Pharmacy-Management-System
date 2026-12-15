import React from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { UserAvatar } from './UserAvatar';
import {
  HeartPulse,
  Shield,
  UserCheck,
  AlertTriangle,
  ShoppingCart,
  LogOut,
  IndianRupee,
  BarChart3,
  Layers,
  Package,
  Truck,
  ScanLine
} from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab }) => {
  const {
    currentUser,
    logout,
    isAdmin,
    isCashier,
    lowStockMedicines,
    outOfStockMedicines,
    expiringBatches,
    expiredBatches,
    cart,
    toastMessage,
    toastType
  } = usePharmacy();

  if (!currentUser) return null;

  const totalAlerts =
    lowStockMedicines.length + outOfStockMedicines.length + expiringBatches.length + expiredBatches.length;
  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center space-x-2 px-4 py-2.5 rounded-xl shadow-xl border animate-in fade-in slide-in-from-top-2 duration-200 text-xs font-semibold ${
            toastType === 'error'
              ? 'bg-rose-900 text-white border-rose-700'
              : toastType === 'warning'
              ? 'bg-amber-900 text-white border-amber-700'
              : toastType === 'success'
              ? 'bg-emerald-950 text-white border-emerald-700'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toastType === 'error' || toastType === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner with Indian Currency (₹) and Active Role */}
      <div className="px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100">
        
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <HeartPulse className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                Pharma<span className="text-emerald-600">Pulse</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                India (₹ INR)
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">
              {isAdmin
                ? 'Owner Administration & Supply Chain Master Console'
                : 'Cashier Dispensing & Prescription POS Terminal'}
            </p>
          </div>
        </div>

        {/* Live Status Indicators & Controls */}
        <div className="flex items-center flex-wrap gap-2.5">
          
          {/* Out of Stock & Low Stock Alert Badge */}
          <button
            onClick={() => setActiveTab('alerts')}
            className={`relative flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              outOfStockMedicines.length > 0 || totalAlerts > 0
                ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${outOfStockMedicines.length > 0 ? 'text-rose-600' : 'text-slate-400'}`} />
            <span>Alerts</span>
            {totalAlerts > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-rose-600 text-white rounded-full text-[10px] font-bold">
                {totalAlerts}
              </span>
            )}
          </button>

          {/* Quick Cart Pill */}
          <button
            onClick={() => setActiveTab('pos')}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition"
          >
            <ShoppingCart className="w-3.5 h-3.5 text-emerald-600" />
            <span>POS Cart</span>
            {totalCartCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-emerald-600 text-white rounded-full text-[10px] font-bold">
                {totalCartCount}
              </span>
            )}
          </button>

          {/* Active User Profile Badge */}
          <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
            <UserAvatar user={currentUser} size="md" />
            <div className="text-left">
              <div className="flex items-center space-x-1">
                <p className="text-xs font-bold text-slate-800 leading-tight">{currentUser.name}</p>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded font-extrabold uppercase ${
                    isAdmin ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {isAdmin ? 'Admin (Owner)' : 'Cashier'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">{currentUser.shift || currentUser.role}</p>
            </div>
          </div>

          {/* Sign Out Button */}
          <button
            onClick={logout}
            title="Log Out"
            className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition border border-slate-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>

        </div>

      </div>

      {/* Main Navigation Bar */}
      <nav className="px-4 lg:px-8 flex items-center space-x-1 overflow-x-auto scrollbar-none py-2 bg-slate-50/50">
        
        {/* Available to BOTH Admin and Cashier */}
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            activeTab === 'dashboard'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Dashboard</span>
        </button>

        {/* POS & Billing (Available to Both) */}
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            activeTab === 'pos'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>POS Billing & Cart</span>
        </button>

        {/* Prescription Scanner (Available to Both) */}
        <button
          onClick={() => setActiveTab('prescription')}
          className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            activeTab === 'prescription'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <ScanLine className="w-4 h-4" />
          <span className="flex items-center gap-1">
            Prescription Scanner
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-teal-100 text-teal-800 font-bold">AI</span>
          </span>
        </button>

        {/* Medicine Inventory (Available to Both) */}
        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            activeTab === 'inventory'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Medicine Catalog</span>
        </button>

        {/* Batch Tracking (Available to Both - supplier info sanitised for Cashier) */}
        <button
          onClick={() => setActiveTab('batches')}
          className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            activeTab === 'batches'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Batch Traceability</span>
        </button>

        {/* Stock & Expiry Alerts (Available to Both) */}
        <button
          onClick={() => setActiveTab('alerts')}
          className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            activeTab === 'alerts'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Stock & Expiry Alerts</span>
          {totalAlerts > 0 && (
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${activeTab === 'alerts' ? 'bg-white text-emerald-700' : 'bg-rose-500 text-white'}`}>
              {totalAlerts}
            </span>
          )}
        </button>

        {/* Suppliers & Purchases: ADMIN ONLY! Completely hidden from Cashier */}
        {isAdmin && (
          <button
            onClick={() => setActiveTab('purchases')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              activeTab === 'purchases'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <Truck className="w-4 h-4 text-emerald-600" />
            <span>Suppliers & Purchases</span>
            <span className="text-[9px] px-1 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">Owner</span>
          </button>
        )}

        {/* Reports & Staff Sales: ADMIN ONLY! Completely hidden from Cashier */}
        {isAdmin && (
          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              activeTab === 'reports'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-emerald-600" />
            <span>Financial Reports & Audits</span>
            <span className="text-[9px] px-1 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">Owner</span>
          </button>
        )}

      </nav>
    </header>
  );
};
