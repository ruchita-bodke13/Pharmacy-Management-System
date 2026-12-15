import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  User,
  UserRole,
  Medicine,
  Batch,
  Supplier,
  SaleTransaction,
  PurchaseOrder,
  CartItem
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_SUPPLIERS,
  INITIAL_BATCHES,
  INITIAL_MEDICINES,
  INITIAL_SALES
} from '../mockData';
import { api } from '../services/api';

interface PharmacyContextType {
  // Authentication & Session
  currentUser: User | null;
  isAuthenticated: boolean;
  users: User[];
  login: (email: string, pass?: string) => { success: boolean; message: string };
  logout: () => void;
  isAdmin: boolean;
  isCashier: boolean;
  addCashier: (cashier: User) => void;
  removeCashier: (id: string) => void;

  // Inventory & Batches
  medicines: Medicine[];
  batches: Batch[];
  suppliers: Supplier[]; // Only visible to Admin!
  sales: SaleTransaction[];
  purchaseOrders: PurchaseOrder[];

  // POS & Cart
  cart: CartItem[];
  addToCart: (medicine: Medicine, quantity?: number, specificBatchId?: string) => { success: boolean; message: string };
  addMultipleToCart: (
    itemsToAdd: Array<{ medicine: Medicine; prescribedName?: string }>,
    replaceCart?: boolean
  ) => Promise<{ added: number; failed: string[] }>;
  removeFromCart: (medicineId: string, batchId: string) => void;
  updateCartQuantity: (medicineId: string, batchId: string, quantity: number) => void;
  clearCart: () => void;
  completeSale: (details: {
    customerName?: string;
    customerPhone?: string;
    doctorName?: string;
    prescriptionNumber?: string;
    paymentMethod: 'CASH' | 'CARD' | 'UPI' | 'INSURANCE';
    discountPercent?: number;
  }) => SaleTransaction | null;
  lastSale: SaleTransaction | null;
  setLastSale: (sale: SaleTransaction | null) => void;

  // Medicine & Batch CRUD
  addMedicine: (medicine: Omit<Medicine, 'id' | 'totalStock'>) => Medicine;
  updateMedicine: (id: string, updates: Partial<Medicine>) => void;
  deleteMedicine: (id: string) => void;
  addBatch: (batch: Omit<Batch, 'id' | 'status'>) => Batch;
  updateBatch: (id: string, updates: Partial<Batch>) => void;

  // Suppliers & Purchasing (Admin Only)
  addSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  updateSupplier: (id: string, updates: Partial<Supplier>) => void;
  receivePurchaseOrder: (po: {
    supplierId: string;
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
  }) => PurchaseOrder;

  // Alerts
  lowStockMedicines: Medicine[];
  outOfStockMedicines: Medicine[];
  expiringBatches: Batch[];
  expiredBatches: Batch[];

  // Currency helper
  formatCurrency: (amount: number) => string;

  // Toast Alerts
  toastMessage: string | null;
  toastType: 'info' | 'warning' | 'error' | 'success';
  showToast: (msg: string, type?: 'info' | 'warning' | 'error' | 'success') => void;
}

const PharmacyContext = createContext<PharmacyContextType | undefined>(undefined);

export const PharmacyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('pharmapulse_users_inr');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  useEffect(() => {
    localStorage.setItem('pharmapulse_users_inr', JSON.stringify(users));
  }, [users]);

  // Sync users with backend if available
  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/users`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setUsers(prev => {
            const merged = [...prev];
            for (const u of data) {
              const idx = merged.findIndex(m => m.id === u.id || m.email.toLowerCase() === u.email.toLowerCase());
              if (idx >= 0) {
                merged[idx] = { ...merged[idx], ...u };
              } else {
                merged.push({ ...u, password: u.password || 'cashier' });
              }
            }
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  const addCashier = (newUser: User) => {
    setUsers(prev => {
      const exists = prev.some(u => u.id === newUser.id || u.email.toLowerCase() === newUser.email.toLowerCase());
      if (exists) return prev;
      return [...prev, newUser];
    });
  };

  const removeCashier = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
  };
  
  // Authentication State (initial null or restored from localStorage)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('pharmapulse_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    const saved = localStorage.getItem('pharmapulse_suppliers_inr');
    return saved ? JSON.parse(saved) : INITIAL_SUPPLIERS;
  });

  const [batches, setBatches] = useState<Batch[]>(() => {
    const saved = localStorage.getItem('pharmapulse_batches_inr');
    return saved ? JSON.parse(saved) : INITIAL_BATCHES;
  });

  const [medicines, setMedicines] = useState<Medicine[]>(() => {
    const saved = localStorage.getItem('pharmapulse_medicines_inr');
    return saved ? JSON.parse(saved) : INITIAL_MEDICINES;
  });

  const [sales, setSales] = useState<SaleTransaction[]>(() => {
    const saved = localStorage.getItem('pharmapulse_sales_inr');
    return saved ? JSON.parse(saved) : INITIAL_SALES;
  });

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => {
    const saved = localStorage.getItem('pharmapulse_po_inr');
    return saved ? JSON.parse(saved) : [];
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [lastSale, setLastSale] = useState<SaleTransaction | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'info' | 'warning' | 'error' | 'success'>('info');

  const showToast = (msg: string, type: 'info' | 'warning' | 'error' | 'success' = 'info') => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // Helper for Indian Rupee currency format (e.g. ₹1,250.00)
  const formatCurrency = (amount: number): string => {
    return `₹${amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  // Sync to localStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('pharmapulse_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('pharmapulse_current_user');
    }
  }, [currentUser]);

  // Background sync with Python Backend API if running
  useEffect(() => {
    async function syncWithBackend() {
      try {
        const [remoteMeds, remoteBatches] = await Promise.all([
          api.fetchMedicines(),
          api.fetchBatches()
        ]);
        if (remoteMeds && remoteMeds.length > 0) {
          setMedicines(remoteMeds);
        }
        if (remoteBatches && remoteBatches.length > 0) {
          setBatches(remoteBatches);
        }
      } catch {
        // Python backend offline or loading; local data remains active
      }
    }
    syncWithBackend();
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('pharmapulse_suppliers_inr', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('pharmapulse_batches_inr', JSON.stringify(batches));
  }, [batches]);

  useEffect(() => {
    localStorage.setItem('pharmapulse_medicines_inr', JSON.stringify(medicines));
  }, [medicines]);

  useEffect(() => {
    localStorage.setItem('pharmapulse_sales_inr', JSON.stringify(sales));
  }, [sales]);

  useEffect(() => {
    localStorage.setItem('pharmapulse_po_inr', JSON.stringify(purchaseOrders));
  }, [purchaseOrders]);

  // Recalculate medicine total stock whenever batches change
  const populatedMedicines = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];

    return medicines.map(med => {
      const medBatches = batches.filter(b => b.medicineId === med.id);
      
      // Calculate available non-expired stock
      const availableStock = medBatches
        .filter(b => b.quantity > 0 && b.expiryDate >= today)
        .reduce((sum, b) => sum + b.quantity, 0);

      return {
        ...med,
        totalStock: availableStock,
        batches: medBatches
      };
    });
  }, [medicines, batches]);

  // Alert calculations
  const outOfStockMedicines = useMemo(() => {
    return populatedMedicines.filter(m => m.totalStock === 0);
  }, [populatedMedicines]);

  const lowStockMedicines = useMemo(() => {
    return populatedMedicines.filter(m => m.totalStock > 0 && m.totalStock <= m.reorderLevel);
  }, [populatedMedicines]);

  const { expiringBatches, expiredBatches } = useMemo(() => {
    const today = new Date();
    const ninetyDaysAhead = new Date();
    ninetyDaysAhead.setDate(today.getDate() + 90);
    const todayStr = today.toISOString().split('T')[0];
    const thresholdStr = ninetyDaysAhead.toISOString().split('T')[0];

    const expired: Batch[] = [];
    const expiring: Batch[] = [];

    batches.forEach(b => {
      if (b.quantity <= 0) return;
      if (b.expiryDate < todayStr) {
        expired.push(b);
      } else if (b.expiryDate <= thresholdStr) {
        expiring.push(b);
      }
    });

    return { expiringBatches: expiring, expiredBatches: expired };
  }, [batches]);

  // Authentication functions
  const login = (email: string, pass?: string) => {
    const found = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      return { success: false, message: 'Invalid credentials. User account not found.' };
    }

    if (pass && found.password && found.password !== pass.trim()) {
      return { success: false, message: 'Incorrect password entered.' };
    }

    setCurrentUser(found);
    showToast(`Welcome back, ${found.name}! Signed in as ${found.role === 'ADMIN' ? 'Owner / Admin' : 'Cashier'}.`, 'success');
    return { success: true, message: 'Login successful' };
  };

  const logout = () => {
    setCurrentUser(null);
    setCart([]);
    showToast('You have been logged out safely.', 'info');
  };

  const isAdmin = currentUser?.role === 'ADMIN';
  const isCashier = currentUser?.role === 'CASHIER';

  // Resolve medicine against live populatedMedicines (handles ID or name matches across backend/local)
  const resolveLiveMedicine = (medicine: Medicine): Medicine => {
    const byId = populatedMedicines.find(m => m.id === medicine.id);
    if (byId) return byId;
    const targetName = (medicine.name || '').trim().toLowerCase();
    const byName = populatedMedicines.find(m => m.name.trim().toLowerCase() === targetName);
    if (byName) return byName;
    return medicine;
  };

  // Add item to POS Cart with FIFO batch selection
  const addToCart = (medicineInput: Medicine, quantity: number = 1, specificBatchId?: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const medicine = resolveLiveMedicine(medicineInput);

    if (medicine.totalStock <= 0) {
      showToast(`⚠️ OUT OF STOCK: "${medicine.name}" has 0 available units in inventory!`, 'error');
      return {
        success: false,
        message: `OUT OF STOCK: "${medicine.name}" is currently unavailable.`
      };
    }

    const validBatches = batches
      .filter(b => b.medicineId === medicine.id && b.quantity > 0 && b.expiryDate >= todayStr)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)); // FIFO earliest expiry first

    if (validBatches.length === 0) {
      showToast(`⚠️ Stock Warning: All batches for "${medicine.name}" are expired or depleted!`, 'error');
      return { success: false, message: `No active non-expired stock for ${medicine.name}.` };
    }

    const targetBatch = specificBatchId
      ? validBatches.find(b => b.id === specificBatchId) || validBatches[0]
      : validBatches[0];

    const existingIndex = cart.findIndex(
      item => item.medicine.id === medicine.id && item.selectedBatch.id === targetBatch.id
    );

    const currentInCart = existingIndex >= 0 ? cart[existingIndex].quantity : 0;
    const newQuantity = currentInCart + quantity;

    if (newQuantity > targetBatch.quantity) {
      showToast(`Stock limit: Only ${targetBatch.quantity} units available in Batch ${targetBatch.batchNumber}!`, 'warning');
      return {
        success: false,
        message: `Only ${targetBatch.quantity} units available in Batch ${targetBatch.batchNumber}. (${currentInCart} already in cart)`
      };
    }

    setCart(prev => {
      const idx = prev.findIndex(
        item => item.medicine.id === medicine.id && item.selectedBatch.id === targetBatch.id
      );
      if (idx >= 0) {
        return prev.map((item, i) => {
          if (i !== idx) return item;
          const q = item.quantity + quantity;
          return {
            ...item,
            quantity: q,
            totalPrice: q * item.unitPrice * (1 - item.discountPercent / 100)
          };
        });
      }
      const unitPrice = targetBatch.sellingPrice || medicine.price;
      return [
        ...prev,
        {
          medicine,
          selectedBatch: targetBatch,
          quantity,
          unitPrice,
          discountPercent: 0,
          totalPrice: quantity * unitPrice
        }
      ];
    });

    showToast(`Added ${medicine.name} to cart (₹${(targetBatch.sellingPrice || medicine.price).toFixed(2)})`, 'success');
    return { success: true, message: 'Item added to cart.' };
  };

  // Atomically add multiple scanned medicines to POS Cart in one state update
  const addMultipleToCart = async (
    itemsToAdd: Array<{ medicine: Medicine; prescribedName?: string }>,
    replaceCart: boolean = true
  ) => {
    const todayStr = new Date().toISOString().split('T')[0];

    // Ensure batches/medicines are fresh from backend if any scanned medicine isn't yet in local state
    let currentMeds = populatedMedicines;
    let currentBatches = batches;
    const missingLocally = itemsToAdd.some(
      ({ medicine }) => !currentBatches.some(b => b.medicineId === medicine.id && b.quantity > 0 && b.expiryDate >= todayStr)
    );
    if (missingLocally) {
      try {
        const [remoteMeds, remoteBatches] = await Promise.all([
          api.fetchMedicines(),
          api.fetchBatches()
        ]);
        if (remoteMeds && remoteMeds.length > 0) {
          setMedicines(remoteMeds);
          currentMeds = remoteMeds.map(med => {
            const medBatches = (remoteBatches || []).filter(b => b.medicineId === med.id);
            const stock = medBatches
              .filter(b => b.quantity > 0 && b.expiryDate >= todayStr)
              .reduce((s, b) => s + b.quantity, 0);
            return { ...med, totalStock: stock, batches: medBatches };
          });
        }
        if (remoteBatches && remoteBatches.length > 0) {
          setBatches(remoteBatches);
          currentBatches = remoteBatches;
        }
      } catch {
        // fallback to existing local state
      }
    }

    let workingCart: CartItem[] = replaceCart ? [] : [...cart];
    let added = 0;
    const failed: string[] = [];

    for (const { medicine: rawMed, prescribedName } of itemsToAdd) {
      const byId = currentMeds.find(m => m.id === rawMed.id);
      const byName = currentMeds.find(m => m.name.trim().toLowerCase() === (rawMed.name || '').trim().toLowerCase());
      const medicine = byId || byName || rawMed;

      const validBatches = currentBatches
        .filter(b => b.medicineId === medicine.id && b.quantity > 0 && b.expiryDate >= todayStr)
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

      if (medicine.totalStock <= 0 || validBatches.length === 0) {
        failed.push(medicine.name);
        continue;
      }

      const targetBatch = validBatches[0];
      const idx = workingCart.findIndex(
        item => item.medicine.id === medicine.id && item.selectedBatch.id === targetBatch.id
      );

      if (idx >= 0) {
        const nextQty = workingCart[idx].quantity + 1;
        if (nextQty > targetBatch.quantity) {
          failed.push(medicine.name);
          continue;
        }
        workingCart[idx] = {
          ...workingCart[idx],
          quantity: nextQty,
          totalPrice: nextQty * workingCart[idx].unitPrice * (1 - workingCart[idx].discountPercent / 100),
          prescribedName: prescribedName || workingCart[idx].prescribedName
        };
      } else {
        const unitPrice = targetBatch.sellingPrice || medicine.price;
        workingCart.push({
          medicine,
          selectedBatch: targetBatch,
          quantity: 1,
          unitPrice,
          discountPercent: 0,
          totalPrice: unitPrice,
          prescribedName
        });
      }
      added++;
    }

    setCart(workingCart);
    return { added, failed };
  };

  const removeFromCart = (medicineId: string, batchId: string) => {
    setCart(prev => prev.filter(i => !(i.medicine.id === medicineId && i.selectedBatch.id === batchId)));
  };

  const updateCartQuantity = (medicineId: string, batchId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(medicineId, batchId);
      return;
    }

    const batch = batches.find(b => b.id === batchId);
    if (batch && quantity > batch.quantity) {
      showToast(`Warning: Only ${batch.quantity} units available in Batch ${batch.batchNumber}!`, 'warning');
      return;
    }

    setCart(prev =>
      prev.map(item => {
        if (item.medicine.id === medicineId && item.selectedBatch.id === batchId) {
          const totalPrice = quantity * item.unitPrice * (1 - item.discountPercent / 100);
          return { ...item, quantity, totalPrice };
        }
        return item;
      })
    );
  };

  const clearCart = () => setCart([]);

  // Complete Sale: automatically deduct batch quantities and log transaction
  const completeSale = (details: {
    customerName?: string;
    customerPhone?: string;
    doctorName?: string;
    prescriptionNumber?: string;
    paymentMethod: 'CASH' | 'CARD' | 'UPI' | 'INSURANCE';
    discountPercent?: number;
  }): SaleTransaction | null => {
    if (cart.length === 0 || !currentUser) return null;

    const discountRate = (details.discountPercent || 0) / 100;
    let subtotal = 0;
    let totalCost = 0;

    const saleItems = cart.map(item => {
      const itemSubtotal = item.quantity * item.unitPrice;
      subtotal += itemSubtotal;
      totalCost += item.quantity * item.selectedBatch.purchaseCost;

      return {
        medicineId: item.medicine.id,
        medicineName: item.medicine.name,
        batchNumber: item.selectedBatch.batchNumber,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: itemSubtotal,
        purchaseCost: item.selectedBatch.purchaseCost
      };
    });

    const discountAmount = subtotal * discountRate;
    const taxableSubtotal = subtotal - discountAmount;
    const taxAmount = taxableSubtotal * 0.05; // 5% GST (2.5% CGST + 2.5% SGST)
    const totalAmount = taxableSubtotal + taxAmount;
    const totalProfit = taxableSubtotal - totalCost;

    const invoiceNum = `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newSale: SaleTransaction = {
      id: `sale_${Date.now()}`,
      invoiceNumber: invoiceNum,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      cashierId: currentUser.id,
      cashierName: currentUser.name,
      cashierRole: currentUser.role,
      items: saleItems,
      subtotal,
      taxAmount,
      discountAmount,
      totalAmount,
      totalProfit,
      paymentMethod: details.paymentMethod,
      customerName: details.customerName || 'Walk-in Customer',
      customerPhone: details.customerPhone,
      doctorName: details.doctorName,
      prescriptionNumber: details.prescriptionNumber
    };

    // Automatic Stock Update: Deduct quantities from batches
    setBatches(prevBatches => {
      return prevBatches.map(batch => {
        const cartMatch = cart.find(c => c.selectedBatch.id === batch.id);
        if (cartMatch) {
          const remainingQty = Math.max(0, batch.quantity - cartMatch.quantity);
          return {
            ...batch,
            quantity: remainingQty,
            status: remainingQty === 0 ? 'DEPLETED' : batch.status
          };
        }
        return batch;
      });
    });

    setSales(prev => [newSale, ...prev]);
    setLastSale(newSale);
    clearCart();

    // Async sync with Python backend
    api.processSale({
      items: cart.map(i => ({
        medicineId: i.medicine.id,
        name: i.medicine.name,
        quantity: i.quantity,
        price: i.medicine.price
      })),
      customerName: details.customerName || 'Walk-in Customer',
      customerPhone: details.customerPhone || '+91 99999 00000',
      paymentMethod: details.paymentMethod,
      cashierName: currentUser.name
    }).catch(() => {});

    showToast(`Order confirmed! Invoice: ${invoiceNum} (${formatCurrency(totalAmount)})`, 'success');
    return newSale;
  };

  // Medicine CRUD
  const addMedicine = (medData: Omit<Medicine, 'id' | 'totalStock'>): Medicine => {
    const newId = `med_${Date.now()}`;
    const newMedicine: Medicine = {
      ...medData,
      id: newId,
      totalStock: 0,
      batches: []
    };
    setMedicines(prev => [newMedicine, ...prev]);
    showToast(`Added medicine "${newMedicine.name}" to inventory catalog.`, 'success');
    return newMedicine;
  };

  const updateMedicine = (id: string, updates: Partial<Medicine>) => {
    setMedicines(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
    showToast(`Updated medicine SKU details.`, 'info');
  };

  const deleteMedicine = (id: string) => {
    setMedicines(prev => prev.filter(m => m.id !== id));
    setBatches(prev => prev.filter(b => b.medicineId !== id));
    showToast(`Medicine and associated batches removed.`, 'warning');
  };

  // Batch Management
  const addBatch = (batchData: Omit<Batch, 'id' | 'status'>): Batch => {
    const today = new Date().toISOString().split('T')[0];
    const status = batchData.expiryDate < today ? 'EXPIRED' : 'ACTIVE';
    const newBatch: Batch = {
      ...batchData,
      id: `bat_${Date.now()}`,
      status
    };
    setBatches(prev => [newBatch, ...prev]);
    showToast(`Batch ${newBatch.batchNumber} logged successfully into inventory.`, 'success');
    return newBatch;
  };

  const updateBatch = (id: string, updates: Partial<Batch>) => {
    setBatches(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
    showToast(`Batch updated.`, 'info');
  };

  // Suppliers (Admin only)
  const addSupplier = (supplierData: Omit<Supplier, 'id'>) => {
    if (!isAdmin) {
      showToast('Access Denied: Only Admin can manage suppliers.', 'error');
      return;
    }
    const newSupplier: Supplier = {
      ...supplierData,
      id: `sup_${Date.now()}`
    };
    setSuppliers(prev => [...prev, newSupplier]);
    showToast(`Supplier ${newSupplier.name} registered.`, 'success');
  };

  const updateSupplier = (id: string, updates: Partial<Supplier>) => {
    if (!isAdmin) {
      showToast('Access Denied: Only Admin can update suppliers.', 'error');
      return;
    }
    setSuppliers(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    showToast(`Supplier updated.`, 'info');
  };

  // Receive Purchase Order (GRN) (Admin only)
  const receivePurchaseOrder = (poData: {
    supplierId: string;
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
  }): PurchaseOrder => {
    const supplier = suppliers.find(s => s.id === poData.supplierId);
    const poNumber = `PO-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
    const todayStr = new Date().toISOString().split('T')[0];

    const totalAmount = poData.items.reduce((sum, item) => sum + item.quantity * item.purchaseCost, 0);

    const newPO: PurchaseOrder = {
      id: `po_${Date.now()}`,
      poNumber,
      supplierId: poData.supplierId,
      supplierName: supplier ? supplier.name : 'Unknown Supplier',
      date: todayStr,
      status: 'RECEIVED',
      items: poData.items,
      totalAmount,
      receivedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      receivedBy: currentUser?.name || 'Admin'
    };

    // Auto-create batches for received items
    const newBatches: Batch[] = poData.items.map((item, index) => ({
      id: `bat_${Date.now()}_${index}`,
      batchNumber: item.batchNumber,
      medicineId: item.medicineId,
      quantity: item.quantity,
      initialQuantity: item.quantity,
      purchaseCost: item.purchaseCost,
      sellingPrice: item.sellingPrice,
      mfgDate: item.mfgDate,
      expiryDate: item.expiryDate,
      supplierId: poData.supplierId,
      supplierName: supplier ? supplier.name : 'Unknown Supplier',
      receivedDate: todayStr,
      status: 'ACTIVE'
    }));

    setBatches(prev => [...newBatches, ...prev]);
    setPurchaseOrders(prev => [newPO, ...prev]);
    showToast(`Received stock PO ${poNumber}. Added ${newBatches.length} batch(es) to inventory.`, 'success');
    return newPO;
  };

  return (
    <PharmacyContext.Provider
      value={{
        currentUser,
        isAuthenticated: Boolean(currentUser),
        users,
        login,
        logout,
        isAdmin,
        isCashier,
        addCashier,
        removeCashier,
        medicines: populatedMedicines,
        batches,
        suppliers: isAdmin ? suppliers : [], // Security: suppliers hidden from Cashiers!
        sales,
        purchaseOrders: isAdmin ? purchaseOrders : [],
        cart,
        addToCart,
        addMultipleToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        completeSale,
        lastSale,
        setLastSale,
        addMedicine,
        updateMedicine,
        deleteMedicine,
        addBatch,
        updateBatch,
        addSupplier,
        updateSupplier,
        receivePurchaseOrder,
        lowStockMedicines,
        outOfStockMedicines,
        expiringBatches,
        expiredBatches,
        formatCurrency,
        toastMessage,
        toastType,
        showToast
      }}
    >
      {children}
    </PharmacyContext.Provider>
  );
};

export const usePharmacy = () => {
  const context = useContext(PharmacyContext);
  if (!context) {
    throw new Error('usePharmacy must be used within a PharmacyProvider');
  }
  return context;
};
