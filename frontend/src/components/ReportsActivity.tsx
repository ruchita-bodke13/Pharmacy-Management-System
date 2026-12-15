import React, { useState } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { SaleTransaction } from '../types';
import { UserAvatar } from './UserAvatar';
import {
  BarChart3, TrendingUp, Download, Users, Receipt,
  Search, IndianRupee, ShieldAlert, Layers, FileText, Eye
} from 'lucide-react';

interface ReportsActivityProps {
  onViewReceipt: (sale: SaleTransaction) => void;
}

export const ReportsActivity: React.FC<ReportsActivityProps> = ({ onViewReceipt }) => {
  const { sales, batches, users, isAdmin, formatCurrency } = usePharmacy();
  const [searchInvoice, setSearchInvoice] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('ALL');

  if (!isAdmin) {
    return (
      <div className="page-enter p-6">
        <div className="pe-card p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
            <ShieldAlert size={28} className="text-red-500" />
          </div>
          <h3 className="text-base font-bold text-[#30363C]">Financial Reports — Admin Only</h3>
          <p className="text-xs text-[#8897A2] max-w-sm mx-auto">
            Profit margins, trade balance sheets, and cashier audits are restricted to the pharmacy owner.
          </p>
        </div>
      </div>
    );
  }

  const totalRevenue = sales.reduce((s, t) => s + t.totalAmount, 0);
  const totalProfit = sales.reduce((s, t) => s + t.totalProfit, 0);
  const totalTax = sales.reduce((s, t) => s + t.taxAmount, 0);
  const totalDiscount = sales.reduce((s, t) => s + t.discountAmount, 0);
  const avgOrderValue = sales.length > 0 ? totalRevenue / sales.length : 0;
  const inventoryCostValue = batches.reduce((s, b) => s + b.quantity * b.purchaseCost, 0);
  const inventoryRetailValue = batches.reduce((s, b) => s + b.quantity * b.sellingPrice, 0);

  const staffActivity = users.map(user => {
    const userSales = sales.filter(s => s.cashierId === user.id);
    const revenue = userSales.reduce((s, t) => s + t.totalAmount, 0);
    const profit = userSales.reduce((s, t) => s + t.totalProfit, 0);
    const count = userSales.length;
    return { user, count, revenue, profit, aov: count > 0 ? revenue / count : 0 };
  });

  const filteredSales = sales.filter(s => {
    const matchSearch =
      s.invoiceNumber.toLowerCase().includes(searchInvoice.toLowerCase()) ||
      (s.customerName && s.customerName.toLowerCase().includes(searchInvoice.toLowerCase())) ||
      s.cashierName.toLowerCase().includes(searchInvoice.toLowerCase());
    const matchStaff = selectedStaff === 'ALL' || s.cashierId === selectedStaff;
    return matchSearch && matchStaff;
  });

  const handleExportCSV = () => {
    const headers = ['Invoice Number', 'Timestamp', 'Cashier', 'Customer', 'Items Count', 'Subtotal (INR)', 'GST (INR)', 'Discount (INR)', 'Total Amount (INR)', 'Payment Mode'];
    const rows = sales.map(s => [s.invoiceNumber, s.timestamp, s.cashierName, s.customerName || 'Walk-in', s.items.reduce((acc, i) => acc + i.quantity, 0), s.subtotal.toFixed(2), s.taxAmount.toFixed(2), s.discountAmount.toFixed(2), s.totalAmount.toFixed(2), s.paymentMethod]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `pharmapulse_sales_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const profitPct = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0.0';

  return (
    <div className="page-enter">
      {/* Page Header */}
      <div className="bg-white border-b border-[#E6EBF4] px-6 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-[#30363C]">Financial Reports</h1>
              <span className="badge-teal">Admin Only</span>
            </div>
            <p className="text-xs text-[#8897A2] mt-0.5">Gross revenue, profit margins, GST collections, inventory valuation, and cashier audits.</p>
          </div>
          <button onClick={handleExportCSV} className="btn-secondary text-xs py-2">
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Gross Sales Revenue', value: formatCurrency(totalRevenue), sub: `${sales.length} invoices`, icon: <IndianRupee size={16} className="text-[#10847E]" />, iconBg: '#E8F7F3', accent: '#10847E' },
            { label: 'Gross Profit (Owner)', value: formatCurrency(totalProfit), sub: `${profitPct}% margin`, icon: <TrendingUp size={16} className="text-teal-600" />, iconBg: '#E8F7F3', accent: '#15ACA5' },
            { label: 'Avg Ticket Size (AOV)', value: formatCurrency(avgOrderValue), sub: `GST collected: ${formatCurrency(totalTax)}`, icon: <Receipt size={16} className="text-blue-600" />, iconBg: '#EFF6FF', accent: '#3B82F6' },
            { label: 'Inventory Cost Value', value: formatCurrency(inventoryCostValue), sub: `Retail potential: ${formatCurrency(inventoryRetailValue)}`, icon: <Layers size={16} className="text-amber-600" />, iconBg: '#FEF3C7', accent: '#FF9341' },
          ].map(card => (
            <div key={card.label} className="pe-card p-5" style={{ borderLeft: `3px solid ${card.accent}` }}>
              <div className="flex items-start justify-between mb-3">
                <span className="text-xs font-semibold text-[#8897A2]">{card.label}</span>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: card.iconBg }}>{card.icon}</div>
              </div>
              <div className="text-xl font-bold text-[#30363C]">{card.value}</div>
              <p className="text-[11px] text-[#8897A2] mt-1.5">{card.sub}</p>
            </div>
          ))}
        </div>

        {/* Staff Performance */}
        <div className="pe-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EDF2F9] flex items-center gap-2">
            <Users size={16} className="text-blue-600" />
            <h3 className="text-sm font-bold text-[#30363C]">Cashier & Staff Shift Breakdown</h3>
            <span className="text-xs text-[#8897A2] ml-auto">Activity by user account</span>
          </div>
          <div className="overflow-x-auto">
            <table className="pe-table w-full">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Role</th>
                  <th className="text-center">Transactions</th>
                  <th className="text-right">Revenue</th>
                  <th className="text-right">Avg Order</th>
                  <th className="text-right">Gross Profit</th>
                  <th className="text-center">Share</th>
                </tr>
              </thead>
              <tbody>
                {staffActivity.map(({ user, count, revenue, profit, aov }) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <UserAvatar user={user} size="sm" />
                        <div>
                          <span className="text-xs font-semibold text-[#30363C] block">{user.name}</span>
                          <span className="text-[10px] text-[#8897A2]">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={user.role === 'ADMIN' ? 'badge-teal' : 'badge-info'}>
                        {user.role === 'ADMIN' ? 'Owner Admin' : 'Cashier'}
                      </span>
                      {user.shift && <span className="text-[10px] text-[#8897A2] block mt-0.5">{user.shift}</span>}
                    </td>
                    <td className="text-center font-bold text-[#30363C]">{count}</td>
                    <td className="text-right font-bold text-[#30363C]">{formatCurrency(revenue)}</td>
                    <td className="text-right text-[#4F585E]">{formatCurrency(aov)}</td>
                    <td className="text-right font-bold text-[#10847E]">{formatCurrency(profit)}</td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <div className="w-16 h-1.5 rounded-full bg-[#E6EBF4] overflow-hidden">
                          <div className="h-full rounded-full bg-[#10847E]" style={{ width: `${totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0}%` }} />
                        </div>
                        <span className="text-[10px] font-semibold text-[#4F585E]">
                          {totalRevenue > 0 ? `${((revenue / totalRevenue) * 100).toFixed(0)}%` : '0%'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sales Invoices Ledger */}
        <div className="pe-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EDF2F9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#30363C]">Audit Transaction Ledger</h3>
              <p className="text-[11px] text-[#8897A2]">{filteredSales.length} of {sales.length} invoices shown</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8897A2]" />
                <input
                  type="text"
                  placeholder="Search invoice or patient..."
                  value={searchInvoice}
                  onChange={e => setSearchInvoice(e.target.value)}
                  className="pe-input pl-8 py-1.5 text-xs w-52"
                />
              </div>
              <select
                value={selectedStaff}
                onChange={e => setSelectedStaff(e.target.value)}
                className="pe-select py-1.5 text-xs"
              >
                <option value="ALL">All Staff</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="pe-table w-full">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Timestamp</th>
                  <th>Cashier</th>
                  <th>Patient / Doctor</th>
                  <th>Items</th>
                  <th className="text-center">Payment</th>
                  <th className="text-right">GST</th>
                  <th className="text-right">Total</th>
                  <th className="text-center">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-8 text-[#8897A2]">
                      No sales data found.
                    </td>
                  </tr>
                ) : filteredSales.map(sale => (
                  <tr key={sale.id}>
                    <td className="font-mono font-bold text-[#30363C]">{sale.invoiceNumber}</td>
                    <td className="text-[11px] text-[#8897A2]">{sale.timestamp}</td>
                    <td className="font-medium text-[#30363C]">{sale.cashierName}</td>
                    <td>
                      <span className="font-semibold text-[#30363C] block">{sale.customerName || 'Walk-in'}</span>
                      {sale.doctorName && <span className="text-[10px] text-[#8897A2]">Dr. {sale.doctorName}</span>}
                    </td>
                    <td>
                      <span className="font-semibold text-[#30363C]">{sale.items.length} items</span>
                      <span className="text-[10px] text-[#8897A2] block">{sale.items.map(i => i.medicineName.split(' ')[0]).slice(0, 2).join(', ')}{sale.items.length > 2 ? '...' : ''}</span>
                    </td>
                    <td className="text-center">
                      <span className="badge-muted uppercase text-[10px]">{sale.paymentMethod}</span>
                    </td>
                    <td className="text-right text-[#4F585E]">{formatCurrency(sale.taxAmount)}</td>
                    <td className="text-right font-bold text-[#10847E]">{formatCurrency(sale.totalAmount)}</td>
                    <td className="text-center">
                      <button
                        onClick={() => onViewReceipt(sale)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#E8F7F3] text-[#10847E] text-[10px] font-semibold hover:bg-[#10847E] hover:text-white transition"
                      >
                        <Eye size={12} /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredSales.length > 0 && (
            <div className="px-5 py-3 border-t border-[#EDF2F9] flex justify-between text-xs text-[#8897A2]">
              <span>Discount given: <span className="font-semibold text-[#30363C]">{formatCurrency(totalDiscount)}</span></span>
              <span>Total GST collected: <span className="font-semibold text-[#30363C]">{formatCurrency(totalTax)}</span></span>
              <span>Net total: <span className="font-bold text-[#10847E]">{formatCurrency(totalRevenue)}</span></span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
