import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/common/Button';
import {
  Search,
  ShoppingBag,
  CreditCard,
  Banknote,
  Smartphone,
  Printer,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  Store,
  Receipt,
  Headphones,
  Watch,
  Zap,
  Tag,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';

interface CartItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  qty: number;
}

const CATALOG_CATEGORIES = [
  'All Items',
  'Smartphones',
  'Audio & Sound',
  'Charging & Power',
  'Wearables',
];

const POS_PRODUCTS = [
  {
    sku: 'SAM-S25U',
    name: 'Samsung Galaxy S25 Ultra (512GB)',
    category: 'Smartphones',
    price: 145000,
    stock: 14,
    icon: Smartphone,
  },
  {
    sku: 'MI-RN14',
    name: 'Xiaomi Redmi Note 14 Pro 5G',
    category: 'Smartphones',
    price: 34500,
    stock: 28,
    icon: Smartphone,
  },
  {
    sku: 'ANC-H900',
    name: 'Hybrid Active Noise Cancelling Headphone',
    category: 'Audio & Sound',
    price: 8500,
    stock: 45,
    icon: Headphones,
  },
  {
    sku: 'ANK-65W',
    name: 'Anker Nano 65W Fast GaN Dual Charger',
    category: 'Charging & Power',
    price: 3200,
    stock: 62,
    icon: Zap,
  },
  {
    sku: 'CSO-GS5',
    name: 'Casio G-Shock Rugged Solar Edition',
    category: 'Wearables',
    price: 12500,
    stock: 19,
    icon: Watch,
  },
  {
    sku: 'ANK-20K',
    name: 'Anker PowerCore 20,000mAh PD Bank',
    category: 'Charging & Power',
    price: 4800,
    stock: 33,
    icon: Zap,
  },
];

export function PosTerminal() {
  const { scope } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [searchQuery, setSearchQuery] = useState('');
  const [tenderMethod, setTenderMethod] = useState<'cash' | 'card' | 'mfs'>('cash');
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([
    {
      id: '1',
      name: 'Samsung Galaxy S25 Ultra (512GB)',
      sku: 'SAM-S25U',
      price: 145000,
      qty: 1,
    },
    {
      id: '2',
      name: 'Anker Nano 65W Fast GaN Dual Charger',
      sku: 'ANK-65W',
      price: 3200,
      qty: 1,
    },
    {
      id: '3',
      name: 'Hybrid Active Noise Cancelling Headphone',
      sku: 'ANC-H900',
      price: 8500,
      qty: 1,
    },
  ]);

  const addToCart = (product: typeof POS_PRODUCTS[0]) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.sku === product.sku);
      if (existing) {
        return prev.map((item) =>
          item.sku === product.sku ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: String(Date.now()),
          name: product.name,
          sku: product.sku,
          price: product.price,
          qty: 1,
        },
      ];
    });
  };

  const updateQty = (sku: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.sku === sku) {
            const nextQty = item.qty + delta;
            return nextQty > 0 ? { ...item, qty: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const filteredProducts = POS_PRODUCTS.filter((p) => {
    const matchesCategory =
      selectedCategory === 'All Items' || p.category === selectedCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  const vat = Math.round(subtotal * 0.05); // 5% retail tax
  const total = subtotal + vat;

  return (
    <div className="space-y-4 pb-8">
      {/* TOP HEADER: POS Dashboard info matching Shoppers style */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 pb-2">
        <div>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight flex items-center gap-2.5">
            <span>Point of Sale (POS)</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] font-medium">
              Till #01 · Online
            </span>
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Store Location: <strong className="text-[#111827]">{scope.branchName}</strong> · Cashier: Anika Sultana
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors shadow-2xs">
            <Receipt className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>Shift Report</span>
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-medium transition-colors shadow-xs cursor-pointer active:scale-98">
            <Store className="w-3.5 h-3.5" />
            <span>Till Reconciliation</span>
          </button>
        </div>
      </div>

      {/* ROW 1: 4 COMPACT KPI CARDS IN A SINGLE ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Today&apos;s POS Sales</span>
            <Receipt className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳182.4K
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                <TrendingUp className="w-3 h-3 stroke-[2]" />
                8.2%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">vs. yesterday shift</p>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Cash Drawer Till</span>
            <Banknote className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                ৳45.0K
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                Balanced
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">verified float reserve</p>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Tickets Billed</span>
            <Tag className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                42 Orders
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] text-[11px] font-semibold tabular-nums">
                <TrendingUp className="w-3 h-3 stroke-[2]" />
                12.5%
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">avg. ৳4,342 per order</p>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col justify-between h-[115px] shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280]">Inventory Alerts</span>
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] stroke-[1.5]" />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-[#111827] tracking-tight tabular-nums">
                6 SKUs
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FFFBEB] text-[#D97706] text-[11px] font-semibold tabular-nums">
                Reorder
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF] mt-1">below safe threshold</p>
          </div>
        </div>
      </div>

      {/* ROW 2: Left Catalog (8 cols) + Right Cart Receipt (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT: Product Catalog & Search (8 cols) */}
        <div className="lg:col-span-8 space-y-3">
          {/* Search bar + Category pills */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 shadow-2xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none stroke-[1.5]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Scan barcode or search product name / SKU (e.g. S25, Anker, Casio)..."
                className="w-full pl-10 pr-4 py-2 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] focus:outline-none focus:border-[#10B981] focus:bg-white placeholder:text-[#9CA3AF] transition-colors"
              />
            </div>

            {/* Category selection pills */}
            <div className="flex flex-wrap gap-1.5">
              {CATALOG_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-xs px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#10B981] text-white font-medium'
                      : 'bg-[#F8FAFC] text-[#6B7280] hover:text-[#111827] hover:bg-[#F1F5F9] border border-[#E5E7EB]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((prod) => {
              const Icon = prod.icon;
              return (
                <div
                  key={prod.sku}
                  onClick={() => addToCart(prod)}
                  className="bg-white border border-[#E5E7EB] hover:border-[#10B981] rounded-xl p-4 cursor-pointer transition-colors duration-150 flex flex-col justify-between group shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold text-[#9CA3AF] uppercase">
                        {prod.sku}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#F8FAFC] text-[#6B7280] border border-[#E5E7EB]">
                        {prod.stock} in stock
                      </span>
                    </div>

                    <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] my-3 group-hover:bg-[#ECFDF5] group-hover:text-[#10B981] transition-colors">
                      <Icon className="w-5 h-5 stroke-[1.5]" />
                    </div>

                    <h4 className="text-xs font-semibold text-[#111827] line-clamp-2">
                      {prod.name}
                    </h4>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-[#F1F5F9] flex items-baseline justify-between">
                    <span className="text-sm font-bold text-[#111827] tabular-nums">
                      ৳{prod.price.toLocaleString()}
                    </span>
                    <button className="text-xs font-semibold text-[#10B981] group-hover:underline">
                      + Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Active Cart Receipt (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <span className="text-sm font-semibold text-[#111827] flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#10B981] stroke-[1.5]" />
                Cart Ticket ({cart.length})
              </span>
              <button
                onClick={() => setCart([])}
                className="text-xs text-[#6B7280] hover:text-[#EF4444] transition-colors"
              >
                Clear All
              </button>
            </div>

            {/* Cart Items List */}
            <div className="space-y-2.5 my-3 max-h-[310px] overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="text-center py-12 text-[#9CA3AF] text-xs">
                  Cart is empty. Click or scan products to add.
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.sku}
                    className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between text-xs"
                  >
                    <div className="max-w-[150px]">
                      <p className="font-semibold text-[#111827] truncate">{item.name}</p>
                      <p className="text-[11px] text-[#6B7280] tabular-nums">
                        ৳{item.price.toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center border border-[#E5E7EB] rounded-md bg-white">
                        <button
                          onClick={() => updateQty(item.sku, -1)}
                          className="px-1.5 py-1 text-[#6B7280] hover:text-[#111827]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 font-semibold text-xs tabular-nums text-[#111827]">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => updateQty(item.sku, 1)}
                          className="px-1.5 py-1 text-[#6B7280] hover:text-[#111827]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() =>
                          setCart((prev) => prev.filter((i) => i.sku !== item.sku))
                        }
                        className="text-[#9CA3AF] hover:text-[#EF4444] p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5 stroke-[1.5]" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Totals & Tender Buttons */}
          <div className="border-t border-[#E5E7EB] pt-3.5 space-y-2">
            <div className="flex justify-between text-xs text-[#6B7280]">
              <span>Subtotal:</span>
              <span className="tabular-nums font-medium text-[#111827]">
                ৳{subtotal.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-xs text-[#6B7280]">
              <span>VAT / Retail Tax (5%):</span>
              <span className="tabular-nums font-medium text-[#111827]">
                ৳{vat.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#111827] pt-2 border-t border-[#E5E7EB]">
              <span>Total Payable:</span>
              <span className="text-[#10B981] font-bold tabular-nums">
                ৳{total.toLocaleString()}
              </span>
            </div>

            {/* Payment Method Pills */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTenderMethod('cash')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border text-[11px] font-medium transition-colors ${
                  tenderMethod === 'cash'
                    ? 'bg-[#ECFDF5] border-[#10B981] text-[#059669]'
                    : 'bg-[#F8FAFC] border-[#E5E7EB] text-[#6B7280] hover:bg-white'
                }`}
              >
                <Banknote className="w-4 h-4 mb-1" />
                Cash
              </button>
              <button
                type="button"
                onClick={() => setTenderMethod('mfs')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border text-[11px] font-medium transition-colors ${
                  tenderMethod === 'mfs'
                    ? 'bg-[#ECFDF5] border-[#10B981] text-[#059669]'
                    : 'bg-[#F8FAFC] border-[#E5E7EB] text-[#6B7280] hover:bg-white'
                }`}
              >
                <Smartphone className="w-4 h-4 mb-1" />
                bKash
              </button>
              <button
                type="button"
                onClick={() => setTenderMethod('card')}
                className={`flex flex-col items-center justify-center p-2 rounded-lg border text-[11px] font-medium transition-colors ${
                  tenderMethod === 'card'
                    ? 'bg-[#ECFDF5] border-[#10B981] text-[#059669]'
                    : 'bg-[#F8FAFC] border-[#E5E7EB] text-[#6B7280] hover:bg-white'
                }`}
              >
                <CreditCard className="w-4 h-4 mb-1" />
                Card
              </button>
            </div>

            <Button
              variant="primary"
              size="md"
              disabled={cart.length === 0}
              onClick={() => setIsSuccessModalOpen(true)}
              className="w-full h-10 mt-2 font-medium"
              leftIcon={<Printer className="w-4 h-4 stroke-[1.5]" />}
            >
              Complete Sale & Print Receipt
            </Button>
          </div>
        </div>
      </div>

      {/* Sale Success Modal */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25">
          <div className="bg-white border border-[#E5E7EB] rounded-xl max-w-sm w-full p-6 text-center space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 stroke-[2]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#111827]">
                Transaction Completed!
              </h3>
              <p className="text-xs text-[#6B7280] mt-1">
                Receipt #INV-2026-9041 generated and journalized to General Ledger.
              </p>
            </div>
            <div className="p-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs flex justify-between font-medium">
              <span className="text-[#6B7280]">Total Paid:</span>
              <span className="text-[#10B981] font-bold tabular-nums">৳{total.toLocaleString()}</span>
            </div>
            <button
              onClick={() => {
                setIsSuccessModalOpen(false);
                setCart([]);
              }}
              className="w-full py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-medium transition-colors"
            >
              New Transaction
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
