import React, { useState, useEffect } from 'react';
import { PharmacyProvider, usePharmacy } from './context/PharmacyContext';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { DashboardOverview } from './components/DashboardOverview';
import { POSBilling } from './components/POSBilling';
import { PrescriptionScanner } from './components/PrescriptionScanner';
import { MedicineInventory } from './components/MedicineInventory';
import { BatchTracking } from './components/BatchTracking';
import { StockAlerts } from './components/StockAlerts';
import { SuppliersPurchases } from './components/SuppliersPurchases';
import { ReportsActivity } from './components/ReportsActivity';
import { ReceiptModal } from './components/ReceiptModal';
import { ManageCashiers } from './components/ManageCashiers';
import { SaleTransaction } from './types';
import { AlertTriangle, CheckCircle2, AlertCircle, Info } from 'lucide-react';

const PharmacyDashboardContent: React.FC = () => {
  const {
    isAuthenticated,
    currentUser,
    isAdmin,
    lastSale,
    setLastSale,
    toastMessage,
    toastType
  } = usePharmacy();

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedMedForBatches, setSelectedMedForBatches] = useState<string | undefined>(undefined);
  const [preselectedMedForRestock, setPreselectedMedForRestock] = useState<string | undefined>(undefined);
  const [activeReceiptSale, setActiveReceiptSale] = useState<SaleTransaction | null>(null);

  // Guard: cashier cannot access admin-only tabs
  useEffect(() => {
    if (!isAdmin && (activeTab === 'purchases' || activeTab === 'reports' || activeTab === 'cashiers')) {
      setActiveTab('dashboard');
    }
  }, [isAdmin, activeTab]);

  if (!isAuthenticated || !currentUser) {
    return <LoginPage />;
  }

  const receiptToShow = activeReceiptSale || lastSale;

  const handleCloseReceipt = () => {
    setActiveReceiptSale(null);
    setLastSale(null);
  };

  const toastStyles: Record<string, string> = {
    error:   'bg-red-50 text-red-800 border-red-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    success: 'bg-[#E8F7F3] text-[#10847E] border-[#62BF9F]',
    info:    'bg-blue-50 text-blue-800 border-blue-200',
  };

  const ToastIcon: React.FC = () => {
    if (toastType === 'error')   return <AlertCircle size={16} className="text-red-500 flex-shrink-0" />;
    if (toastType === 'warning') return <AlertTriangle size={16} className="text-amber-500 flex-shrink-0" />;
    if (toastType === 'success') return <CheckCircle2 size={16} className="text-[#10847E] flex-shrink-0" />;
    return <Info size={16} className="text-blue-500 flex-shrink-0" />;
  };

  return (
    <div className="flex h-screen bg-[#F5F8FC]" style={{ fontFamily: "'Inter', sans-serif" }}>

      {/* ── Global Toast ───────────────────────────────────── */}
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg text-sm font-medium border max-w-sm animate-in fade-in slide-in-from-top-2 duration-200 print:hidden ${
          toastStyles[toastType || 'info'] || toastStyles.info
        }`}>
          <ToastIcon />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── Left Sidebar Navigation ───────────────────────── */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* ── Main Content Area ─────────────────────────────── */}
      <div className="flex-1 ml-60 h-screen overflow-y-auto">
        <div className="page-enter min-h-full">

          {activeTab === 'dashboard' && (
            <DashboardOverview setActiveTab={setActiveTab} />
          )}

          {activeTab === 'pos' && (
            <POSBilling />
          )}

          {activeTab === 'prescription' && (
            <PrescriptionScanner setActiveTab={setActiveTab} />
          )}

          {activeTab === 'inventory' && (
            <MedicineInventory
              setActiveTab={setActiveTab}
              onSelectMedicineForBatches={medId => {
                setSelectedMedForBatches(medId);
                setActiveTab('batches');
              }}
            />
          )}

          {activeTab === 'batches' && (
            <BatchTracking initialMedicineFilter={selectedMedForBatches} />
          )}

          {activeTab === 'alerts' && (
            <StockAlerts
              setActiveTab={setActiveTab}
              onInitiateRestock={medId => {
                setPreselectedMedForRestock(medId);
              }}
            />
          )}

          {/* Admin-only routes */}
          {activeTab === 'purchases' && isAdmin && (
            <SuppliersPurchases preselectedMedicineId={preselectedMedForRestock} />
          )}

          {activeTab === 'reports' && isAdmin && (
            <ReportsActivity onViewReceipt={sale => setActiveReceiptSale(sale)} />
          )}

          {activeTab === 'cashiers' && isAdmin && (
            <ManageCashiers />
          )}

        </div>
      </div>

      {/* ── Printable Receipt Modal ───────────────────────── */}
      {receiptToShow && (
        <ReceiptModal sale={receiptToShow} onClose={handleCloseReceipt} />
      )}

    </div>
  );
};

export function App() {
  return (
    <PharmacyProvider>
      <PharmacyDashboardContent />
    </PharmacyProvider>
  );
}

export default App;
