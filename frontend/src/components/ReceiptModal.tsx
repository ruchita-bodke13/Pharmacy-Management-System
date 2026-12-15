import React from 'react';
import { SaleTransaction } from '../types';
import { usePharmacy } from '../context/PharmacyContext';
import { Printer, X, CheckCircle, ShieldCheck, HeartPulse, IndianRupee } from 'lucide-react';

interface ReceiptModalProps {
  sale: SaleTransaction | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, onClose }) => {
  const { formatCurrency } = usePharmacy();
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const cgst = sale.taxAmount / 2;
  const sgst = sale.taxAmount / 2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        
        {/* Modal Top Actions (Hidden in print) */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
            <span className="font-semibold text-sm">Tax Invoice Generated</span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print Tax Receipt</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Thermal Style Receipt in INR (₹) */}
        <div id="printable-receipt" className="p-6 text-slate-800 bg-white font-mono text-xs">
          <div className="text-center border-b border-dashed border-slate-300 pb-4 mb-4">
            <div className="flex items-center justify-center space-x-1 text-slate-900 font-bold text-base mb-1">
              <HeartPulse className="w-5 h-5 text-emerald-600 inline" />
              <span>PHARMAPULSE CHEMIST</span>
            </div>
            <p className="text-[11px] text-slate-600 font-bold">Licensed Retail Chemist & Druggist</p>
            <p className="text-[10px] text-slate-500">Shop No. 4, Healthcare Complex, Linking Rd, Mumbai - 400050</p>
            <p className="text-[10px] text-slate-500">Ph: +91 98200 12345 | DL No: 20B/21B-MH-44219</p>
            <p className="text-[10px] text-slate-600 font-semibold">GSTIN: 27AABCP9941M1Z3 (Maharashtra)</p>
          </div>

          {/* Invoice Meta */}
          <div className="space-y-1 pb-3 mb-3 border-b border-dashed border-slate-200 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">Tax Invoice No:</span>
              <span className="font-bold">{sale.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date & Time:</span>
              <span>{sale.timestamp}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Cashier:</span>
              <span>{sale.cashierName} ({sale.cashierRole})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Patient / Customer:</span>
              <span className="font-semibold">{sale.customerName}</span>
            </div>
            {sale.customerPhone && (
              <div className="flex justify-between">
                <span className="text-slate-500">Mobile:</span>
                <span>{sale.customerPhone}</span>
              </div>
            )}
            {sale.doctorName && (
              <div className="flex justify-between">
                <span className="text-slate-500">Prescribing Dr:</span>
                <span>{sale.doctorName} {sale.prescriptionNumber ? `(#${sale.prescriptionNumber})` : ''}</span>
              </div>
            )}
          </div>

          {/* Items Table */}
          <div className="mb-4">
            <div className="grid grid-cols-12 font-bold border-b border-slate-300 pb-1 mb-2 text-[10px] text-slate-600 uppercase">
              <span className="col-span-6">Medicine (Lot)</span>
              <span className="col-span-2 text-center">Qty</span>
              <span className="col-span-2 text-right">Rate</span>
              <span className="col-span-2 text-right">Amount</span>
            </div>

            <div className="space-y-2">
              {sale.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 text-[11px]">
                  <div className="col-span-6 leading-tight">
                    <span className="font-semibold block truncate">{item.medicineName}</span>
                    <span className="text-[9px] text-slate-400">Lot: {item.batchNumber}</span>
                  </div>
                  <div className="col-span-2 text-center font-medium">{item.quantity}</div>
                  <div className="col-span-2 text-right text-slate-600">{formatCurrency(item.unitPrice)}</div>
                  <div className="col-span-2 text-right font-semibold">{formatCurrency(item.subtotal)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals Calculation in INR (₹) */}
          <div className="border-t border-dashed border-slate-300 pt-3 space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal:</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            {sale.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount Applied:</span>
                <span>-{formatCurrency(sale.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-500 text-[10px]">
              <span>CGST (2.5%):</span>
              <span>{formatCurrency(cgst)}</span>
            </div>
            <div className="flex justify-between text-slate-500 text-[10px]">
              <span>SGST (2.5%):</span>
              <span>{formatCurrency(sgst)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold border-t border-slate-800 pt-1.5 mt-1">
              <span>NET PAYABLE (INR):</span>
              <span className="text-emerald-700">{formatCurrency(sale.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 pt-1">
              <span>Payment Mode:</span>
              <span className="font-bold uppercase tracking-wider">{sale.paymentMethod}</span>
            </div>
          </div>

          {/* Barcode / Footer */}
          <div className="text-center pt-5 mt-4 border-t border-dashed border-slate-300">
            <div className="inline-block bg-slate-900 text-white font-mono tracking-widest text-[9px] px-3 py-1 rounded mb-2">
              *{sale.invoiceNumber}*
            </div>
            <p className="text-[9px] text-slate-400">
              Prescription medicines once sold cannot be returned without intact seal. Keep away from direct sunlight.
            </p>
            <div className="flex items-center justify-center space-x-1 mt-2 text-[10px] text-emerald-600 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verified Genuine Pharmaceutical Stock</span>
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer (Hidden in print) */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between print:hidden">
          <span className="text-xs text-slate-500">FIFO Batch Stock Auto-Deducted</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition"
          >
            Done / Next Patient
          </button>
        </div>

      </div>
    </div>
  );
};
