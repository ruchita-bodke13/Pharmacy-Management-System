import React from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import {
  IndianRupee,
  TrendingUp,
  Package,
  AlertTriangle,
  Clock,
  ShoppingCart,
  ScanLine,
  Truck,
  ArrowUpRight,
  Award,
  ChevronRight,
  Activity,
  Users,
  CheckCircle2,
  AlertCircle,
  Calendar,
  BarChart2
} from 'lucide-react';

interface DashboardOverviewProps {
  setActiveTab: (tab: string) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ setActiveTab }) => {
  const {
    currentUser,
    isAdmin,
    isCashier,
    medicines,
    batches,
    sales,
    lowStockMedicines,
    outOfStockMedicines,
    expiringBatches,
    expiredBatches,
    formatCurrency
  } = usePharmacy();

  if (!currentUser) return null;

  const relevantSales = isCashier ? sales.filter(s => s.cashierId === currentUser.id) : sales;
  const totalRevenue  = sales.reduce((s, t) => s + t.totalAmount, 0);
  const totalProfit   = sales.reduce((s, t) => s + t.totalProfit, 0);
  const myRevenue     = relevantSales.reduce((s, t) => s + t.totalAmount, 0);
  const totalItemsSold = sales.reduce((s, t) => s + t.items.reduce((a, i) => a + i.quantity, 0), 0);
  const totalInventoryUnits = batches.reduce((s, b) => s + b.quantity, 0);
  const totalAlerts = outOfStockMedicines.length + lowStockMedicines.length + expiringBatches.length + expiredBatches.length;

  const cashierSalesMap = sales.reduce((acc, s) => {
    if (!acc[s.cashierId]) acc[s.cashierId] = { name: s.cashierName, role: s.cashierRole, count: 0, total: 0 };
    acc[s.cashierId].count += 1;
    acc[s.cashierId].total += s.totalAmount;
    return acc;
  }, {} as Record<string, { name: string; role: string; count: number; total: number }>);

  const topSellersMap = sales.flatMap(s => s.items).reduce((acc, item) => {
    acc[item.medicineName] = (acc[item.medicineName] || 0) + item.quantity;
    return acc;
  }, {} as Record<string, number>);

  const topSellers = Object.entries(topSellersMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const profitPct = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0.0';

  type KpiProps = {
    title: string;
    value: string;
    sub: string;
    icon: React.ReactNode;
    iconBg: string;
    accentColor: string;
    onClick?: () => void;
  };

  const KpiCard: React.FC<KpiProps> = ({ title, value, sub, icon, iconBg, accentColor, onClick }) => (
    <div
      onClick={onClick}
      className={`pe-card p-5 relative overflow-hidden ${onClick ? 'cursor-pointer hover:shadow-md transition-shadow' : ''}`}
      style={{ borderLeft: `3px solid ${accentColor}` }}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-xs font-semibold text-[#8897A2]">{title}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: iconBg }}>
          {icon}
        </div>
      </div>
      <div className="text-2xl font-bold text-[#30363C] tracking-tight">{value}</div>
      <p className="text-[11px] text-[#8897A2] mt-1.5">{sub}</p>
      {onClick && (
        <ChevronRight size={14} className="absolute right-4 bottom-4 text-[#B4C0D3]" />
      )}
    </div>
  );

  return (
    <div className="page-enter">

      {/* ── Page Header ─────────────────────────────────────── */}
      <div className="bg-white border-b border-[#E6EBF4] px-6 py-4 sticky top-0 z-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#8897A2] mb-0.5">
              <Activity size={12} />
              <span>{isAdmin ? 'Admin Master Console' : 'Cashier Terminal'}</span>
            </div>
            <h1 className="text-lg font-bold text-[#30363C]">
              Namaste, {currentUser.name.split(' ')[0]} 👋
            </h1>
            <p className="text-xs text-[#8897A2] mt-0.5 flex items-center gap-1.5">
              <Calendar size={11} />
              {today}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('pos')}
              className="btn-primary text-xs py-2"
            >
              <ShoppingCart size={14} />
              New Bill
            </button>
            <button
              onClick={() => setActiveTab('prescription')}
              className="btn-secondary text-xs py-2"
            >
              <ScanLine size={14} />
              Scan Rx
            </button>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">

        {/* ── Critical Alert Banner ───────────────────────── */}
        {totalAlerts > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 rounded-lg flex-shrink-0">
                <AlertTriangle size={18} className="text-amber-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-amber-900">Inventory Attention Required</p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  {outOfStockMedicines.length > 0 && (
                    <span className="badge-error">{outOfStockMedicines.length} Out of Stock</span>
                  )}
                  {lowStockMedicines.length > 0 && (
                    <span className="badge-warning">{lowStockMedicines.length} Low Stock</span>
                  )}
                  {expiredBatches.length > 0 && (
                    <span className="badge-muted">{expiredBatches.length} Expired Batches</span>
                  )}
                  {expiringBatches.length > 0 && (
                    <span className="badge-warning">{expiringBatches.length} Expiring Soon</span>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('alerts')}
              className="btn-ghost text-xs flex-shrink-0 text-amber-700 hover:bg-amber-100"
            >
              View Alerts <ChevronRight size={14} />
            </button>
          </div>
        )}

        {/* ── KPI Cards ───────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title={isAdmin ? 'Total Sales Revenue' : 'My Shift Revenue'}
            value={formatCurrency(isAdmin ? totalRevenue : myRevenue)}
            sub={`${isAdmin ? sales.length : relevantSales.length} invoice(s) generated`}
            icon={<IndianRupee size={16} className="text-[#10847E]" />}
            iconBg="#E8F7F3"
            accentColor="#10847E"
          />

          {isAdmin ? (
            <KpiCard
              title="Gross Profit (Admin)"
              value={formatCurrency(totalProfit)}
              sub={`${profitPct}% margin on gross sales`}
              icon={<TrendingUp size={16} className="text-teal-600" />}
              iconBg="#E8F7F3"
              accentColor="#15ACA5"
            />
          ) : (
            <KpiCard
              title="Medicines In Stock"
              value={`${medicines.filter(m => m.totalStock > 0).length}`}
              sub={`Out of ${medicines.length} total SKUs available`}
              icon={<Package size={16} className="text-blue-600" />}
              iconBg="#EFF6FF"
              accentColor="#3B82F6"
            />
          )}

          <KpiCard
            title="Total Inventory Units"
            value={`${totalInventoryUnits.toLocaleString('en-IN')}`}
            sub={`Across ${batches.filter(b => b.quantity > 0).length} active batch lots`}
            icon={<Package size={16} className="text-blue-600" />}
            iconBg="#EFF6FF"
            accentColor="#3B82F6"
            onClick={() => setActiveTab('inventory')}
          />

          <KpiCard
            title="Stock Alerts"
            value={`${totalAlerts}`}
            sub={`${outOfStockMedicines.length} out of stock, ${lowStockMedicines.length} low`}
            icon={<AlertTriangle size={16} className="text-red-500" />}
            iconBg="#FEE2E2"
            accentColor={totalAlerts > 0 ? '#F47779' : '#62BF9F'}
            onClick={() => setActiveTab('alerts')}
          />
        </div>

        {/* ── Bottom Grid: 3 columns ───────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Top Fast-Moving Medicines */}
          <div className="pe-card flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EDF2F9]">
              <div className="flex items-center gap-2">
                <Award size={16} className="text-[#10847E]" />
                <h3 className="text-sm font-bold text-[#30363C]">Fast-Moving Medicines</h3>
              </div>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-xs text-[#10847E] hover:text-[#0e746e] font-semibold flex items-center gap-1"
              >
                View all <ChevronRight size={12} />
              </button>
            </div>
            <div className="flex-1">
              {topSellers.length === 0 ? (
                <div className="p-6 text-center text-sm text-[#8897A2]">No sales data yet.</div>
              ) : (
                <table className="pe-table w-full">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Medicine</th>
                      <th className="text-right">Sold</th>
                      <th className="text-right">Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topSellers.map(([name, qty], idx) => {
                      const med = medicines.find(m => m.name === name);
                      const isOOS = med && med.totalStock === 0;
                      const isLow = med && med.totalStock > 0 && med.totalStock <= med.reorderLevel;
                      return (
                        <tr key={name} className="table-row">
                          <td>
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#E8F7F3] text-[#10847E] text-[10px] font-bold">
                              {idx + 1}
                            </span>
                          </td>
                          <td>
                            <p className="text-xs font-semibold text-[#30363C] leading-tight">{name}</p>
                            <p className="text-[10px] text-[#8897A2]">{med?.category}</p>
                          </td>
                          <td className="text-right text-xs font-bold text-[#30363C]">{qty}</td>
                          <td className="text-right">
                            <span className={`text-[10px] font-semibold ${isOOS ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-[#10847E]'}`}>
                              {med?.totalStock ?? '—'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4} className="px-4 py-2.5 text-[11px] text-[#8897A2] border-t border-[#EDF2F9]">
                        Total dispensed: <span className="font-semibold text-[#30363C]">{totalItemsSold} units</span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>
          </div>

          {/* Staff / Shift Performance */}
          <div className="pe-card flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EDF2F9]">
              <div className="flex items-center gap-2">
                <Users size={16} className="text-blue-600" />
                <h3 className="text-sm font-bold text-[#30363C]">
                  {isAdmin ? 'Staff Performance' : 'My Shift Summary'}
                </h3>
              </div>
              <span className="text-[11px] text-[#8897A2]">Today</span>
            </div>

            <div className="flex-1 p-5 space-y-3">
              {isAdmin ? (
                Object.values(cashierSalesMap).length === 0 ? (
                  <p className="text-sm text-[#8897A2] text-center py-4">No sales data yet.</p>
                ) : (
                  Object.values(cashierSalesMap).map(c => (
                    <div key={c.name} className="p-3 rounded-lg border border-[#EDF2F9] bg-[#F5F8FC]">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-xs font-semibold text-[#30363C]">{c.name}</p>
                          <span className="badge-info capitalize text-[10px]">{c.role.toLowerCase()}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-[#30363C]">{formatCurrency(c.total)}</p>
                          <p className="text-[10px] text-[#8897A2]">{c.count} bills</p>
                        </div>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#E6EBF4] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#10847E] transition-all"
                          style={{ width: `${totalRevenue > 0 ? (c.total / totalRevenue) * 100 : 0}%` }}
                        />
                      </div>
                    </div>
                  ))
                )
              ) : (
                <>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F8FC] border border-[#EDF2F9]">
                    <span className="text-xs text-[#4F585E]">Bills Generated</span>
                    <span className="text-sm font-bold text-[#30363C]">{relevantSales.length}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F8FC] border border-[#EDF2F9]">
                    <span className="text-xs text-[#4F585E]">Total Dispensed</span>
                    <span className="text-sm font-bold text-[#10847E]">{formatCurrency(myRevenue)}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F8FC] border border-[#EDF2F9]">
                    <span className="text-xs text-[#4F585E]">Average Order</span>
                    <span className="text-sm font-bold text-[#30363C]">
                      {relevantSales.length > 0 ? formatCurrency(myRevenue / relevantSales.length) : '₹0.00'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-[#F5F8FC] border border-[#EDF2F9]">
                    <span className="text-xs text-[#4F585E]">Items Dispensed</span>
                    <span className="text-sm font-bold text-[#30363C]">
                      {relevantSales.reduce((s, t) => s + t.items.reduce((a, i) => a + i.quantity, 0), 0)} units
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="px-5 py-3 border-t border-[#EDF2F9] text-[11px] text-[#8897A2] flex items-center justify-between">
              <span>Active cashier:</span>
              <span className="font-semibold text-[#30363C]">{currentUser.name}</span>
            </div>
          </div>

          {/* Expiry & Stock Watch */}
          <div className="pe-card flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EDF2F9]">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-amber-500" />
                <h3 className="text-sm font-bold text-[#30363C]">Expiry & Stock Watch</h3>
              </div>
              <button
                onClick={() => setActiveTab('batches')}
                className="text-xs text-[#10847E] hover:text-[#0e746e] font-semibold flex items-center gap-1"
              >
                Batches <ChevronRight size={12} />
              </button>
            </div>

            <div className="flex-1 p-5 space-y-3">
              {/* OOS */}
              <div className="flex items-center justify-between p-3 rounded-lg border border-red-100 bg-red-50">
                <div>
                  <p className="text-xs font-semibold text-red-900">Out of Stock</p>
                  <p className="text-[10px] text-red-500">Zero units — cannot be dispensed</p>
                </div>
                <span className="text-lg font-black text-red-600">{outOfStockMedicines.length}</span>
              </div>
              {/* Expiring */}
              <div className="flex items-center justify-between p-3 rounded-lg border border-amber-100 bg-amber-50">
                <div>
                  <p className="text-xs font-semibold text-amber-900">Expiring (&lt; 90 days)</p>
                  <p className="text-[10px] text-amber-600">FIFO priority dispensing required</p>
                </div>
                <span className="text-lg font-black text-amber-600">{expiringBatches.length}</span>
              </div>
              {/* Low Stock */}
              <div className="flex items-center justify-between p-3 rounded-lg border border-[#E6EBF4] bg-[#F5F8FC]">
                <div>
                  <p className="text-xs font-semibold text-[#30363C]">Below Reorder Level</p>
                  <p className="text-[10px] text-[#8897A2]">Stock below minimum threshold</p>
                </div>
                <span className="text-lg font-black text-[#30363C]">{lowStockMedicines.length}</span>
              </div>
              {/* Expired */}
              <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50">
                <div>
                  <p className="text-xs font-semibold text-slate-700">Expired Batches</p>
                  <p className="text-[10px] text-slate-500">Remove from active dispensing</p>
                </div>
                <span className="text-lg font-black text-slate-500">{expiredBatches.length}</span>
              </div>
            </div>

            <div className="p-4 border-t border-[#EDF2F9]">
              {isAdmin ? (
                <button
                  onClick={() => setActiveTab('purchases')}
                  className="btn-secondary w-full justify-center text-xs py-2"
                >
                  <Truck size={14} />
                  Create Restock PO
                </button>
              ) : (
                <button
                  onClick={() => setActiveTab('alerts')}
                  className="btn-primary w-full justify-center text-xs py-2"
                >
                  <AlertTriangle size={14} />
                  View All Alerts
                </button>
              )}
            </div>
          </div>

        </div>

        {/* Footer note */}
        <div className="text-center text-[11px] text-[#B4C0D3] pb-2">
          PharmaPulse India &bull; FIFO Batch Deduction Active &bull; Gemini Vision AI Engine Online
        </div>

      </div>
    </div>
  );
};
