export interface StockItem {
  id: string;
  sku: string;
  productName: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  supplier: string;
  category?: string;
  businessId?: string;
  branchId?: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  createdAt: string;
}

const LOCAL_STORAGE_KEY = 'siyam_custom_stock_items';

export function getLocalStockItems(): StockItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveLocalStockItem(item: Omit<StockItem, 'id' | 'createdAt' | 'status'> & { id?: string }): StockItem {
  const existing = getLocalStockItems();
  const quantity = Number(item.quantity) || 0;
  const status: StockItem['status'] = quantity <= 0 ? 'Out of Stock' : quantity < 10 ? 'Low Stock' : 'In Stock';
  
  const newItem: StockItem = {
    id: item.id || `stock-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    sku: item.sku,
    productName: item.productName,
    quantity,
    purchasePrice: Number(item.purchasePrice) || 0,
    sellingPrice: Number(item.sellingPrice) || 0,
    supplier: item.supplier || '--',
    category: item.category || 'General',
    businessId: item.businessId,
    branchId: item.branchId,
    status,
    createdAt: new Date().toISOString(),
  };

  const updated = [newItem, ...existing.filter((x) => x.sku !== newItem.sku)];
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to persist stock item to localStorage', e);
  }
  return newItem;
}

export function deductStockQuantity(skuOrId: string, quantityToDeduct: number): void {
  const existing = getLocalStockItems();
  const index = existing.findIndex((x) => x.sku === skuOrId || x.id === skuOrId);
  if (index >= 0) {
    const newQty = Math.max(0, existing[index].quantity - quantityToDeduct);
    existing[index].quantity = newQty;
    existing[index].status = newQty <= 0 ? 'Out of Stock' : newQty < 10 ? 'Low Stock' : 'In Stock';
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(existing));
    } catch (e) {
      console.error('Failed to update stock after deduction', e);
    }
  } else {
    // If not in local items yet, add an entry with reduced qty so it persists
    saveLocalStockItem({
      sku: skuOrId,
      productName: skuOrId,
      quantity: Math.max(0, 15 - quantityToDeduct),
      purchasePrice: 0,
      sellingPrice: 0,
      supplier: 'Apex Mobile Global',
    });
  }
}

export async function fetchCombinedStock(businessId?: string): Promise<StockItem[]> {
  const localItems = getLocalStockItems();
  
  try {
    // 1. Fetch products from SIYAM API
    const prodUrl = businessId ? `/api/v1/products?businessId=${encodeURIComponent(businessId)}` : '/api/v1/products';
    const prodRes = await fetch(prodUrl).catch(() => null);
    
    // 2. Fetch stock balances
    const balRes = await fetch('/api/v1/stock/balances').catch(() => null);

    let apiItems: StockItem[] = [];

    if (prodRes && prodRes.ok) {
      const prodData = await prodRes.json();
      const rawProducts: any[] = prodData?.items || (Array.isArray(prodData) ? prodData : []);
      
      let rawBalances: any[] = [];
      if (balRes && balRes.ok) {
        const balData = await balRes.json();
        rawBalances = Array.isArray(balData) ? balData : balData?.balances || [];
      }

      apiItems = rawProducts.map((p) => {
        const bal = rawBalances.find((b) => b.productId === p.id);
        const qty = bal ? bal.quantityOnHand : 15; // default fallback if balance not recorded
        const status: StockItem['status'] = qty <= 0 ? 'Out of Stock' : qty < 10 ? 'Low Stock' : 'In Stock';
        return {
          id: p.id,
          sku: p.sku || `SKU-${p.id.substring(0, 6)}`,
          productName: p.name,
          quantity: qty,
          purchasePrice: p.standardCost || 0,
          sellingPrice: p.standardPrice || 0,
          supplier: p.brand?.name || 'Apex Mobile Global',
          category: p.category?.name || 'Electronics',
          businessId: p.businessId,
          status,
          createdAt: p.createdAt || new Date().toISOString(),
        };
      });
    }

    // Merge API items with local additions (local takes precedence if SKU matches)
    const map = new Map<string, StockItem>();
    for (const item of apiItems) {
      map.set(item.sku, item);
    }
    for (const item of localItems) {
      map.set(item.sku, item);
    }

    let combined = Array.from(map.values());
    if (businessId) {
      combined = combined.filter((i) => !i.businessId || i.businessId === businessId);
    }

    return combined;
  } catch (err) {
    console.warn('API stock fetch failed, returning local items', err);
    return localItems;
  }
}
