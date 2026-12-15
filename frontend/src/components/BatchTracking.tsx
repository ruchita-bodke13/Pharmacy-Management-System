import React, { useState } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import {
  Layers,
  Plus,
  Search,
  Calendar,
  X,
  Building2,
  Package
} from 'lucide-react';

interface BatchTrackingProps {
  initialMedicineFilter?: string;
}

export const BatchTracking: React.FC<BatchTrackingProps> = ({ initialMedicineFilter }) => {
  const { batches, medicines, suppliers, isAdmin, addBatch, formatCurrency, showToast } = usePharmacy();

  const [search, setSearch] = useState('');
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>(initialMedicineFilter || 'ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'NEAR_EXPIRY' | 'EXPIRED' | 'DEPLETED'>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // New batch form state
  const [targetMedId, setTargetMedId] = useState<string>(medicines[0]?.id || '');
  const [batchNumber, setBatchNumber] = useState('');
  const [quantity, setQuantity] = useState<number>(50);
  const [purchaseCost, setPurchaseCost] = useState<number>(40.0);
  const [sellingPrice, setSellingPrice] = useState<number>(85.0);
  const [mfgDate, setMfgDate] = useState('2025-01-01');
  const [expiryDate, setExpiryDate] = useState('2027-01-01');
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');

  const todayStr = new Date().toISOString().split('T')[0];
  const ninetyDaysStr = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const filteredBatches = batches.filter(batch => {
    const med = medicines.find(m => m.id === batch.medicineId);
    const medName = med ? med.name.toLowerCase() : '';
    const matchSearch =
      batch.batchNumber.toLowerCase().includes(search.toLowerCase()) ||
      medName.includes(search.toLowerCase()) ||
      (batch.supplierName && batch.supplierName.toLowerCase().includes(search.toLowerCase()));

    const matchMed = selectedMedicineId === 'ALL' || batch.medicineId === selectedMedicineId;

    let matchStatus = true;
    if (statusFilter === 'EXPIRED') {
      matchStatus = batch.expiryDate < todayStr;
    } else if (statusFilter === 'NEAR_EXPIRY') {
      matchStatus = batch.expiryDate >= todayStr && batch.expiryDate <= ninetyDaysStr && batch.quantity > 0;
    } else if (statusFilter === 'DEPLETED') {
      matchStatus = batch.quantity <= 0;
    } else if (statusFilter === 'ACTIVE') {
      matchStatus = batch.quantity > 0 && batch.expiryDate > ninetyDaysStr;
    }

    return matchSearch && matchMed && matchStatus;
  });

  const handleOpenAddModal = () => {
    if (!isAdmin) {
      showToast('Only Admin can log batches and view supplier origins.', 'error');
      return;
    }
    const defaultMed = medicines[0];
    setTargetMedId(defaultMed?.id || '');
    setBatchNumber(`LOT-${Date.now().toString().slice(-6)}`);
    setQuantity(50);
    setPurchaseCost(defaultMed ? defaultMed.price * 0.5 : 40.0);
    setSellingPrice(defaultMed ? defaultMed.price : 85.0);
    setMfgDate(new Date().toISOString().split('T')[0]);

    const exp = new Date();
    exp.setFullYear(exp.getFullYear() + 2);
    setExpiryDate(exp.toISOString().split('T')[0]);
    setSupplierId(suppliers[0]?.id || '');
    setShowAddModal(true);
  };

  const handleSaveBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchNumber.trim() || !targetMedId) {
      showToast('Batch number and target medicine are required.', 'warning');
      return;
    }

    const supplier = suppliers.find(s => s.id === supplierId);

    addBatch({
      batchNumber: batchNumber.trim(),
      medicineId: targetMedId,
      quantity: Number(quantity),
      initialQuantity: Number(quantity),
      purchaseCost: Number(purchaseCost),
      sellingPrice: Number(sellingPrice),
      mfgDate,
      expiryDate,
      supplierId: supplierId || 'unknown',
      supplierName: supplier ? supplier.name : 'Authorized Distributor',
      receivedDate: new Date().toISOString().split('T')[0]
    });

    showToast(`Batch ${batchNumber.trim()} logged successfully.`, 'success');
    setShowAddModal(false);
  };

  return (
    <div className="page-enter">
      {/* Sticky Page Header */}
      <div className="bg-white border-b border-[#E6EBF4] px-6 py-4 sticky top-0 z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-[#30363C]">Batch Tracking</h1>
            <span className="badge-teal font-semibold">{batches.length} Lots</span>
          </div>
          <p className="text-xs text-[#8897A2] mt-0.5">
            FIFO batch tracking, expiration lifecycles, stock quotas, and regulatory traceability
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Medicine filter dropdown */}
          <select
            value={selectedMedicineId}
            onChange={e => setSelectedMedicineId(e.target.value)}
            className="pe-select text-xs py-1.5 px-3 min-w-[200px]"
          >
            <option value="ALL">All Medicines ({medicines.length})</option>
            {medicines.map(m => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          {/* Status filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {[
              { id: 'ALL', label: 'All Lots' },
              { id: 'ACTIVE', label: 'Active' },
              { id: 'NEAR_EXPIRY', label: 'Near Expiry' },
              { id: 'EXPIRED', label: 'Expired' },
              { id: 'DEPLETED', label: 'Depleted' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#10847E] text-white shadow-sm'
                    : 'bg-white text-[#4F585E] border border-[#E6EBF4] hover:bg-[#F5F8FC]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {isAdmin && (
            <button
              onClick={handleOpenAddModal}
              className="btn-primary text-xs py-1.5 px-3 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Log Batch</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-6 space-y-4">
        {/* Search Bar & Counter */}
        <div className="pe-card p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#8897A2] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search batch number, medicine, or supplier..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pe-input pl-9 py-1.5 text-xs w-full"
            />
          </div>

          <div className="text-xs text-[#8897A2] self-end sm:self-auto">
            Showing <span className="font-bold text-[#30363C]">{filteredBatches.length}</span> of{' '}
            <span className="font-bold text-[#30363C]">{batches.length}</span> batch records
          </div>
        </div>

        {/* Batches Table */}
        <div className="pe-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="pe-table w-full">
              <thead>
                <tr>
                  <th>Batch #</th>
                  <th>Medicine</th>
                  <th>Supplier</th>
                  <th className="text-center">Qty / Initial</th>
                  <th className="text-right">MRP (₹)</th>
                  <th>Mfg Date</th>
                  <th>Expiry Date</th>
                  <th className="text-center">Status</th>
                  {isAdmin && <th className="text-right">Purchase Cost</th>}
                </tr>
              </thead>
              <tbody>
                {filteredBatches.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 9 : 8} className="text-center py-12 text-[#8897A2] text-xs">
                      No batches matched the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredBatches.map(batch => {
                    const med = medicines.find(m => m.id === batch.medicineId);
                    const isExpired = batch.expiryDate < todayStr;
                    const isNearExpiry = !isExpired && batch.expiryDate <= ninetyDaysStr && batch.quantity > 0;
                    const isDepleted = batch.quantity <= 0;

                    return (
                      <tr key={batch.id}>
                        {/* Batch # */}
                        <td>
                          <div className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-[#10847E] shrink-0" />
                            <span className="font-mono font-bold text-xs text-[#30363C]">
                              {batch.batchNumber}
                            </span>
                          </div>
                        </td>

                        {/* Medicine */}
                        <td>
                          <div className="font-semibold text-[#30363C] text-xs">
                            {med?.name || 'Unknown Formulation'}
                          </div>
                          <div className="text-[11px] text-[#8897A2]">{med?.genericName}</div>
                        </td>

                        {/* Supplier */}
                        <td>
                          <div className="flex items-center gap-1.5 text-xs text-[#4F585E]">
                            <Building2 className="w-3.5 h-3.5 text-[#8897A2] shrink-0" />
                            <span className="truncate max-w-[150px]">
                              {batch.supplierName || 'Authorized Distributor'}
                            </span>
                          </div>
                        </td>

                        {/* Qty / Initial */}
                        <td className="text-center">
                          <span className="font-bold text-xs text-[#30363C]">{batch.quantity}</span>
                          <span className="text-xs text-[#8897A2]"> / {batch.initialQuantity}</span>
                        </td>

                        {/* MRP (₹) */}
                        <td className="text-right font-bold text-xs text-[#30363C]">
                          {formatCurrency(batch.sellingPrice)}
                        </td>

                        {/* Mfg Date */}
                        <td className="text-xs text-[#4F585E]">
                          {batch.mfgDate}
                        </td>

                        {/* Expiry Date */}
                        <td>
                          <div className="flex items-center gap-1 text-xs">
                            <Calendar className="w-3.5 h-3.5 text-[#8897A2]" />
                            <span
                              className={`font-semibold ${
                                isExpired
                                  ? 'text-[#F47779]'
                                  : isNearExpiry
                                  ? 'text-[#FF9341]'
                                  : 'text-[#4F585E]'
                              }`}
                            >
                              {batch.expiryDate}
                            </span>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="text-center">
                          {isExpired ? (
                            <span className="badge-error">EXPIRED</span>
                          ) : isNearExpiry ? (
                            <span className="badge-warning">NEAR EXPIRY</span>
                          ) : isDepleted ? (
                            <span className="badge-muted">DEPLETED</span>
                          ) : (
                            <span className="badge-success">ACTIVE</span>
                          )}
                        </td>

                        {/* Purchase Cost (Admin only) */}
                        {isAdmin && (
                          <td className="text-right font-medium text-xs text-[#4F585E]">
                            {formatCurrency(batch.purchaseCost)}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add New Batch Modal (Admin Only) */}
      {showAddModal && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="pe-card max-w-lg w-full p-6 shadow-xl relative my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#E6EBF4]">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-[#10847E]" />
                <h3 className="text-sm font-bold text-[#30363C]">Log Incoming Batch</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-[#8897A2] hover:text-[#30363C] p-1 rounded transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBatch} className="space-y-4 pt-4">
              <div>
                <label className="pe-label">Target Formulation *</label>
                <select
                  value={targetMedId}
                  onChange={e => {
                    setTargetMedId(e.target.value);
                    const selected = medicines.find(m => m.id === e.target.value);
                    if (selected) {
                      setSellingPrice(selected.price);
                      setPurchaseCost(selected.price * 0.5);
                    }
                  }}
                  className="pe-select"
                >
                  {medicines.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.genericName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="pe-label">Batch Lot Number *</label>
                  <input
                    type="text"
                    required
                    value={batchNumber}
                    onChange={e => setBatchNumber(e.target.value)}
                    placeholder="e.g. LOT-2026-X1"
                    className="pe-input font-mono"
                  />
                </div>

                <div>
                  <label className="pe-label">Quantity Received *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantity}
                    onChange={e => setQuantity(Number(e.target.value))}
                    className="pe-input font-bold"
                  />
                </div>

                <div>
                  <label className="pe-label">Purchase Cost (₹/unit)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={purchaseCost}
                    onChange={e => setPurchaseCost(Number(e.target.value))}
                    className="pe-input"
                  />
                </div>

                <div>
                  <label className="pe-label">Selling MRP (₹/unit)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={sellingPrice}
                    onChange={e => setSellingPrice(Number(e.target.value))}
                    className="pe-input font-bold"
                  />
                </div>

                <div>
                  <label className="pe-label">Manufacturing Date</label>
                  <input
                    type="date"
                    required
                    value={mfgDate}
                    onChange={e => setMfgDate(e.target.value)}
                    className="pe-input"
                  />
                </div>

                <div>
                  <label className="pe-label">Expiry Date *</label>
                  <input
                    type="date"
                    required
                    value={expiryDate}
                    onChange={e => setExpiryDate(e.target.value)}
                    className="pe-input font-semibold text-[#F47779]"
                  />
                </div>
              </div>

              <div>
                <label className="pe-label">Supplier Distributor</label>
                <select
                  value={supplierId}
                  onChange={e => setSupplierId(e.target.value)}
                  className="pe-select"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.paymentTerms})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-[#E6EBF4]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Save Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
