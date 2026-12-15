export type UserRole = 'ADMIN' | 'CASHIER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  shift?: string;
  password?: string;
}

export interface Batch {
  id: string;
  batchNumber: string;
  medicineId: string;
  quantity: number;
  initialQuantity: number;
  purchaseCost: number; // In INR (₹)
  sellingPrice: number; // In INR (₹)
  mfgDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  supplierId: string;
  supplierName: string;
  receivedDate: string;
  status: 'ACTIVE' | 'EXPIRED' | 'DEPLETED' | 'NEAR_EXPIRY';
}

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  barcode: string;
  category: string; // 'Antibiotics' | 'Analgesics' | 'Cardiology' | 'Antidiabetic' | 'Vitamins' | 'Respiratory' | 'GI & Digestion'
  dosageForm: string; // 'Tablet' | 'Syrup' | 'Capsule' | 'Injection' | 'Inhaler' | 'Ointment'
  strength: string; // e.g. '500mg', '10mg/5ml'
  price: number; // In INR (₹)
  reorderLevel: number; // minimum stock threshold
  totalStock: number; // calculated sum across active batches
  manufacturer: string;
  locationRack: string; // e.g. Rack A-12
  prescriptionRequired: boolean;
  description?: string;
  batches?: Batch[];
}

export interface CartItem {
  medicine: Medicine;
  selectedBatch: Batch;
  quantity: number;
  unitPrice: number; // In INR (₹)
  discountPercent: number;
  totalPrice: number; // In INR (₹)
  prescribedName?: string;
}

export interface SaleTransaction {
  id: string;
  invoiceNumber: string;
  timestamp: string;
  cashierId: string;
  cashierName: string;
  cashierRole: UserRole;
  items: {
    medicineId: string;
    medicineName: string;
    batchNumber: string;
    quantity: number;
    unitPrice: number; // In INR (₹)
    subtotal: number;
    purchaseCost: number;
  }[];
  subtotal: number;
  taxAmount: number; // 5% GST (2.5% CGST + 2.5% SGST)
  discountAmount: number;
  totalAmount: number;
  totalProfit: number;
  paymentMethod: 'CASH' | 'CARD' | 'UPI' | 'INSURANCE';
  customerName?: string;
  customerPhone?: string;
  doctorName?: string;
  prescriptionNumber?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  gstin: string; // Indian GSTIN format
  paymentTerms: string;
  rating: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  status: 'RECEIVED' | 'PENDING' | 'CANCELLED';
  items: {
    medicineId: string;
    medicineName: string;
    batchNumber: string;
    mfgDate: string;
    expiryDate: string;
    quantity: number;
    purchaseCost: number;
    sellingPrice: number;
  }[];
  totalAmount: number;
  receivedAt?: string;
  receivedBy?: string;
}

export interface ScannedMedicineMatch {
  extractedText: string;
  detectedName: string;
  dosage: string;
  frequency: string;
  duration: string;
  matchedMedicine?: Medicine;
  matchConfidence: number; // 0 to 100
  isAvailable: boolean;
  availableStock: number;
  suggestedAlternatives?: Medicine[];
  selectedForCart: boolean;
}

export interface PrescriptionScanResult {
  patientName?: string;
  patientAge?: string;
  doctorName?: string;
  clinicName?: string;
  prescriptionDate?: string;
  rawText?: string;
  extractedMedicines: ScannedMedicineMatch[];
  reviewStatus: 'PENDING_REVIEW' | 'REVIEWED' | 'DISPENSED';
}
