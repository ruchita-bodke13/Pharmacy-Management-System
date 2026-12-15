import React, { useState } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import { Supplier } from '../types';
import {
  Truck, Plus, Building, Phone, Mail, FileText,
  CheckCircle2, Layers, IndianRupee, PackageCheck,
  X, Star, ShieldAlert
} from 'lucide-react';

interface SuppliersPurchasesProps {
  preselectedMedicineId?: string;
}

export const SuppliersPurchases: React.FC<SuppliersPurchasesProps> = ({ preselectedMedicineId }) => {
  const { suppliers, medicines, purchaseOrders, isAdmin, addSupplier, receivePurchaseOrder, formatCurrency, showToast } = usePharmacy();
  const [activeTab, setActiveTab] = useState<'PURCHASE_ENTRY' | 'SUPPLIERS_LIST' | 'PO_HISTORY'>('PURCHASE_ENTRY');
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supAddress, setSupAddress] = useState('');
  const [supGstin, setSupGstin] = useState('');
  const [supPaymentTerms, setSupPaymentTerms] = useState('Net 30 Days');
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(suppliers[0]?.id || '');
  const [orderItems, setOrderItems] = useState([{
    medicineId: preselectedMedicineId || medicines[0]?.id || '',
    batchNumber: `LOT-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
    mfgDate: new Date().toISOString().split('T')[0],
    expiryDate: new Date(Date.now() + 500 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    quantity: 100, purchaseCost: 40.00, sellingPrice: 85.00
  }]);

  if (!isAdmin) {
    return (
      <div className="page-enter p-6">
        <div className="pe-card p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
            <ShieldAlert size={28} className="text-red-500" />
          </div>
          <h3 className="text-base font-bold text-[#30363C]">Access Restricted: Admin Only</h3>
          <p className="text-xs text-[#8897A2] max-w-sm mx-auto">
            Supplier contracts and wholesale purchase costs are restricted to the pharmacy owner. Cashiers do not have permission to view this section.
          </p>
        </div>
      </div>
    );
  }

  const handleAddItemRow = () => {
    const med = medicines[0];
    setOrderItems([...orderItems, { medicineId: med?.id || '', batchNumber: `LOT-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`, mfgDate: new Date().toISOString().split('T')[0], expiryDate: new Date(Date.now() + 500 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], quantity: 50, purchaseCost: med ? med.price * 0.5 : 35.00, sellingPrice: med ? med.price : 75.00 }]);
  };

  const handleRemoveItemRow = (index: number) => {
    if (orderItems.length <= 1) return;
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...orderItems];
    (updated[index] as any)[field] = value;
    if (field === 'medicineId') {
      const med = medicines.find(m => m.id === value);
      if (med) { updated[index].sellingPrice = med.price; updated[index].purchaseCost = med.price * 0.52; }
    }
    setOrderItems(updated);
  };

  const handleSubmitGRN = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplierId) { showToast('Please select a supplier.', 'warning'); return; }
    const formattedItems = orderItems.map(item => {
      const med = medicines.find(m => m.id === item.medicineId);
      return { medicineId: item.medicineId, medicineName: med ? med.name : 'Unknown Medicine', batchNumber: item.batchNumber, mfgDate: item.mfgDate, expiryDate: item.expiryDate, quantity: Number(item.quantity), purchaseCost: Number(item.purchaseCost), sellingPrice: Number(item.sellingPrice) };
    });
    receivePurchaseOrder({ supplierId: selectedSupplierId, items: formattedItems });
    setOrderItems([{ medicineId: medicines[0]?.id || '', batchNumber: `LOT-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`, mfgDate: new Date().toISOString().split('T')[0], expiryDate: new Date(Date.now() + 500 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], quantity: 100, purchaseCost: 40.00, sellingPrice: 85.00 }]);
    setActiveTab('PO_HISTORY');
  };

  const handleSaveSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) { showToast('Supplier name is required.', 'warning'); return; }
    addSupplier({ name: supName.trim(), contactPerson: supContact.trim() || 'Procurement Rep', phone: supPhone.trim() || '+91 98000 00000', email: supEmail.trim() || 'orders@pharma.in', address: supAddress.trim() || 'Pharma Zone, Mumbai, MH', gstin: supGstin.trim() || '27AABCS0000A1Z0', paymentTerms: supPaymentTerms, rating: 4.8 });
    setShowSupplierModal(false); setSupName(''); setSupContact(''); setSupPhone(''); setSupEmail(''); setSupAddress(''); setSupGstin('');
  };

  const totalPOCost = orderItems.reduce((sum, item) => sum + item.quantity * item.purchaseCost, 0);

  const tabs = [
    { id: 'PURCHASE_ENTRY', label: 'Record Inward Stock (GRN)' },
    { id: 'PO_HISTORY', label: `PO History (${purchaseOrders.length})` },
    { id: 'SUPPLIERS_LIST', label: `Suppliers (${suppliers.length})` },
  ];

  return (
    <div className="page-enter">
      {/* Page Header */}
      <div className="bg-white border-b border-[#E6EBF4] px-6 py-4 sticky top-0 z-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-[#30363C]">Suppliers &amp; Purchases</h1>
              <span className="badge-teal">Admin Only</span>
            </div>
            <p className="text-xs text-[#8897A2] mt-0.5">Record incoming stock (GRN), manage supplier contracts, and view purchase order history.</p>
          </div>
          <div className="flex items-center gap-2">
            {tabs.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id as any)} className={`px-3 py-2 rounded text-xs font-semibold whitespace-nowrap transition border ${activeTab === t.id ? 'bg-[#10847E] text-white border-[#10847E]' : 'bg-white text-[#4F585E] border-[#E6EBF4] hover:border-[#10847E] hover:bg-[#E8F7F3]'}`}>{t.label}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">

        {/* Tab: GRN Entry */}
        {activeTab === 'PURCHASE_ENTRY' && (
          <form onSubmit={handleSubmitGRN} className="space-y-4">
            <div className="pe-card p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EDF2F9]">
                <div>
                  <h3 className="font-bold text-sm text-[#30363C] flex items-center gap-2"><PackageCheck size={16} className="text-[#10847E]" />Receive Stock Shipment &amp; Auto-Generate Batches</h3>
                  <p className="text-[11px] text-[#8897A2] mt-0.5">Each line item automatically creates a traceable FIFO batch in inventory upon confirmation.</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <label className="pe-label mb-0 whitespace-nowrap">Supplier / Distributor:</label>
                  <select value={selectedSupplierId} onChange={e => setSelectedSupplierId(e.target.value)} className="pe-select text-xs py-1.5">
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} ({s.paymentTerms})</option>)}
                  </select>
                </div>
              </div>

              {/* Items Table Header */}
              <div className="grid grid-cols-12 text-[10px] font-bold text-[#8897A2] uppercase tracking-wider px-2 gap-2">
                <span className="col-span-3">Formulation SKU</span>
                <span className="col-span-2">Lot Number</span>
                <span className="col-span-1 text-center">Qty</span>
                <span className="col-span-2 text-right">Cost ₹/unit</span>
                <span className="col-span-2 text-right">MRP ₹/unit</span>
                <span className="col-span-1">Expiry</span>
                <span className="col-span-1"></span>
              </div>

              <div className="space-y-2">
                {orderItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 p-3 rounded-lg bg-[#F5F8FC] border border-[#E6EBF4] items-center">
                    <div className="col-span-3">
                      <select value={item.medicineId} onChange={e => handleItemChange(idx, 'medicineId', e.target.value)} className="pe-select text-xs py-1.5">
                        {medicines.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input type="text" required value={item.batchNumber} onChange={e => handleItemChange(idx, 'batchNumber', e.target.value)} placeholder="Lot No." className="pe-input text-xs py-1.5 font-mono" />
                    </div>
                    <div className="col-span-1">
                      <input type="number" required min={1} value={item.quantity} onChange={e => handleItemChange(idx, 'quantity', Number(e.target.value))} className="pe-input text-xs py-1.5 text-center font-bold" />
                    </div>
                    <div className="col-span-2">
                      <input type="number" step="0.01" required value={item.purchaseCost} onChange={e => handleItemChange(idx, 'purchaseCost', Number(e.target.value))} className="pe-input text-xs py-1.5 text-right" />
                    </div>
                    <div className="col-span-2">
                      <input type="number" step="0.01" required value={item.sellingPrice} onChange={e => handleItemChange(idx, 'sellingPrice', Number(e.target.value))} className="pe-input text-xs py-1.5 text-right font-bold text-[#10847E]" />
                    </div>
                    <div className="col-span-1">
                      <input type="date" required value={item.expiryDate} onChange={e => handleItemChange(idx, 'expiryDate', e.target.value)} className="pe-input text-[11px] py-1.5" />
                    </div>
                    <div className="col-span-1 text-right">
                      <button type="button" disabled={orderItems.length <= 1} onClick={() => handleRemoveItemRow(idx)} className="p-1 text-[#8897A2] hover:text-red-500 disabled:opacity-30">
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-[#EDF2F9]">
                <button type="button" onClick={handleAddItemRow} className="btn-ghost text-xs border border-[#E6EBF4]">
                  <Plus size={14} /> Add Another Line Item
                </button>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[#8897A2]">Total GRN Invoice:</span>
                  <span className="text-lg font-black text-[#30363C]">{formatCurrency(totalPOCost)}</span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button type="submit" className="btn-primary px-6 py-2.5">
                  <CheckCircle2 size={16} /> Confirm Stock Inward &amp; Create Batches
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Tab: PO History */}
        {activeTab === 'PO_HISTORY' && (
          <div className="pe-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EDF2F9] flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#30363C]">Inward Purchase Order History</h3>
              <span className="text-xs text-[#8897A2]">{purchaseOrders.length} records logged</span>
            </div>
            {purchaseOrders.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#8897A2]">No purchase orders logged yet. Use "Record Inward Stock" to log shipments.</div>
            ) : (
              <div className="divide-y divide-[#EDF2F9]">
                {purchaseOrders.map(po => (
                  <div key={po.id} className="p-5 space-y-3 hover:bg-[#F5F8FC] transition">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#30363C] bg-[#F5F8FC] border border-[#E6EBF4] px-2.5 py-1 rounded">{po.poNumber}</span>
                        <span className="font-semibold text-xs text-[#4F585E]">{po.supplierName}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-[#8897A2]">{po.receivedAt || po.date}</span>
                        <span className="badge-success">{po.status}</span>
                        <span className="font-black text-[#30363C]">{formatCurrency(po.totalAmount)}</span>
                      </div>
                    </div>
                    <div className="bg-[#F5F8FC] rounded-lg border border-[#E6EBF4] p-3 text-[11px] space-y-1.5">
                      {po.items.map((it, i) => (
                        <div key={i} className="flex items-center justify-between text-[#4F585E]">
                          <span>{it.medicineName} <span className="font-mono text-[#8897A2]">(Lot: {it.batchNumber})</span></span>
                          <span>{it.quantity} units @ {formatCurrency(it.purchaseCost)} = <span className="font-semibold text-[#30363C]">{formatCurrency(it.quantity * it.purchaseCost)}</span></span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-[#8897A2]">Received by: {po.receivedBy || 'Admin'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Suppliers Directory */}
        {activeTab === 'SUPPLIERS_LIST' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button onClick={() => setShowSupplierModal(true)} className="btn-primary text-xs">
                <Plus size={14} /> Register New Supplier
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {suppliers.map(sup => (
                <div key={sup.id} className="pe-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2.5 rounded-lg bg-[#E8F7F3]">
                        <Building size={18} className="text-[#10847E]" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-[#30363C]">{sup.name}</h4>
                        <p className="text-[11px] text-[#8897A2]">Contact: {sup.contactPerson}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                      <Star size={12} className="fill-amber-400" />
                      <span>{sup.rating}</span>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs text-[#4F585E] pt-2 border-t border-[#EDF2F9]">
                    <div className="flex items-center gap-2"><Phone size={12} className="text-[#8897A2]" /><span>{sup.phone}</span></div>
                    <div className="flex items-center gap-2"><Mail size={12} className="text-[#8897A2]" /><span>{sup.email}</span></div>
                    <div className="flex items-center gap-2 font-mono text-[11px]"><FileText size={12} className="text-[#8897A2]" /><span>GSTIN: {sup.gstin}</span></div>
                  </div>
                  <div className="pt-2 flex items-center justify-between text-[11px]">
                    <span className="badge-muted">Terms: {sup.paymentTerms}</span>
                    <button onClick={() => { setSelectedSupplierId(sup.id); setActiveTab('PURCHASE_ENTRY'); }} className="text-[#10847E] hover:text-[#0e746e] font-bold transition">
                      Create PO &rarr;
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Supplier Modal */}
      {showSupplierModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-[#E6EBF4]">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDF2F9] mb-4">
              <h3 className="text-base font-bold text-[#30363C]">Register New Supplier / Distributor</h3>
              <button onClick={() => setShowSupplierModal(false)} className="p-1 text-[#8897A2] hover:text-[#30363C] rounded">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveSupplier} className="space-y-3 text-xs">
              <div><label className="pe-label">Company / Distributor Name *</label><input type="text" required value={supName} onChange={e => setSupName(e.target.value)} placeholder="e.g. Sun Pharma Distributors" className="pe-input" /></div>
              <div><label className="pe-label">Contact Person</label><input type="text" value={supContact} onChange={e => setSupContact(e.target.value)} placeholder="e.g. Suresh Singhania" className="pe-input" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><label className="pe-label">Mobile No.</label><input type="text" value={supPhone} onChange={e => setSupPhone(e.target.value)} placeholder="+91 98200 00000" className="pe-input" /></div>
                <div><label className="pe-label">Email</label><input type="email" value={supEmail} onChange={e => setSupEmail(e.target.value)} placeholder="orders@pharma.in" className="pe-input" /></div>
              </div>
              <div><label className="pe-label">GSTIN Number *</label><input type="text" required value={supGstin} onChange={e => setSupGstin(e.target.value)} placeholder="27AABCS1429B1Z5" className="pe-input font-mono" /></div>
              <div>
                <label className="pe-label">Credit Payment Terms</label>
                <select value={supPaymentTerms} onChange={e => setSupPaymentTerms(e.target.value)} className="pe-select">
                  <option value="Net 30 Days">Net 30 Days</option>
                  <option value="Net 15 Days">Net 15 Days</option>
                  <option value="Cash on Delivery (COD)">Cash on Delivery (COD)</option>
                  <option value="Advance Payment">Advance Payment</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#EDF2F9] mt-2">
                <button type="button" onClick={() => setShowSupplierModal(false)} className="btn-ghost border border-[#E6EBF4]">Cancel</button>
                <button type="submit" className="btn-primary">Save Supplier</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
