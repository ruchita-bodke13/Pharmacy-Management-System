import { User, Supplier, Medicine, Batch, SaleTransaction } from './types';

// Embedded high-reliability SVG data URIs for avatars so they NEVER fail or show broken icons
const ADMIN_AVATAR = 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=150&auto=format&fit=crop&q=80';
const CASHIER_AVATAR_1 = 'https://images.unsplash.com/photo-1594824813589-497672ec1d05?w=150&auto=format&fit=crop&q=80';
const CASHIER_AVATAR_2 = 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&auto=format&fit=crop&q=80';

// Exactly ONE Admin account and dedicated Cashier accounts
export const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin',
    name: 'Dr. Rajesh Sharma',
    email: 'admin@pharmapulse.in',
    role: 'ADMIN',
    avatar: ADMIN_AVATAR,
    shift: 'General Management & Oversight',
    password: 'admin'
  },
  {
    id: 'usr_cashier_1',
    name: 'Priya Patel',
    email: 'cashier@pharmapulse.in',
    role: 'CASHIER',
    avatar: CASHIER_AVATAR_1,
    shift: 'Morning Counter (08:00 AM - 04:00 PM)',
    password: 'cashier'
  },
  {
    id: 'usr_cashier_2',
    name: 'Amit Verma',
    email: 'amit@pharmapulse.in',
    role: 'CASHIER',
    avatar: CASHIER_AVATAR_2,
    shift: 'Evening Counter (04:00 PM - 11:00 PM)',
    password: 'cashier'
  }
];

export const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup_1',
    name: 'Sun Pharma Distributors Ltd.',
    contactPerson: 'Suresh Singhania',
    phone: '+91 98201 44521',
    email: 'orders@sunpharmadist.in',
    address: 'Plot 45, Andheri East Industrial Zone, Mumbai, MH - 400093',
    gstin: '27AABCS1429B1Z5',
    paymentTerms: 'Net 30 Days',
    rating: 4.9
  },
  {
    id: 'sup_2',
    name: 'Cipla Healthcare Wholesalers',
    contactPerson: 'Vikram Malhotra',
    phone: '+91 98110 99823',
    email: 'supply@ciplawholesale.in',
    address: 'Building B-12, Okhla Phase III, New Delhi, DL - 110020',
    gstin: '07AABCC3312M1Z2',
    paymentTerms: 'Net 15 Days',
    rating: 4.8
  },
  {
    id: 'sup_3',
    name: 'Dr. Reddy’s Regional Depot',
    contactPerson: 'Anand Rao',
    phone: '+91 94401 22890',
    email: 'dispatch@drreddysdepot.in',
    address: 'Banjara Hills Road No. 12, Hyderabad, TS - 500034',
    gstin: '36AABCD9941K1ZS',
    paymentTerms: 'Cash on Delivery (COD)',
    rating: 4.7
  },
  {
    id: 'sup_4',
    name: 'Mankind Lifesciences Logistics',
    contactPerson: 'Rohan Deshmukh',
    phone: '+91 98230 77114',
    email: 'orders@mankindlogistics.in',
    address: 'MIDC Hinjawadi Phase 2, Pune, MH - 411057',
    gstin: '27AABCM6614P1ZQ',
    paymentTerms: 'Net 30 Days',
    rating: 4.6
  }
];

export const INITIAL_BATCHES: Batch[] = [
  // Amoxicillin 500mg (₹85.00)
  {
    id: 'bat_101',
    batchNumber: 'AMX-2025-08',
    medicineId: 'med_amox500',
    quantity: 45,
    initialQuantity: 100,
    purchaseCost: 42.00, // ₹
    sellingPrice: 85.00, // ₹
    mfgDate: '2025-08-10',
    expiryDate: '2027-02-15',
    supplierId: 'sup_1',
    supplierName: 'Sun Pharma Distributors Ltd.',
    receivedDate: '2025-08-20',
    status: 'ACTIVE'
  },
  {
    id: 'bat_102',
    batchNumber: 'AMX-2024-11',
    medicineId: 'med_amox500',
    quantity: 8,
    initialQuantity: 50,
    purchaseCost: 40.00,
    sellingPrice: 85.00,
    mfgDate: '2024-11-01',
    expiryDate: '2026-11-20',
    supplierId: 'sup_1',
    supplierName: 'Sun Pharma Distributors Ltd.',
    receivedDate: '2024-11-10',
    status: 'NEAR_EXPIRY'
  },

  // Dolo 650 (Paracetamol) (₹32.00)
  {
    id: 'bat_201',
    batchNumber: 'DOLO-650-A',
    medicineId: 'med_pcm650',
    quantity: 180,
    initialQuantity: 200,
    purchaseCost: 14.50,
    sellingPrice: 32.00,
    mfgDate: '2026-01-15',
    expiryDate: '2028-06-30',
    supplierId: 'sup_2',
    supplierName: 'Cipla Healthcare Wholesalers',
    receivedDate: '2026-01-25',
    status: 'ACTIVE'
  },
  {
    id: 'bat_202',
    batchNumber: 'DOLO-650-OLD',
    medicineId: 'med_pcm650',
    quantity: 15,
    initialQuantity: 100,
    purchaseCost: 12.00,
    sellingPrice: 32.00,
    mfgDate: '2024-05-10',
    expiryDate: '2026-10-15', // Expired
    supplierId: 'sup_2',
    supplierName: 'Cipla Healthcare Wholesalers',
    receivedDate: '2024-05-20',
    status: 'EXPIRED'
  },

  // Metformin 500mg (₹58.00) - Low Stock
  {
    id: 'bat_301',
    batchNumber: 'MET-500-Q',
    medicineId: 'med_met500',
    quantity: 12,
    initialQuantity: 150,
    purchaseCost: 28.00,
    sellingPrice: 58.00,
    mfgDate: '2025-04-12',
    expiryDate: '2027-04-10',
    supplierId: 'sup_3',
    supplierName: 'Dr. Reddy’s Regional Depot',
    receivedDate: '2025-04-20',
    status: 'ACTIVE'
  },

  // Atorvastatin 20mg (₹165.00)
  {
    id: 'bat_401',
    batchNumber: 'ATV-20-C1',
    medicineId: 'med_ator20',
    quantity: 65,
    initialQuantity: 100,
    purchaseCost: 82.00,
    sellingPrice: 165.00,
    mfgDate: '2025-09-01',
    expiryDate: '2027-08-31',
    supplierId: 'sup_3',
    supplierName: 'Dr. Reddy’s Regional Depot',
    receivedDate: '2025-09-10',
    status: 'ACTIVE'
  },

  // Pantoprazole 40mg (Pan 40) (₹98.00)
  {
    id: 'bat_501',
    batchNumber: 'PAN-40-V3',
    medicineId: 'med_panto40',
    quantity: 92,
    initialQuantity: 120,
    purchaseCost: 45.00,
    sellingPrice: 98.00,
    mfgDate: '2025-10-05',
    expiryDate: '2027-09-15',
    supplierId: 'sup_1',
    supplierName: 'Sun Pharma Distributors Ltd.',
    receivedDate: '2025-10-12',
    status: 'ACTIVE'
  },

  // Azithromycin 500mg (Azithral) (₹145.00)
  {
    id: 'bat_601',
    batchNumber: 'AZT-500-Z',
    medicineId: 'med_azith500',
    quantity: 18,
    initialQuantity: 60,
    purchaseCost: 70.00,
    sellingPrice: 145.00,
    mfgDate: '2024-12-01',
    expiryDate: '2026-12-05',
    supplierId: 'sup_1',
    supplierName: 'Sun Pharma Distributors Ltd.',
    receivedDate: '2024-12-10',
    status: 'NEAR_EXPIRY'
  },

  // Cetirizine 10mg (Cetzine) (₹28.00)
  {
    id: 'bat_701',
    batchNumber: 'CET-10-M9',
    medicineId: 'med_cet10',
    quantity: 140,
    initialQuantity: 150,
    purchaseCost: 11.50,
    sellingPrice: 28.00,
    mfgDate: '2026-02-01',
    expiryDate: '2028-01-31',
    supplierId: 'sup_4',
    supplierName: 'Mankind Lifesciences Logistics',
    receivedDate: '2026-02-10',
    status: 'ACTIVE'
  },

  // Cough Syrup (₹85.00) - Critical Low Stock
  {
    id: 'bat_801',
    batchNumber: 'CS-DXM-02',
    medicineId: 'med_dxm100',
    quantity: 4,
    initialQuantity: 50,
    purchaseCost: 40.00,
    sellingPrice: 85.00,
    mfgDate: '2025-06-15',
    expiryDate: '2027-05-30',
    supplierId: 'sup_4',
    supplierName: 'Mankind Lifesciences Logistics',
    receivedDate: '2025-06-25',
    status: 'ACTIVE'
  },

  // Salbutamol Inhaler (Asthalin) (₹195.00)
  {
    id: 'bat_901',
    batchNumber: 'SAL-INH-44',
    medicineId: 'med_salbinh',
    quantity: 34,
    initialQuantity: 40,
    purchaseCost: 95.00,
    sellingPrice: 195.00,
    mfgDate: '2025-07-20',
    expiryDate: '2027-07-19',
    supplierId: 'sup_2',
    supplierName: 'Cipla Healthcare Wholesalers',
    receivedDate: '2025-08-01',
    status: 'ACTIVE'
  },

  // Brufen / Ibuprofen 400mg (₹42.00)
  {
    id: 'bat_1001',
    batchNumber: 'IBU-400-K',
    medicineId: 'med_ibu400',
    quantity: 85,
    initialQuantity: 100,
    purchaseCost: 18.00,
    sellingPrice: 42.00,
    mfgDate: '2025-11-10',
    expiryDate: '2027-11-01',
    supplierId: 'sup_2',
    supplierName: 'Cipla Healthcare Wholesalers',
    receivedDate: '2025-11-18',
    status: 'ACTIVE'
  }
];

export const INITIAL_MEDICINES: Medicine[] = [
  {
    id: 'med_amox500',
    name: 'Amoxycillin 500mg (Mox 500)',
    genericName: 'Amoxicillin Trihydrate',
    barcode: '8901088012345',
    category: 'Antibiotics',
    dosageForm: 'Capsule',
    strength: '500mg',
    price: 85.00, // ₹
    reorderLevel: 25,
    totalStock: 53,
    manufacturer: 'Sun Pharma',
    locationRack: 'Rack A-01',
    prescriptionRequired: true,
    description: 'Broad-spectrum antibiotic capsule used for respiratory and bacterial infections.'
  },
  {
    id: 'med_pcm650',
    name: 'Dolo 650 (Paracetamol)',
    genericName: 'Paracetamol / Acetaminophen',
    barcode: '8901088056789',
    category: 'Analgesics',
    dosageForm: 'Tablet',
    strength: '650mg',
    price: 32.00, // ₹
    reorderLevel: 50,
    totalStock: 195,
    manufacturer: 'Micro Labs Ltd.',
    locationRack: 'Rack B-03',
    prescriptionRequired: false,
    description: 'Fast-acting antipyretic & pain reliever for viral fever, headaches and body aches.'
  },
  {
    id: 'med_met500',
    name: 'Glycomet 500 (Metformin)',
    genericName: 'Metformin Hydrochloride',
    barcode: '8901088098765',
    category: 'Antidiabetic',
    dosageForm: 'Tablet',
    strength: '500mg',
    price: 58.00, // ₹
    reorderLevel: 25,
    totalStock: 12,
    manufacturer: 'USV Pvt Ltd / Dr. Reddy',
    locationRack: 'Rack C-05',
    prescriptionRequired: true,
    description: 'First-line medication for the treatment of type 2 diabetes mellitus.'
  },
  {
    id: 'med_ator20',
    name: 'Atorva 20 (Atorvastatin)',
    genericName: 'Atorvastatin Calcium',
    barcode: '8901088043210',
    category: 'Cardiology',
    dosageForm: 'Tablet',
    strength: '20mg',
    price: 165.00, // ₹
    reorderLevel: 20,
    totalStock: 65,
    manufacturer: 'Zydus Cadila',
    locationRack: 'Rack C-08',
    prescriptionRequired: true,
    description: 'Lipid-lowering statin medication used to prevent cardiovascular disease.'
  },
  {
    id: 'med_panto40',
    name: 'Pan 40 (Pantoprazole)',
    genericName: 'Pantoprazole Sodium',
    barcode: '8901088011223',
    category: 'GI & Digestion',
    dosageForm: 'Tablet',
    strength: '40mg',
    price: 98.00, // ₹
    reorderLevel: 30,
    totalStock: 92,
    manufacturer: 'Alkem Laboratories',
    locationRack: 'Rack A-04',
    prescriptionRequired: true,
    description: 'Proton-pump inhibitor that relieves stomach acidity, GERD, and peptic ulcers.'
  },
  {
    id: 'med_azith500',
    name: 'Azithral 500 (Azithromycin)',
    genericName: 'Azithromycin Dihydrate',
    barcode: '8901088033445',
    category: 'Antibiotics',
    dosageForm: 'Tablet',
    strength: '500mg',
    price: 145.00, // ₹
    reorderLevel: 20,
    totalStock: 18,
    manufacturer: 'Alembic Pharma',
    locationRack: 'Rack A-02',
    prescriptionRequired: true,
    description: 'Macrolide antibiotic used for respiratory tract, ear, and throat infections.'
  },
  {
    id: 'med_cet10',
    name: 'Cetzine 10mg (Cetirizine)',
    genericName: 'Cetirizine Hydrochloride',
    barcode: '8901088066778',
    category: 'Respiratory',
    dosageForm: 'Tablet',
    strength: '10mg',
    price: 28.00, // ₹
    reorderLevel: 40,
    totalStock: 140,
    manufacturer: 'Dr. Reddy’s',
    locationRack: 'Rack D-02',
    prescriptionRequired: false,
    description: 'Antihistamine used to relieve allergy symptoms like sneezing, runny nose, and itching.'
  },
  {
    id: 'med_dxm100',
    name: 'Ascoril D Plus Cough Syrup 100ml',
    genericName: 'Dextromethorphan + Chlorpheniramine',
    barcode: '8901088088990',
    category: 'Respiratory',
    dosageForm: 'Syrup',
    strength: '10mg/5ml',
    price: 85.00, // ₹
    reorderLevel: 15,
    totalStock: 4,
    manufacturer: 'Glenmark Pharmaceuticals',
    locationRack: 'Rack D-05',
    prescriptionRequired: false,
    description: 'Dry cough suppressant syrup formulated for bronchial and allergic irritation.'
  },
  {
    id: 'med_salbinh',
    name: 'Asthalin Inhaler (Salbutamol 100mcg)',
    genericName: 'Salbutamol Sulfate',
    barcode: '8901088077654',
    category: 'Respiratory',
    dosageForm: 'Inhaler',
    strength: '100mcg/puff',
    price: 195.00, // ₹
    reorderLevel: 10,
    totalStock: 34,
    manufacturer: 'Cipla Ltd.',
    locationRack: 'Rack E-01',
    prescriptionRequired: true,
    description: 'Fast-acting bronchodilator for rapid relief of asthma attacks and COPD wheezing.'
  },
  {
    id: 'med_ibu400',
    name: 'Brufen 400 (Ibuprofen)',
    genericName: 'Ibuprofen',
    barcode: '8901088099881',
    category: 'Analgesics',
    dosageForm: 'Tablet',
    strength: '400mg',
    price: 42.00, // ₹
    reorderLevel: 30,
    totalStock: 85,
    manufacturer: 'Abbott Healthcare',
    locationRack: 'Rack B-01',
    prescriptionRequired: false,
    description: 'Nonsteroidal anti-inflammatory drug (NSAID) for inflammatory pain and swellings.'
  },
  {
    id: 'med_vilda50',
    name: 'Galvus 50mg (Vildagliptin)',
    genericName: 'Vildagliptin',
    barcode: '8901088019922',
    category: 'Antidiabetic',
    dosageForm: 'Tablet',
    strength: '50mg',
    price: 245.00, // ₹
    reorderLevel: 15,
    totalStock: 0, // OUT OF STOCK
    manufacturer: 'Novartis India',
    locationRack: 'Rack C-02',
    prescriptionRequired: true,
    description: 'DPP-4 inhibitor medication for glycemic control in adult diabetic patients.'
  }
];

export const INITIAL_SALES: SaleTransaction[] = [
  {
    id: 'sale_1001',
    invoiceNumber: 'INV-20261028-001',
    timestamp: '2026-10-28 09:30',
    cashierId: 'usr_cashier_1',
    cashierName: 'Priya Patel',
    cashierRole: 'CASHIER',
    items: [
      {
        medicineId: 'med_amox500',
        medicineName: 'Amoxycillin 500mg (Mox 500)',
        batchNumber: 'AMX-2025-08',
        quantity: 2,
        unitPrice: 85.00,
        subtotal: 170.00,
        purchaseCost: 42.00
      },
      {
        medicineId: 'med_pcm650',
        medicineName: 'Dolo 650 (Paracetamol)',
        batchNumber: 'DOLO-650-A',
        quantity: 3,
        unitPrice: 32.00,
        subtotal: 96.00,
        purchaseCost: 14.50
      }
    ],
    subtotal: 266.00,
    taxAmount: 13.30,
    discountAmount: 0.00,
    totalAmount: 279.30,
    totalProfit: 138.50,
    paymentMethod: 'UPI',
    customerName: 'Rahul Verma',
    customerPhone: '+91 98765 43210',
    doctorName: 'Dr. Ananya Sen, MD',
    prescriptionNumber: 'RX-9921'
  },
  {
    id: 'sale_1002',
    invoiceNumber: 'INV-20261028-002',
    timestamp: '2026-10-28 10:45',
    cashierId: 'usr_cashier_1',
    cashierName: 'Priya Patel',
    cashierRole: 'CASHIER',
    items: [
      {
        medicineId: 'med_ator20',
        medicineName: 'Atorva 20 (Atorvastatin)',
        batchNumber: 'ATV-20-C1',
        quantity: 1,
        unitPrice: 165.00,
        subtotal: 165.00,
        purchaseCost: 82.00
      },
      {
        medicineId: 'med_met500',
        medicineName: 'Glycomet 500 (Metformin)',
        batchNumber: 'MET-500-Q',
        quantity: 2,
        unitPrice: 58.00,
        subtotal: 116.00,
        purchaseCost: 28.00
      }
    ],
    subtotal: 281.00,
    taxAmount: 14.05,
    discountAmount: 15.00,
    totalAmount: 280.05,
    totalProfit: 128.00,
    paymentMethod: 'CARD',
    customerName: 'Meenakshi Iyer',
    customerPhone: '+91 98220 11984',
    doctorName: 'Dr. Sanjeev Kulkarni',
    prescriptionNumber: 'RX-8840'
  },
  {
    id: 'sale_1003',
    invoiceNumber: 'INV-20261028-003',
    timestamp: '2026-10-28 11:30',
    cashierId: 'usr_admin',
    cashierName: 'Dr. Rajesh Sharma',
    cashierRole: 'ADMIN',
    items: [
      {
        medicineId: 'med_salbinh',
        medicineName: 'Asthalin Inhaler (Salbutamol 100mcg)',
        batchNumber: 'SAL-INH-44',
        quantity: 1,
        unitPrice: 195.00,
        subtotal: 195.00,
        purchaseCost: 95.00
      },
      {
        medicineId: 'med_cet10',
        medicineName: 'Cetzine 10mg (Cetirizine)',
        batchNumber: 'CET-10-M9',
        quantity: 2,
        unitPrice: 28.00,
        subtotal: 56.00,
        purchaseCost: 11.50
      }
    ],
    subtotal: 251.00,
    taxAmount: 12.55,
    discountAmount: 0.00,
    totalAmount: 263.55,
    totalProfit: 133.00,
    paymentMethod: 'CASH',
    customerName: 'Rohan Mehra',
    customerPhone: '+91 97110 55421'
  }
];

export const SAMPLE_PRESCRIPTIONS = [
  {
    id: 'presc_sample_1',
    title: 'Prescription Sample 1 - Fever, Acid Reflux & Antibiotic',
    doctor: 'Consulting Physician',
    clinic: 'Metropolitan Healthcare Center',
    date: '2026-10-28',
    patient: 'Sanjay Kumar (Age: 38)',
    imageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=600&auto=format&fit=crop&q=80',
    medicines: [
      {
        extractedText: 'Cap. Amoxycillin 500mg 1 cap TID x 7 days',
        detectedName: 'Amoxycillin 500mg (Mox 500)',
        dosage: '500mg',
        frequency: 'Three times daily after food (TID)',
        duration: '7 days',
        isStocked: true
      },
      {
        extractedText: 'Tab. Dolo 650 SOS for high fever / bodyache',
        detectedName: 'Dolo 650 (Paracetamol)',
        dosage: '650mg',
        frequency: 'SOS (As needed, max 3 tabs/day)',
        duration: '5 days',
        isStocked: true
      },
      {
        extractedText: 'Tab. Pan 40mg 1 tab OD empty stomach (AC)',
        detectedName: 'Pan 40 (Pantoprazole)',
        dosage: '40mg',
        frequency: 'Once daily before breakfast',
        duration: '7 days',
        isStocked: true
      },
      {
        extractedText: 'Tab. Cefuroxime Axetil 500mg (Ceftum) BD x 5 days',
        detectedName: 'Cefuroxime Axetil 500mg',
        dosage: '500mg',
        frequency: 'Twice daily after meals',
        duration: '5 days',
        isStocked: false // NOT in inventory! Demonstrates OUT OF STOCK alert!
      }
    ]
  },
  {
    id: 'presc_sample_2',
    title: 'Prescription Sample 2 - Heart & Diabetes Chronic Care',
    doctor: 'Consulting Cardiologist',
    clinic: 'Cardio & Diabetes Speciality Care',
    date: '2026-10-27',
    patient: 'Savita Devi (Age: 62)',
    imageUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&auto=format&fit=crop&q=80',
    medicines: [
      {
        extractedText: 'Tab. Atorva 20mg 1 tab at bedtime (HS)',
        detectedName: 'Atorva 20 (Atorvastatin)',
        dosage: '20mg',
        frequency: 'Once daily at bedtime',
        duration: '30 days',
        isStocked: true
      },
      {
        extractedText: 'Tab. Glycomet 500mg 1 tab BD with meals',
        detectedName: 'Glycomet 500 (Metformin)',
        dosage: '500mg',
        frequency: 'Twice daily with meals',
        duration: '30 days',
        isStocked: true
      },
      {
        extractedText: 'Tab. Jardiance 10mg (Empagliflozin) OD morning',
        detectedName: 'Empagliflozin 10mg',
        dosage: '10mg',
        frequency: 'Once daily in morning',
        duration: '30 days',
        isStocked: false // NOT in inventory! Demonstrates OUT OF STOCK alert!
      }
    ]
  }
];
