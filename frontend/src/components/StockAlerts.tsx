import React, { useState, useMemo } from 'react';
import { usePharmacy } from '../context/PharmacyContext';
import {
  AlertTriangle,
  Clock,
  Package,
  Truck,
  ArrowRight,
  ShieldAlert,
  CheckCircle2,
  Calendar,
  MapPin,
  AlertCircle
} from 'lucide-react';

interface StockAlertsProps {
  setActiveTab: (tab: string) => void;
  onInitiateRestock?: (medicineId: string) => void;
}

interface AlertItem {
  id: string;
  type: 'OUT_OF_STOCK' | 'LOW_STOCK' | 'EXPIRING' | 'EXPIRED';
  title: string;
  genericName?: string;
  category?: string;
  locationRack?: string;
  badgeLabel: string;
  badgeClass: string;
  borderLeftClass: string;
  currentStockText: string;
  reorderLevelText?: string;
  expiryDate?: string;
  batchNumber?: string;
  price?: number;
  medicineId?: string;
}

export const StockAlerts: React.FC<StockAlertsProps> = ({ setActiveTab, onInitiateRestock }) => {
  const {
    lowStockMedicines,
    outOfStockMedicines,
    expiringBatches,
    expiredBatches,
    medicines,
    isAdmin,
    formatCurrency,
    showToast
  } = usePharmacy();

  const [activeFilter, setActiveFilter] = useState<'ALL' | 'OUT_OF_STOCK' | 'LOW_STOCK' | 'EXPIRING' | 'EXPIRED'>('ALL');

  const handleRestockClick = (medicineId: string) => {
    if (!isAdmin) {
      showToast('Restock alert reported to Owner Admin.', 'info');
      return;
    }
    if (onInitiateRestock) {
      onInitiateRestock(medicineId);
    }
    setActiveTab('purchases');
  };

  const totalCritical =
    outOfStockMedicines.length + lowStockMedicines.length + expiringBatches.length + expiredBatches.length;

  const allAlerts = useMemo<AlertItem[]>(() => {
    const list: AlertItem[] = [];

    // 1. Out of stock items (border red: #F47779)
    outOfStockMedicines.forEach(med => {
      list.push({
        id: `oos-${med.id}`,
        type: 'OUT_OF_STOCK',
        title: med.name,
        genericName: med.genericName,
        category: med.category,
        locationRack: med.locationRack,
        badgeLabel: 'Out of Stock',
        badgeClass: 'badge-error',
        borderLeftClass: 'border-l-4 border-l-[#F47779]',
        currentStockText: '0 units',
        reorderLevelText: `Min reorder level: ${med.reorderLevel} units`,
        price: med.price,
        medicineId: med.id
      });
    });

    // 2. Low stock items (border amber: #FF9341)
    lowStockMedicines.forEach(med => {
      const shortage = Math.max(0, med.reorderLevel - med.totalStock);
      list.push({
        id: `low-${med.id}`,
        type: 'LOW_STOCK',
        title: med.name,
        genericName: med.genericName,
        category: med.category,
        locationRack: med.locationRack,
        badgeLabel: 'Low Stock',
        badgeClass: 'badge-warning',
        borderLeftClass: 'border-l-4 border-l-[#FF9341]',
        currentStockText: `${med.totalStock} units`,
        reorderLevelText: `Min: ${med.reorderLevel} units (${shortage} shortage)`,
        price: med.price,
        medicineId: med.id
      });
    });

    // 3. Expiring soon batches (border amber: #FF9341)
    expiringBatches.forEach(b => {
      const med = medicines.find(m => m.id === b.medicineId);
      list.push({
        id: `expiring-${b.id}`,
        type: 'EXPIRING',
        title: med?.name || 'Formulation',
        genericName: med?.genericName,
        category: med?.category,
        locationRack: med?.locationRack,
        badgeLabel: 'Expiring Soon',
        badgeClass: 'badge-warning',
        borderLeftClass: 'border-l-4 border-l-[#FF9341]',
        currentStockText: `${b.quantity} units`,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        price: b.sellingPrice,
        medicineId: b.medicineId
      });
    });

    // 4. Expired batches (border grey: #8897A2)
    expiredBatches.forEach(b => {
      const med = medicines.find(m => m.id === b.medicineId);
      list.push({
        id: `expired-${b.id}`,
        type: 'EXPIRED',
        title: med?.name || 'Formulation',
        genericName: med?.genericName,
        category: med?.category,
        locationRack: med?.locationRack,
        badgeLabel: 'Expired',
        badgeClass: 'badge-muted',
        borderLeftClass: 'border-l-4 border-l-[#8897A2]',
        currentStockText: `${b.quantity} units`,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        price: b.sellingPrice,
        medicineId: b.medicineId
      });
    });

    return list;
  }, [outOfStockMedicines, lowStockMedicines, expiringBatches, expiredBatches, medicines]);

  const filteredAlerts = useMemo(() => {
    if (activeFilter === 'ALL') return allAlerts;
    return allAlerts.filter(item => item.type === activeFilter);
  }, [allAlerts, activeFilter]);

  return (
    <div className="page-enter">
      {/* Sticky Page Header */}
      <div className="bg-white border-b border-[#E6EBF4] px-6 py-4 sticky top-0 z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#30363C]">Stock & Expiry Alerts</h1>
          <p className="text-xs text-[#8897A2] mt-0.5">
            Real-time inventory safety deficits, low stock reorder thresholds, and batch expiry tracking
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="badge-error">
            <AlertCircle className="w-3 h-3" />
            <span>{outOfStockMedicines.length} Out of Stock</span>
          </span>
          <span className="badge-warning">
            <Package className="w-3 h-3" />
            <span>{lowStockMedicines.length} Low Stock</span>
          </span>
          <span className="badge-warning">
            <Clock className="w-3 h-3" />
            <span>{expiringBatches.length} Expiring Soon</span>
          </span>
          {expiredBatches.length > 0 && (
            <span className="badge-muted">
              <ShieldAlert className="w-3 h-3" />
              <span>{expiredBatches.length} Expired</span>
            </span>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-6 space-y-6">
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => setActiveFilter('OUT_OF_STOCK')}
            className={`pe-card p-4 cursor-pointer transition-all border-l-4 border-l-[#F47779] ${
              activeFilter === 'OUT_OF_STOCK' ? 'ring-2 ring-[#F47779] shadow-sm' : 'hover:shadow'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8897A2]">Out of Stock</span>
              <span className="p-2 rounded-lg bg-[#FEE2E2] text-[#991b1b]">
                <AlertCircle className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#30363C]">{outOfStockMedicines.length}</div>
            <p className="text-xs text-[#F47779] mt-1 font-medium">Cannot be dispensed (0 stock)</p>
          </div>

          <div
            onClick={() => setActiveFilter('LOW_STOCK')}
            className={`pe-card p-4 cursor-pointer transition-all border-l-4 border-l-[#FF9341] ${
              activeFilter === 'LOW_STOCK' ? 'ring-2 ring-[#FF9341] shadow-sm' : 'hover:shadow'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8897A2]">Low Stock</span>
              <span className="p-2 rounded-lg bg-[#FEF3C7] text-[#92400e]">
                <Package className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#30363C]">{lowStockMedicines.length}</div>
            <p className="text-xs text-[#8897A2] mt-1">Below minimum threshold</p>
          </div>

          <div
            onClick={() => setActiveFilter('EXPIRING')}
            className={`pe-card p-4 cursor-pointer transition-all border-l-4 border-l-[#FF9341] ${
              activeFilter === 'EXPIRING' ? 'ring-2 ring-[#FF9341] shadow-sm' : 'hover:shadow'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8897A2]">Expiring Soon</span>
              <span className="p-2 rounded-lg bg-[#FEF3C7] text-[#92400e]">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#30363C]">{expiringBatches.length}</div>
            <p className="text-xs text-[#8897A2] mt-1">Within next 90 days</p>
          </div>

          <div
            onClick={() => setActiveFilter('EXPIRED')}
            className={`pe-card p-4 cursor-pointer transition-all border-l-4 border-l-[#8897A2] ${
              activeFilter === 'EXPIRED' ? 'ring-2 ring-[#8897A2] shadow-sm' : 'hover:shadow'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8897A2]">Expired Batches</span>
              <span className="p-2 rounded-lg bg-[#EDF2F9] text-[#4F585E]">
                <ShieldAlert className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-bold text-[#30363C]">{expiredBatches.length}</div>
            <p className="text-xs text-[#8897A2] mt-1">Quarantined from POS</p>
          </div>
        </div>

        {/* Filter Tab Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: 'ALL', label: `All (${totalCritical})` },
            { id: 'OUT_OF_STOCK', label: `Out of Stock (${outOfStockMedicines.length})` },
            { id: 'LOW_STOCK', label: `Low Stock (${lowStockMedicines.length})` },
            { id: 'EXPIRING', label: `Expiring Soon (${expiringBatches.length})` },
            { id: 'EXPIRED', label: `Expired (${expiredBatches.length})` }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeFilter === tab.id
                  ? 'bg-[#10847E] text-white shadow-sm'
                  : 'bg-white text-[#4F585E] border border-[#E6EBF4] hover:bg-[#F5F8FC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Alert List */}
        {filteredAlerts.length === 0 ? (
          <div className="pe-card p-12 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#62BF9F] mx-auto" />
            <h3 className="text-sm font-bold text-[#30363C]">No active alerts in this category</h3>
            <p className="text-xs text-[#8897A2] max-w-sm mx-auto">
              Inventory levels and batch expiration dates are fully compliant with current safety protocols.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAlerts.map(item => (
              <div
                key={item.id}
                className={`pe-card ${item.borderLeftClass} p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:shadow-md`}
              >
                {/* Medicine info */}
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-bold text-[#30363C] text-sm">{item.title}</span>
                    <span className={item.badgeClass}>{item.badgeLabel}</span>
                    {item.batchNumber && (
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#EDF2F9] text-[#4F585E]">
                        Lot: {item.batchNumber}
                      </span>
                    )}
                    {item.locationRack && (
                      <span className="text-xs text-[#8897A2] flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        Rack: {item.locationRack}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#4F585E]">
                    {item.genericName}
                    {item.category && ` • ${item.category}`}
                    {item.price !== undefined && ` • MRP: ${formatCurrency(item.price)}`}
                  </p>
                </div>

                {/* Status counts and Action */}
                <div className="flex items-center gap-6 justify-between md:justify-end shrink-0">
                  <div className="text-left md:text-right">
                    <div className="text-xs font-bold text-[#30363C]">
                      Stock:{' '}
                      <span
                        className={
                          item.type === 'OUT_OF_STOCK'
                            ? 'text-[#F47779]'
                            : item.type === 'LOW_STOCK' || item.type === 'EXPIRING'
                            ? 'text-[#FF9341]'
                            : 'text-[#8897A2]'
                        }
                      >
                        {item.currentStockText}
                      </span>
                    </div>
                    {item.expiryDate && (
                      <div className="text-xs text-[#8897A2] flex items-center md:justify-end gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        <span>
                          {item.type === 'EXPIRED' ? 'Expired' : 'Expires'}: {item.expiryDate}
                        </span>
                      </div>
                    )}
                    {item.reorderLevelText && (
                      <div className="text-[11px] text-[#8897A2] mt-0.5">{item.reorderLevelText}</div>
                    )}
                  </div>

                  <div className="shrink-0">
                    {item.type === 'EXPIRED' ? (
                      <span className="badge-muted">Quarantined</span>
                    ) : isAdmin ? (
                      <button
                        onClick={() => item.medicineId && handleRestockClick(item.medicineId)}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>Restock</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => item.medicineId && handleRestockClick(item.medicineId)}
                        className="text-xs font-semibold text-[#10847E] hover:text-[#0e746e] hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <span>Restock</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
