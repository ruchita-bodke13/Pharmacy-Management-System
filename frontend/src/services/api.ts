import { User, Medicine, Batch, Supplier, PurchaseOrder, SaleTransaction, PrescriptionScanResult } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function getAuthHeaders(): HeadersInit {
  const userJson = localStorage.getItem('pharmapulse_current_user');
  if (userJson) {
    try {
      const user = JSON.parse(userJson) as User;
      return {
        'Content-Type': 'application/json',
        'X-User-Id': user.id,
        'X-User-Role': user.role
      };
    } catch {
      // ignore
    }
  }
  return {
    'Content-Type': 'application/json'
  };
}

export const api = {
  // Authentication
  async login(email: string, password: string):Promise<{ message: string; user: User }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Login failed' }));
      throw new Error(err.error || 'Invalid credentials');
    }
    return res.json();
  },

  async fetchUsers(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/auth/users`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch staff directory');
    return res.json();
  },

  // Medicines Catalog
  async fetchMedicines(query = '', barcode = '', category = ''): Promise<Medicine[]> {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (barcode) params.append('barcode', barcode);
    if (category) params.append('category', category);

    const res = await fetch(`${API_BASE}/medicines?${params.toString()}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch medicines');
    return res.json();
  },

  async addMedicine(medicine: Partial<Medicine>): Promise<{ message: string; id: string }> {
    const res = await fetch(`${API_BASE}/medicines`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(medicine)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to add medicine' }));
      throw new Error(err.error || 'Failed to add medicine');
    }
    return res.json();
  },

  // Batches (FIFO)
  async fetchBatches(): Promise<Batch[]> {
    const res = await fetch(`${API_BASE}/batches`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch batch inventory');
    return res.json();
  },

  async addBatch(batch: Partial<Batch>): Promise<{ message: string; id: string }> {
    const res = await fetch(`${API_BASE}/batches`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(batch)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to add batch' }));
      throw new Error(err.error || 'Failed to add batch');
    }
    return res.json();
  },

  // Suppliers & Purchases (Admin Exclusive)
  async fetchSuppliers(): Promise<Supplier[]> {
    const res = await fetch(`${API_BASE}/suppliers`, {
      headers: getAuthHeaders()
    });
    if (res.status === 403) {
      // Cashier role: permission denied
      return [];
    }
    if (!res.ok) throw new Error('Failed to fetch suppliers');
    return res.json();
  },

  async addSupplier(supplier: Partial<Supplier>): Promise<{ message: string; id: string }> {
    const res = await fetch(`${API_BASE}/suppliers`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(supplier)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to onboard supplier' }));
      throw new Error(err.error || 'Failed to onboard supplier');
    }
    return res.json();
  },

  async fetchPurchases(): Promise<PurchaseOrder[]> {
    const res = await fetch(`${API_BASE}/suppliers/purchases`, {
      headers: getAuthHeaders()
    });
    if (res.status === 403) return [];
    if (!res.ok) throw new Error('Failed to fetch purchase orders');
    return res.json();
  },

  async createPurchaseOrder(po: Partial<PurchaseOrder>): Promise<{ message: string; id: string; poNumber: string }> {
    const res = await fetch(`${API_BASE}/suppliers/purchases`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(po)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to record purchase' }));
      throw new Error(err.error || 'Failed to record purchase');
    }
    return res.json();
  },

  // Sales & POS Checkout
  async fetchSales(): Promise<SaleTransaction[]> {
    const res = await fetch(`${API_BASE}/sales`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch sales');
    return res.json();
  },

  async processSale(saleData: {
    items: Array<{ medicineId: string; name: string; quantity: number; price: number }>;
    customerName: string;
    customerPhone: string;
    paymentMethod: string;
    cashierName?: string;
  }): Promise<{ message: string; sale: SaleTransaction }> {
    const res = await fetch(`${API_BASE}/sales`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(saleData)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Sale checkout failed' }));
      throw new Error(err.error || 'Sale checkout failed');
    }
    return res.json();
  },

  // Alerts
  async fetchAlerts(): Promise<{
    outOfStock: Medicine[];
    lowStock: Medicine[];
    expiringBatches: (Batch & { medicineName: string })[];
    expiredBatches: (Batch & { medicineName: string })[];
  }> {
    const res = await fetch(`${API_BASE}/alerts`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch safety alerts');
    return res.json();
  },

  // Prescription Scanner OCR (Doctor Name excluded)
  async scanPrescription(payload: {
    imageBase64?: string;
    apiKey?: string;
    sampleId?: string;
    rawTextOverride?: string;
  }): Promise<PrescriptionScanResult> {
    const res = await fetch(`${API_BASE}/prescriptions/scan`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Prescription scan failed' }));
      throw new Error(err.error || 'Prescription scan failed');
    }
    return res.json();
  },

  // Reports & Financial Metrics
  async fetchDashboardMetrics(): Promise<any> {
    const res = await fetch(`${API_BASE}/reports/dashboard`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch dashboard metrics');
    return res.json();
  },

  getExportCsvUrl(): string {
    return `${API_BASE}/reports/export-csv`;
  }
};
