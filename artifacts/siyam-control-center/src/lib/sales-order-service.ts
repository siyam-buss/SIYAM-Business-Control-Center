import { deductStockQuantity } from './stock-service';

export interface SaleLineItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface SaleRecord {
  id: string;
  receiptNumber: string;
  customerName: string;
  phone: string;
  address: string;
  productId?: string;
  productName?: string;
  sku?: string;
  quantity?: number;
  rate?: number;
  items: SaleLineItem[];
  discount: number;
  subtotal: number;
  vat: number; // 5%
  netTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: 'Cash' | 'bKash' | 'Nagad' | 'Card' | 'Credit';
  saleDate: string;
  saleTime: string;
  createdAt: string;
}

export interface OrderLineItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  address: string;
  date: string;
  time: string;
  items: OrderLineItem[];
  fulfillment: 'pickup' | 'delivery';
  fulfillmentLabel: string;
  deliveryCharge: number;
  subtotal: number;
  totalPayable: number;
  status: 'Completed' | 'Out for Delivery' | 'Pending';
  createdAt: string;
}

const SALES_STORAGE_KEY = 'siyam_pos_recent_sales';
const ORDERS_STORAGE_KEY = 'siyam_pos_orders';

// Initial seed sales
const INITIAL_SALES: SaleRecord[] = [
  {
    id: 'sale-001',
    receiptNumber: 'SALE-2026-0482',
    customerName: 'Tarequl Islam',
    phone: '01711223344',
    address: 'Sonaimuri Bazaar, Noakhali',
    productId: 'prod-01',
    productName: 'Samsung Galaxy S24 Ultra 256GB',
    sku: 'SKU-SAMS-S24U',
    quantity: 1,
    rate: 125000,
    items: [
      {
        id: 'sli-1',
        productId: 'prod-01',
        productName: 'Samsung Galaxy S24 Ultra 256GB',
        sku: 'SKU-SAMS-S24U',
        quantity: 1,
        rate: 125000,
        amount: 125000,
      },
    ],
    discount: 5000,
    subtotal: 120000,
    vat: 6000,
    netTotal: 126000,
    paidAmount: 126000,
    dueAmount: 0,
    paymentMethod: 'Cash',
    saleDate: '2026-09-26',
    saleTime: '11:45 AM',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'sale-002',
    receiptNumber: 'SALE-2026-0481',
    customerName: 'Dr. Rafiqul Bari',
    phone: '01819988776',
    address: 'Maijdee Court, Noakhali',
    productId: 'prod-02',
    productName: 'Anker Nano 65W Fast GaN Dual Charger',
    sku: 'SKU-ANK-65W',
    quantity: 2,
    rate: 3500,
    items: [
      {
        id: 'sli-2',
        productId: 'prod-02',
        productName: 'Anker Nano 65W Fast GaN Dual Charger',
        sku: 'SKU-ANK-65W',
        quantity: 2,
        rate: 3500,
        amount: 7000,
      },
    ],
    discount: 500,
    subtotal: 6500,
    vat: 325,
    netTotal: 6825,
    paidAmount: 6825,
    dueAmount: 0,
    paymentMethod: 'bKash',
    saleDate: '2026-09-26',
    saleTime: '10:15 AM',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'sale-003',
    receiptNumber: 'SALE-2026-0480',
    customerName: 'Farhana Yeasmin',
    phone: '01912345678',
    address: 'Chatkhil Central Road',
    productId: 'prod-03',
    productName: 'Casio G-Shock Rugged Solar Edition',
    sku: 'SKU-CAS-GSHK',
    quantity: 1,
    rate: 18500,
    items: [
      {
        id: 'sli-3',
        productId: 'prod-03',
        productName: 'Casio G-Shock Rugged Solar Edition',
        sku: 'SKU-CAS-GSHK',
        quantity: 1,
        rate: 18500,
        amount: 18500,
      },
    ],
    discount: 1000,
    subtotal: 17500,
    vat: 875,
    netTotal: 18375,
    paidAmount: 15000,
    dueAmount: 3375,
    paymentMethod: 'Credit',
    saleDate: '2026-09-25',
    saleTime: '06:20 PM',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

// Initial seed orders
const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'ord-001',
    orderNumber: 'ORD-2026-0104',
    customerName: 'Al-Haj Shamsul Huda',
    address: 'Chowmuhani Bus Stand Road, Noakhali',
    date: '2026-09-26',
    time: '11:30 AM',
    items: [
      {
        id: 'li-1',
        productId: 'prod-01',
        productName: 'Samsung Galaxy S24 Ultra 256GB',
        sku: 'SKU-SAMS-S24U',
        quantity: 1,
        rate: 125000,
        amount: 125000,
      },
      {
        id: 'li-2',
        productId: 'prod-02',
        productName: 'Anker Nano 65W Fast GaN Dual Charger',
        sku: 'SKU-ANK-65W',
        quantity: 1,
        rate: 3500,
        amount: 3500,
      },
    ],
    fulfillment: 'delivery',
    fulfillmentLabel: 'We will deliver by vehicle',
    deliveryCharge: 350,
    subtotal: 128500,
    totalPayable: 128850,
    status: 'Out for Delivery',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ord-002',
    orderNumber: 'ORD-2026-0103',
    customerName: 'Jashim Uddin Ahmed',
    address: 'Sonaimuri College Gate Area',
    date: '2026-09-26',
    time: '09:45 AM',
    items: [
      {
        id: 'li-3',
        productId: 'prod-03',
        productName: 'Casio G-Shock Rugged Solar Edition',
        sku: 'SKU-CAS-GSHK',
        quantity: 1,
        rate: 18500,
        amount: 18500,
      },
    ],
    fulfillment: 'pickup',
    fulfillmentLabel: 'Customer will take it in cash from the shop',
    deliveryCharge: 0,
    subtotal: 18500,
    totalPayable: 18500,
    status: 'Completed',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'ord-003',
    orderNumber: 'ORD-2026-0102',
    customerName: 'Moniruzzaman Tuhin',
    address: 'Begumganj Industrial Area',
    date: '2026-09-25',
    time: '04:15 PM',
    items: [
      {
        id: 'li-4',
        productId: 'prod-04',
        productName: 'Premium Miniket Aromatic Rice 50kg Sack',
        sku: 'SKU-AGRO-RICE-50',
        quantity: 10,
        rate: 3500,
        amount: 35000,
      },
    ],
    fulfillment: 'delivery',
    fulfillmentLabel: 'We will deliver by vehicle',
    deliveryCharge: 1200,
    subtotal: 35000,
    totalPayable: 36200,
    status: 'Completed',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

export function getRecentSales(): SaleRecord[] {
  try {
    const raw = localStorage.getItem(SALES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(INITIAL_SALES));
      return INITIAL_SALES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_SALES;
  }
}

export function saveSale(sale: Omit<SaleRecord, 'id' | 'createdAt'>): SaleRecord {
  const existing = getRecentSales();
  const newSale: SaleRecord = {
    ...sale,
    id: `sale-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };

  const updated = [newSale, ...existing];
  try {
    localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save sale', e);
  }

  // Deduct physical inventory for all line items
  if (Array.isArray(newSale.items) && newSale.items.length > 0) {
    for (const item of newSale.items) {
      if (item.sku && item.quantity > 0) {
        deductStockQuantity(item.sku, item.quantity);
      }
    }
  } else if (sale.sku && (sale.quantity || 0) > 0) {
    deductStockQuantity(sale.sku, sale.quantity!);
  }

  // Dispatch event for customers & due sync
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('zahir_sale_saved', { detail: newSale }));
  }

  return newSale;
}

export function getOrders(): OrderRecord[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(INITIAL_ORDERS));
      return INITIAL_ORDERS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_ORDERS;
  }
}

export function saveOrder(order: Omit<OrderRecord, 'id' | 'createdAt'>): OrderRecord {
  const existing = getOrders();
  const newOrder: OrderRecord = {
    ...order,
    id: `ord-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };

  const updated = [newOrder, ...existing];
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save order', e);
  }

  // Deduct stock for all items
  for (const item of order.items) {
    if (item.sku && item.quantity > 0) {
      deductStockQuantity(item.sku, item.quantity);
    }
  }

  return newOrder;
}

export function generateReceiptNumber(): string {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `SALE-2026-${randomSuffix}`;
}

export function generateOrderNumber(): string {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `ORD-2026-${randomSuffix}`;
}
