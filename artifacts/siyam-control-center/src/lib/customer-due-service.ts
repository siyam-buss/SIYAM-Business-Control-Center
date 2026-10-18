import { SaleRecord, getRecentSales } from './sales-order-service';

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  address: string;
  totalPurchase: number;
  totalPaid: number;
  totalDue: number;
  lastPurchaseDate: string;
  createdAt: string;
}

export interface CustomerPurchaseItem {
  id: string;
  receiptNumber: string;
  date: string;
  productName: string;
  quantity: number;
  amount: number;
  paid: number;
  due: number;
}

export interface DueRecord {
  id: string;
  saleId: string;
  customerName: string;
  phone: string;
  address: string;
  receiptNumber: string;
  date: string;
  totalAmount: number;
  dueAmount: number;
  paidAmount: number;
}

const CUSTOMERS_KEY = 'zahir_customers_list';
const TOTAL_COLLECTED_KEY = 'zahir_total_collected_amount';
const DUE_RECORDS_KEY = 'zahir_due_records';

// Initial Seed Customers matching Zahir Store's local store
const INITIAL_CUSTOMERS: CustomerRecord[] = [
  {
    id: 'cust-1',
    name: 'Farhana Yeasmin',
    phone: '01912345678',
    address: 'Chatkhil Central Road, Noakhali',
    totalPurchase: 18375,
    totalPaid: 15000,
    totalDue: 3375,
    lastPurchaseDate: '2026-09-25',
    createdAt: '2026-09-01T10:00:00Z',
  },
  {
    id: 'cust-2',
    name: 'Haji Mohammad Lokman',
    phone: '01812344556',
    address: 'Nateshwar Bazar, Sonaimuri',
    totalPurchase: 85000,
    totalPaid: 70000,
    totalDue: 15000,
    lastPurchaseDate: '2026-09-24',
    createdAt: '2026-09-02T11:00:00Z',
  },
  {
    id: 'cust-3',
    name: 'Belal Hossain Master',
    phone: '01718877665',
    address: 'Deoti High School Road, Sonaimuri',
    totalPurchase: 32400,
    totalPaid: 27000,
    totalDue: 5400,
    lastPurchaseDate: '2026-09-22',
    createdAt: '2026-09-05T14:30:00Z',
  },
  {
    id: 'cust-4',
    name: 'Kazi Nurul Absar',
    phone: '01611224466',
    address: 'Bajra Station Road, Sonaimuri',
    totalPurchase: 45000,
    totalPaid: 36800,
    totalDue: 8200,
    lastPurchaseDate: '2026-09-21',
    createdAt: '2026-09-07T09:15:00Z',
  },
  {
    id: 'cust-5',
    name: 'Tarequl Islam',
    phone: '01711223344',
    address: 'Sonaimuri Bazaar, Noakhali',
    totalPurchase: 126000,
    totalPaid: 126000,
    totalDue: 0,
    lastPurchaseDate: '2026-09-26',
    createdAt: '2026-09-10T12:00:00Z',
  },
  {
    id: 'cust-6',
    name: 'Dr. Rafiqul Bari',
    phone: '01819988776',
    address: 'Maijdee Court, Noakhali',
    totalPurchase: 6825,
    totalPaid: 6825,
    totalDue: 0,
    lastPurchaseDate: '2026-09-26',
    createdAt: '2026-09-12T16:00:00Z',
  },
];

// Initial Seed Due Records
const INITIAL_DUES: DueRecord[] = [
  {
    id: 'due-1',
    saleId: 'sale-003',
    customerName: 'Farhana Yeasmin',
    phone: '01912345678',
    address: 'Chatkhil Central Road, Noakhali',
    receiptNumber: 'SALE-2026-0480',
    date: '2026-09-25',
    totalAmount: 18375,
    dueAmount: 3375,
    paidAmount: 15000,
  },
  {
    id: 'due-2',
    saleId: 'sale-004',
    customerName: 'Haji Mohammad Lokman',
    phone: '01812344556',
    address: 'Nateshwar Bazar, Sonaimuri',
    receiptNumber: 'SALE-2026-0475',
    date: '2026-09-24',
    totalAmount: 85000,
    dueAmount: 15000,
    paidAmount: 70000,
  },
  {
    id: 'due-3',
    saleId: 'sale-005',
    customerName: 'Belal Hossain Master',
    phone: '01718877665',
    address: 'Deoti High School Road, Sonaimuri',
    receiptNumber: 'SALE-2026-0470',
    date: '2026-09-22',
    totalAmount: 32400,
    dueAmount: 5400,
    paidAmount: 27000,
  },
  {
    id: 'due-4',
    saleId: 'sale-006',
    customerName: 'Kazi Nurul Absar',
    phone: '01611224466',
    address: 'Bajra Station Road, Sonaimuri',
    receiptNumber: 'SALE-2026-0466',
    date: '2026-09-21',
    totalAmount: 45000,
    dueAmount: 8200,
    paidAmount: 36800,
  },
];

export function getCustomers(): CustomerRecord[] {
  try {
    const raw = localStorage.getItem(CUSTOMERS_KEY);
    if (!raw) {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(INITIAL_CUSTOMERS));
      return INITIAL_CUSTOMERS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_CUSTOMERS;
  }
}

export function saveCustomer(customer: {
  name: string;
  phone: string;
  address: string;
}): CustomerRecord {
  const existing = getCustomers();
  const foundIndex = existing.findIndex(
    (c) => c.phone.trim() === customer.phone.trim() || c.name.toLowerCase() === customer.name.toLowerCase()
  );

  if (foundIndex >= 0) {
    const updated = [...existing];
    updated[foundIndex] = {
      ...updated[foundIndex],
      name: customer.name,
      address: customer.address || updated[foundIndex].address,
    };
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(updated));
    return updated[foundIndex];
  }

  const newCustomer: CustomerRecord = {
    id: `cust-${Date.now()}`,
    name: customer.name,
    phone: customer.phone,
    address: customer.address || 'Sonaimuri, Noakhali',
    totalPurchase: 0,
    totalPaid: 0,
    totalDue: 0,
    lastPurchaseDate: new Date().toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
  };

  const updated = [newCustomer, ...existing];
  try {
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save customer', e);
  }
  return newCustomer;
}

export function getDueRecords(): DueRecord[] {
  try {
    const raw = localStorage.getItem(DUE_RECORDS_KEY);
    if (!raw) {
      localStorage.setItem(DUE_RECORDS_KEY, JSON.stringify(INITIAL_DUES));
      return INITIAL_DUES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_DUES;
  }
}

export function getTotalCollected(): number {
  try {
    const raw = localStorage.getItem(TOTAL_COLLECTED_KEY);
    if (!raw) {
      // Default initial collected base
      localStorage.setItem(TOTAL_COLLECTED_KEY, '24500');
      return 24500;
    }
    return Number(raw) || 0;
  } catch {
    return 24500;
  }
}

export function collectDue(
  dueIdOrReceipt: string,
  collectAmount: number
): { success: boolean; remainingDue: number; message: string } {
  if (collectAmount <= 0) {
    return { success: false, remainingDue: 0, message: 'Please enter a valid collection amount' };
  }

  const dues = getDueRecords();
  const dueIndex = dues.findIndex(
    (d) => d.id === dueIdOrReceipt || d.receiptNumber === dueIdOrReceipt
  );

  if (dueIndex === -1) {
    return { success: false, remainingDue: 0, message: 'Due record not found' };
  }

  const target = dues[dueIndex];
  const actualCollect = Math.min(collectAmount, target.dueAmount);
  const remaining = target.dueAmount - actualCollect;

  // 1. Update dues list
  let updatedDues: DueRecord[];
  if (remaining <= 0) {
    // Completely settled
    updatedDues = dues.filter((_, idx) => idx !== dueIndex);
  } else {
    updatedDues = [...dues];
    updatedDues[dueIndex] = {
      ...target,
      dueAmount: remaining,
      paidAmount: target.paidAmount + actualCollect,
    };
  }
  localStorage.setItem(DUE_RECORDS_KEY, JSON.stringify(updatedDues));

  // 2. Increase total collected
  const prevCollected = getTotalCollected();
  const newCollected = prevCollected + actualCollect;
  localStorage.setItem(TOTAL_COLLECTED_KEY, newCollected.toString());

  // 3. Update customer's due in customers list
  const customers = getCustomers();
  const custIndex = customers.findIndex(
    (c) =>
      c.name.toLowerCase() === target.customerName.toLowerCase() ||
      c.phone.trim() === target.phone.trim()
  );
  if (custIndex >= 0) {
    const updatedCust = [...customers];
    const c = updatedCust[custIndex];
    updatedCust[custIndex] = {
      ...c,
      totalDue: Math.max(0, c.totalDue - actualCollect),
      totalPaid: c.totalPaid + actualCollect,
    };
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(updatedCust));
  }

  // 4. Update sales records if matching
  try {
    const salesRaw = localStorage.getItem('siyam_pos_recent_sales');
    if (salesRaw) {
      const sales: SaleRecord[] = JSON.parse(salesRaw);
      const sIdx = sales.findIndex((s) => s.receiptNumber === target.receiptNumber);
      if (sIdx >= 0) {
        sales[sIdx].dueAmount = remaining;
        sales[sIdx].paidAmount += actualCollect;
        localStorage.setItem('siyam_pos_recent_sales', JSON.stringify(sales));
      }
    }
  } catch (err) {
    console.error('Failed to sync sale record on collect', err);
  }

  return {
    success: true,
    remainingDue: remaining,
    message: `Collected ৳${actualCollect.toLocaleString()} successfully.`,
  };
}

export function syncCustomerFromSale(sale: SaleRecord) {
  try {
    const customers = getCustomers();
    const custIndex = customers.findIndex(
      (c) =>
        c.phone.trim() === sale.phone.trim() ||
        c.name.toLowerCase() === sale.customerName.toLowerCase()
    );

    if (custIndex >= 0) {
      const updated = [...customers];
      const c = updated[custIndex];
      updated[custIndex] = {
        ...c,
        totalPurchase: c.totalPurchase + sale.netTotal,
        totalPaid: c.totalPaid + sale.paidAmount,
        totalDue: c.totalDue + sale.dueAmount,
        lastPurchaseDate: sale.saleDate || new Date().toISOString().slice(0, 10),
      };
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(updated));
    } else {
      const newCust: CustomerRecord = {
        id: `cust-${Date.now()}`,
        name: sale.customerName,
        phone: sale.phone,
        address: sale.address || 'Sonaimuri, Noakhali',
        totalPurchase: sale.netTotal,
        totalPaid: sale.paidAmount,
        totalDue: sale.dueAmount,
        lastPurchaseDate: sale.saleDate || new Date().toISOString().slice(0, 10),
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify([newCust, ...customers]));
    }

    // If sale has due, add to due records
    if (sale.dueAmount > 0) {
      const dues = getDueRecords();
      const newDue: DueRecord = {
        id: `due-${Date.now()}`,
        saleId: sale.id,
        customerName: sale.customerName,
        phone: sale.phone,
        address: sale.address || 'Sonaimuri, Noakhali',
        receiptNumber: sale.receiptNumber,
        date: sale.saleDate,
        totalAmount: sale.netTotal,
        dueAmount: sale.dueAmount,
        paidAmount: sale.paidAmount,
      };
      localStorage.setItem(DUE_RECORDS_KEY, JSON.stringify([newDue, ...dues]));
    }
  } catch (err) {
    console.error('Failed to sync customer from sale', err);
  }
}

export function getCustomerPurchases(customerNameOrPhone: string): CustomerPurchaseItem[] {
  const allSales = getRecentSales();
  const filtered = allSales.filter(
    (s) =>
      s.customerName.toLowerCase().trim() === customerNameOrPhone.toLowerCase().trim() ||
      s.phone.trim() === customerNameOrPhone.trim()
  );

  if (filtered.length > 0) {
    return filtered.map((s) => ({
      id: s.id,
      receiptNumber: s.receiptNumber,
      date: s.saleDate,
      productName: s.productName || (s.items && s.items.map((i) => i.productName).join(', ')) || 'General item',
      quantity: s.quantity || (s.items && s.items.reduce((sum, i) => sum + i.quantity, 0)) || 1,
      amount: s.netTotal,
      paid: s.paidAmount,
      due: s.dueAmount,
    }));
  }

  // Fallback realistic sample items if no direct sales in session yet
  return [
    {
      id: 'ph-1',
      receiptNumber: 'SALE-2026-0480',
      date: '2026-09-25',
      productName: 'Samsung Galaxy S24 Ultra 256GB',
      quantity: 1,
      amount: 18375,
      paid: 15000,
      due: 3375,
    },
    {
      id: 'ph-2',
      receiptNumber: 'SALE-2026-0412',
      date: '2026-09-10',
      productName: 'Anker Nano 65W Fast GaN Dual Charger',
      quantity: 2,
      amount: 7000,
      paid: 7000,
      due: 0,
    },
  ];
}

export function exportDueReportCSV() {
  const dues = getDueRecords();
  const headers = ['Customer Name', 'Address', 'Phone', 'Receipt Number', 'Date', 'Total Amount (BDT)', 'Due Amount (BDT)', 'Paid Amount (BDT)'];
  
  const rows = dues.map((d) => [
    `"${d.customerName.replace(/"/g, '""')}"`,
    `"${(d.address || '').replace(/"/g, '""')}"`,
    `"${d.phone}"`,
    `"${d.receiptNumber}"`,
    `"${d.date}"`,
    d.totalAmount,
    d.dueAmount,
    d.paidAmount,
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Zahir_Store_Due_Report_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Auto-sync listener for new sales
if (typeof window !== 'undefined') {
  window.addEventListener('zahir_sale_saved', ((e: CustomEvent<SaleRecord>) => {
    if (e.detail) {
      syncCustomerFromSale(e.detail);
    }
  }) as EventListener);
}

