import React, { useState } from "react";
import { usePharmacy } from "../context/PharmacyContext";
import { Medicine } from "../types";
import {
  Search, Barcode, ShoppingCart, Plus, Minus,
  CreditCard, Banknote, Smartphone, ShieldCheck,
  CheckCircle, AlertCircle, FileText, User, Phone,
  Stethoscope, X
} from "lucide-react";

export const POSBilling: React.FC = () => {
  const { medicines, batches, cart, addToCart, removeFromCart, updateCartQuantity, clearCart, completeSale, formatCurrency, showToast } = usePharmacy();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [barcodeInput, setBarcodeInput] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [prescriptionNumber, setPrescriptionNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [discountPercent, setDiscountPercent] = useState(0);
  const categories = ["All", "Antibiotics", "Analgesics", "Cardiology", "Antidiabetic", "Respiratory", "GI & Digestion"];
  const filteredMedicines = medicines.filter(med => {
    const matchesCategory = selectedCategory === "All" || med.category === selectedCategory;
    const matchesSearch = med.name.toLowerCase().includes(searchQuery.toLowerCase()) || med.genericName.toLowerCase().includes(searchQuery.toLowerCase()) || med.barcode.includes(searchQuery);
    return matchesCategory && matchesSearch;
  });
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;
    const matched = medicines.find(m => m.barcode.trim() === barcodeInput.trim() || m.name.toLowerCase().includes(barcodeInput.toLowerCase()));
    if (matched) {
      if (matched.totalStock <= 0) { showToast(`Out of Stock: "${matched.name}" has 0 units!`, "error"); }
      else { const res = addToCart(matched, 1); if (!res.success) showToast(res.message, "warning"); }
      setBarcodeInput("");
    } else { showToast(`No formulation found matching "${barcodeInput}".`, "warning"); }
  };
  const handleQuickScan = (med: Medicine) => {
    if (med.totalStock <= 0) { showToast(`Cannot dispense: "${med.name}" is out of stock!`, "error"); return; }
    addToCart(med, 1);
  };
  const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const discountAmount = subtotal * (discountPercent / 100);
  const taxableSubtotal = subtotal - discountAmount;
  const taxAmount = taxableSubtotal * 0.05;
  const totalAmount = taxableSubtotal + taxAmount;
  const cartItemCount = cart.reduce((s, i) => s + i.quantity, 0);
  const handleCheckout = () => {
    if (cart.length === 0) { showToast("Cart is empty. Add available medicines first.", "warning"); return; }
    const sale = completeSale({ customerName: customerName.trim() || undefined, customerPhone: customerPhone.trim() || undefined, doctorName: doctorName.trim() || undefined, prescriptionNumber: prescriptionNumber.trim() || undefined, paymentMethod: paymentMethod as any, discountPercent });
    if (sale) { setCustomerName(""); setCustomerPhone(""); setDoctorName(""); setPrescriptionNumber(""); setDiscountPercent(0); }
  };
  return (
    <div className="flex h-screen overflow-hidden page-enter">
      <div className="flex-[3] flex flex-col overflow-hidden border-r border-[#E6EBF4]">
        <div className="bg-white border-b border-[#E6EBF4] px-5 py-3 space-y-3 flex-shrink-0">
          <div className="flex items-center gap-2"><h1 className="text-base font-bold text-[#30363C]">POS Billing</h1><span className="badge-teal">Counter</span></div>
          <div className="flex items-center gap-2">
            <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-2 flex-1">
              <div className="relative flex-1"><Barcode size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8897A2]" /><input type="text" placeholder="Scan barcode or type barcode no. → Enter" value={barcodeInput} onChange={e => setBarcodeInput(e.target.value)} className="pe-input pl-9 font-mono" /></div>
              <button type="submit" className="btn-secondary text-xs py-2 flex-shrink-0">Scan</button>
            </form>
            <div className="relative flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8897A2]" /><input type="text" placeholder="Search brand, salt, formulation..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pe-input pl-9" /></div>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <span className="text-[10px] font-bold text-[#8897A2] uppercase tracking-wider flex-shrink-0">Filter:</span>
            {categories.map(cat => (<button key={cat} onClick={() => setSelectedCategory(cat)} className={`px-3 py-1 rounded text-xs font-semibold whitespace-nowrap transition flex-shrink-0 border ${selectedCategory === cat ? "bg-[#10847E] text-white border-[#10847E]" : "bg-[#F5F8FC] text-[#4F585E] hover:bg-[#E8F7F3] hover:text-[#10847E] border-[#E6EBF4]"}`}>{cat}</button>))}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] text-[#8897A2] font-semibold">Quick Add:</span>
            {medicines.slice(0, 5).map(m => (<button key={m.id} onClick={() => handleQuickScan(m)} className={`px-2 py-0.5 rounded text-[10px] font-medium transition border ${m.totalStock <= 0 ? "bg-red-50 text-red-500 border-red-200 line-through" : "bg-[#F5F8FC] text-[#4F585E] border-[#E6EBF4] hover:bg-[#E8F7F3] hover:text-[#10847E]"}`}>+ {m.name.split(" ")[0]} {m.totalStock <= 0 ? "(OOS)" : `(${formatCurrency(m.price)})`}</button>))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 bg-[#F5F8FC]">
          {filteredMedicines.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-[#8897A2]"><Search size={36} className="mb-3 text-[#E6EBF4]" /><p className="text-sm font-medium">No medicines match your search.</p></div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredMedicines.map(med => {
                const isOOS = med.totalStock <= 0;
                const isLow = !isOOS && med.totalStock <= med.reorderLevel;
                const nextBatch = batches.filter(b => b.medicineId === med.id && b.quantity > 0).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];
                return (
                  <div key={med.id} className={`pe-card flex flex-col p-3.5 transition ${isOOS ? "opacity-60" : "hover:border-[#10847E] hover:shadow-md"}`}>
                    <div className="mb-2">
                      <div className="flex items-start justify-between gap-1 mb-1">
                        <div className="flex items-center gap-1 flex-wrap"><span className="badge-muted text-[10px]">{med.category}</span>{med.prescriptionRequired && <span className="badge-error text-[10px]">Rx</span>}</div>
                        {isOOS && <span className="badge-error text-[10px]">OOS</span>}{isLow && !isOOS && <span className="badge-warning text-[10px]">Low</span>}
                      </div>
                      <h4 className="text-sm font-bold text-[#30363C] leading-snug">{med.name}</h4>
                      <p className="text-[11px] text-[#8897A2] italic">{med.genericName}</p>
                      <p className="text-[10px] text-[#8897A2]">{med.dosageForm} · {med.strength}</p>
                    </div>
                    <div className="flex items-end justify-between mt-auto mb-2.5">
                      <div>
                        <div className="text-base font-black text-[#10847E]">{formatCurrency(med.price)}</div>
                        <div className={`text-[10px] font-semibold ${isOOS ? "text-red-500" : isLow ? "text-amber-600" : "text-[#62BF9F]"}`}>{isOOS ? "0 — out of stock" : `${med.totalStock} units`}</div>
                      </div>
                      {nextBatch && !isOOS && (<div className="text-right"><div className="text-[9px] text-[#8897A2]">FIFO</div><div className="text-[10px] font-mono text-[#4F585E]">{nextBatch.batchNumber}</div><div className="text-[9px] text-[#8897A2]">{nextBatch.expiryDate}</div></div>)}
                    </div>
                    <button onClick={() => { if (isOOS) { showToast(`Cannot dispense: "${med.name}" is out of stock!`, "error"); } else { addToCart(med, 1); } }} className={`w-full py-2 rounded text-xs font-bold transition flex items-center justify-center gap-1.5 ${isOOS ? "bg-red-50 text-red-600 border border-red-200 cursor-not-allowed" : "btn-primary"}`}>
                      {isOOS ? (<><AlertCircle size={12} /> Out of Stock</>) : (<><Plus size={12} /> Add to Cart</>)}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <div className="w-96 flex-shrink-0 flex flex-col bg-white overflow-y-auto">
        <div className="px-5 py-4 border-b border-[#E6EBF4] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2"><ShoppingCart size={18} className="text-[#10847E]" /><div><h3 className="text-sm font-bold text-[#30363C]">POS Cart</h3><p className="text-[10px] text-[#8897A2]">{cartItemCount} unit(s) · {cart.length} line(s)</p></div></div>
          {cart.length > 0 && (<button onClick={clearCart} className="text-[11px] text-red-400 hover:text-red-600 font-semibold flex items-center gap-1 transition"><X size={12} /> Clear</button>)}
        </div>
        <div className="flex-1 min-h-[140px] overflow-y-auto p-3 space-y-2 bg-[#F5F8FC]">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-[#8897A2]"><ShoppingCart size={32} className="mb-2 text-[#E6EBF4]" /><p className="text-xs font-medium">Cart is empty.</p><p className="text-[11px] text-[#B4C0D3] text-center mt-1">Select medicines from the left panel.</p></div>
          ) : (
            cart.map(item => (
              <div key={`${item.medicine.id}_${item.selectedBatch.id}`} className="p-3 rounded-lg border border-[#E6EBF4] bg-white">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#30363C] truncate">{item.medicine.name}</p>
                    {item.prescribedName && (
                      <p className="text-[10px] text-[#10847E] font-medium truncate">Rx: {item.prescribedName}</p>
                    )}
                    <p className="text-[10px] text-[#8897A2]">Lot: <span className="font-mono">{item.selectedBatch.batchNumber}</span> · {formatCurrency(item.unitPrice)}/unit</p>
                  </div>
                  <div className="text-right flex-shrink-0"><div className="text-xs font-bold text-[#30363C]">{formatCurrency(item.totalPrice)}</div><button onClick={() => removeFromCart(item.medicine.id, item.selectedBatch.id)} className="text-[10px] text-red-400 hover:text-red-600 font-semibold mt-0.5 transition">Remove</button></div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => updateCartQuantity(item.medicine.id, item.selectedBatch.id, item.quantity - 1)} className="w-6 h-6 rounded border border-[#E6EBF4] bg-[#F5F8FC] flex items-center justify-center text-[#4F585E] hover:bg-white transition"><Minus size={11} /></button>
                  <span className="text-xs font-bold text-[#30363C] w-8 text-center">{item.quantity}</span>
                  <button onClick={() => updateCartQuantity(item.medicine.id, item.selectedBatch.id, item.quantity + 1)} className="w-6 h-6 rounded border border-[#E6EBF4] bg-[#F5F8FC] flex items-center justify-center text-[#4F585E] hover:bg-white transition"><Plus size={11} /></button>
                </div>
              </div>
            ))
          )}
        </div>
        <div className="border-t border-[#E6EBF4] flex-shrink-0 p-4 space-y-3 bg-white">
          <div className="grid grid-cols-2 gap-2">
            <div><label className="pe-label">Patient / Customer</label><div className="relative"><User size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#B4C0D3]" /><input type="text" placeholder="Walk-in" value={customerName} onChange={e => setCustomerName(e.target.value)} className="pe-input pl-8 py-1.5 text-xs" /></div></div>
            <div><label className="pe-label">Mobile No.</label><div className="relative"><Phone size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#B4C0D3]" /><input type="text" placeholder="+91 98765..." value={customerPhone} onChange={e => setCustomerPhone(e.target.value)} className="pe-input pl-8 py-1.5 text-xs" /></div></div>
            <div><label className="pe-label">Doctor Name (Rx)</label><div className="relative"><Stethoscope size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#B4C0D3]" /><input type="text" placeholder="Dr. Name" value={doctorName} onChange={e => setDoctorName(e.target.value)} className="pe-input pl-8 py-1.5 text-xs" /></div></div>
            <div><label className="pe-label">Rx / Token No.</label><div className="relative"><FileText size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#B4C0D3]" /><input type="text" placeholder="e.g. RX-9921" value={prescriptionNumber} onChange={e => setPrescriptionNumber(e.target.value)} className="pe-input pl-8 py-1.5 text-xs" /></div></div>
          </div>
          <div>
            <label className="pe-label">Payment Mode</label>
            <div className="grid grid-cols-4 gap-1.5">
              {[{ id: "UPI", label: "UPI", icon: Smartphone }, { id: "CASH", label: "Cash ₹", icon: Banknote }, { id: "CARD", label: "Card", icon: CreditCard }, { id: "INSURANCE", label: "Insur.", icon: ShieldCheck }].map(pm => {
                const Icon = pm.icon;
                const sel = paymentMethod === pm.id;
                return (<button key={pm.id} type="button" onClick={() => setPaymentMethod(pm.id)} className={`py-2 px-1 rounded border text-[10px] font-semibold flex flex-col items-center gap-0.5 transition ${sel ? "bg-[#10847E] text-white border-[#10847E]" : "bg-white text-[#4F585E] border-[#E6EBF4] hover:border-[#10847E] hover:bg-[#E8F7F3]"}`}><Icon size={14} />{pm.label}</button>);
              })}
            </div>
          </div>
          <div className="bg-[#F5F8FC] rounded-lg border border-[#E6EBF4] p-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#4F585E]"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            <div className="flex items-center justify-between text-[#4F585E]">
              <span className="flex items-center gap-1.5">Discount<select value={discountPercent} onChange={e => setDiscountPercent(Number(e.target.value))} className="border border-[#E6EBF4] rounded px-1.5 py-0.5 text-[10px] bg-white text-[#30363C]"><option value={0}>0%</option><option value={5}>5% Senior</option><option value={10}>10% Regular</option><option value={15}>15% Special</option></select></span>
              <span className="text-[#10847E] font-semibold">-{formatCurrency(discountAmount)}</span>
            </div>
            <div className="flex justify-between text-[#4F585E]"><span>GST 5% (CGST 2.5% + SGST 2.5%)</span><span>{formatCurrency(taxAmount)}</span></div>
            <div className="flex justify-between font-black text-[#30363C] text-sm border-t border-[#E6EBF4] pt-1.5 mt-1"><span>Net Payable</span><span className="text-[#10847E]">{formatCurrency(totalAmount)}</span></div>
          </div>
          <button onClick={handleCheckout} disabled={cart.length === 0} className={`btn-primary w-full justify-center py-3 text-sm font-bold ${cart.length === 0 ? "opacity-40 cursor-not-allowed" : ""}`}>
            <CheckCircle size={16} /> Confirm Sale &amp; Print Tax Invoice
          </button>
          <p className="text-[10px] text-center text-[#B4C0D3]">FIFO stock deducted automatically from batch lots on checkout.</p>
        </div>
      </div>
    </div>
  );
};
