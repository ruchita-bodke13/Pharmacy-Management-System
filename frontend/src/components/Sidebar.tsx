import React from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { UserAvatar } from './UserAvatar';
import {
  LayoutDashboard,
  ShoppingCart,
  ScanLine,
  Package,
  Layers,
  Bell,
  Truck,
  BarChart3,
  LogOut,
  Pill,
  ChevronRight,
  Users
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const {
    currentUser,
    logout,
    isAdmin,
    lowStockMedicines,
    outOfStockMedicines,
    expiringBatches,
    expiredBatches,
    cart
  } = usePharmacy();

  if (!currentUser) return null;

  const totalAlerts =
    lowStockMedicines.length +
    outOfStockMedicines.length +
    expiringBatches.length +
    expiredBatches.length;

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  type NavItem = {
    id: string;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeColor?: 'red' | 'teal';
    tag?: string;
    adminOnly?: boolean;
  };

  const generalItems: NavItem[] = [
    { id: 'dashboard',    label: 'Dashboard',              icon: <LayoutDashboard size={18} /> },
    { id: 'pos',          label: 'POS Billing',            icon: <ShoppingCart size={18} />, badge: cartCount > 0 ? cartCount : undefined, badgeColor: 'teal' },
    { id: 'prescription', label: 'Prescription Scanner',   icon: <ScanLine size={18} />, tag: 'AI' },
    { id: 'inventory',    label: 'Medicine Catalog',       icon: <Package size={18} /> },
    { id: 'batches',      label: 'Batch Tracking',         icon: <Layers size={18} /> },
    { id: 'alerts',       label: 'Stock Alerts',           icon: <Bell size={18} />, badge: totalAlerts > 0 ? totalAlerts : undefined, badgeColor: 'red' },
  ];

  const adminItems: NavItem[] = [
    { id: 'purchases', label: 'Suppliers & Purchases', icon: <Truck size={18} />, adminOnly: true },
    { id: 'reports',   label: 'Financial Reports',     icon: <BarChart3 size={18} />, adminOnly: true },
    { id: 'cashiers',  label: 'Manage Staff',          icon: <Users size={18} />, adminOnly: true },
  ];

  const NavButton: React.FC<{ item: NavItem }> = ({ item }) => {
    const isActive = activeTab === item.id;
    return (
      <button
        onClick={() => setActiveTab(item.id)}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm transition-colors duration-150 text-left ${
          isActive
            ? 'sidebar-active-item bg-[#E8F7F3] text-[#10847E] font-semibold'
            : 'text-[#4F585E] hover:bg-[#F5F8FC] hover:text-[#30363C] font-medium'
        }`}
      >
        <span className={`flex-shrink-0 ${isActive ? 'text-[#10847E]' : 'text-[#8897A2]'}`}>
          {item.icon}
        </span>
        <span className="flex-1 truncate">{item.label}</span>

        {item.badge !== undefined && (
          <span className={`ml-auto min-w-[20px] h-5 px-1.5 flex items-center justify-center rounded-full text-[10px] font-bold text-white ${
            item.badgeColor === 'red' ? 'bg-[#F47779]' : 'bg-[#10847E]'
          }`}>
            {item.badge > 99 ? '99+' : item.badge}
          </span>
        )}

        {item.tag && !item.badge && (
          <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#E8F7F3] text-[#10847E]">
            {item.tag}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className="fixed inset-y-0 left-0 w-60 bg-white border-r border-[#E6EBF4] flex flex-col z-30">

      {/* ── Brand Logo ────────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-[#E6EBF4]">
        <div className="w-8 h-8 rounded-lg bg-[#10847E] flex items-center justify-center flex-shrink-0">
          <Pill size={16} className="text-white" />
        </div>
        <div className="min-w-0">
          <span className="font-bold text-[#30363C] text-sm block leading-tight">MediCare</span>
          <span className="text-[10px] text-[#8897A2] font-medium">Pharmacy System &bull; &#8377; INR</span>
        </div>
      </div>

      {/* ── Navigation ───────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {generalItems.map(item => <NavButton key={item.id} item={item} />)}

        {isAdmin && (
          <>
            <div className="pt-3 pb-1 px-3">
              <span className="text-[10px] font-bold text-[#B4C0D3] uppercase tracking-wider">
                Owner Admin
              </span>
            </div>
            {adminItems.map(item => <NavButton key={item.id} item={item} />)}
          </>
        )}
      </nav>

      {/* ── Role Info Bar ─────────────────────────────── */}
      <div className="px-3 py-2 border-t border-[#EDF2F9]">
        <div className={`text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded flex items-center gap-1.5 ${
          isAdmin
            ? 'bg-[#E8F7F3] text-[#10847E]'
            : 'bg-blue-50 text-blue-700'
        }`}>
          <ChevronRight size={10} />
          {isAdmin ? 'Admin — Full Access' : 'Cashier — Counter Access'}
        </div>
      </div>

      {/* ── User Profile + Logout ─────────────────────── */}
      <div className="p-3 border-t border-[#E6EBF4]">
        <div className="flex items-center gap-2.5 p-2 rounded hover:bg-[#F5F8FC] transition-colors group">
          <UserAvatar user={currentUser} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#30363C] truncate">{currentUser.name}</p>
            <p className="text-[10px] text-[#8897A2]">
              {currentUser.shift || (isAdmin ? 'Owner / Pharmacist' : 'Counter Cashier')}
            </p>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            className="p-1.5 rounded text-[#B4C0D3] hover:text-[#F47779] hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>

    </aside>
  );
};
