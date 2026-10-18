import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth-context';
import { saveLocalStockItem } from '@/lib/stock-service';
import {
  Boxes,
  ArrowLeft,
  Sparkles,
  Check,
  AlertCircle,
  Hash,
  Package,
  Layers,
  DollarSign,
  Building2,
  RefreshCw,
} from 'lucide-react';

export function AddStock() {
  const [, setLocation] = useLocation();
  const { scope } = useAuth();

  // Form Fields
  const [productName, setProductName] = useState('');
  const [sku, setSku] = useState('');
  const [quantity, setQuantity] = useState<number | string>(10);
  const [purchasePrice, setPurchasePrice] = useState<number | string>('');
  const [sellingPrice, setSellingPrice] = useState<number | string>('');
  const [supplier, setSupplier] = useState('');
  const [category, setCategory] = useState('Electronics');

  // Supplier Options from API
  const [supplierOptions, setSupplierOptions] = useState<string[]>([
    'Apex Mobile Global Distribution Ltd',
    'Bogura Farmers Seed & Grain Cooperative',
    'Samsung Electronics Bangladesh',
    'Xiaomi Global Trading Ltd',
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch real suppliers
  useEffect(() => {
    fetch('/api/v1/suppliers')
      .then((res) => res.json())
      .then((data) => {
        const items: any[] = data?.items || (Array.isArray(data) ? data : []);
        if (items.length > 0) {
          const names = items.map((s) => s.name);
          setSupplierOptions(Array.from(new Set([...names, ...supplierOptions])));
          if (!supplier) {
            setSupplier(names[0]);
          }
        }
      })
      .catch(() => {
        // Fallback default
        if (!supplier) setSupplier('Apex Mobile Global Distribution Ltd');
      });
  }, []);

  // Auto-generate SKU
  const generateSku = () => {
    const prefix = productName ? productName.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'SKU') : 'SKU';
    const rand = Math.floor(1000 + Math.random() * 9000);
    setSku(`${prefix}-${rand}`);
  };

  // Profit calculations
  const costNum = Number(purchasePrice) || 0;
  const priceNum = Number(sellingPrice) || 0;
  const profitPerUnit = priceNum - costNum;
  const marginPercentage = priceNum > 0 ? ((profitPerUnit / priceNum) * 100).toFixed(1) : '0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!productName.trim()) {
      setErrorMessage('Please enter a product name.');
      return;
    }
    if (!sku.trim()) {
      setErrorMessage('Please specify or generate an SKU.');
      return;
    }
    if (Number(quantity) <= 0) {
      setErrorMessage('Quantity must be greater than zero.');
      return;
    }
    if (costNum < 0 || priceNum < 0) {
      setErrorMessage('Prices cannot be negative.');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Try sending to SIYAM product/opening-stock API
      try {
        await fetch('/api/v1/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            organizationId: scope.organizationId,
            businessId: scope.businessId,
            primaryUnitId: '00000000-0000-4000-8000-000000000101',
            name: productName.trim(),
            sku: sku.trim(),
            standardCost: costNum,
            standardPrice: priceNum,
            description: `Registered from Zahir Store Add Stock form`,
          }),
        });
      } catch (err) {
        console.warn('API product creation skipped or offline; persisting locally.', err);
      }

      // 2. Persist to stock service local registry
      saveLocalStockItem({
        productName: productName.trim(),
        sku: sku.trim(),
        quantity: Number(quantity),
        purchasePrice: costNum,
        sellingPrice: priceNum,
        supplier: supplier || 'General Vendor',
        category,
        businessId: scope.businessId,
        branchId: scope.branchId,
      });

      setSuccessMessage(`Stock item "${productName}" has been successfully saved!`);

      // Automatically navigate back to /stock after brief feedback
      setTimeout(() => {
        setLocation('/stock');
      }, 700);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to save stock. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-12 font-sans antialiased text-[#111827]">
      {/* Top Navigation Back Link */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setLocation('/stock')}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#111827] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2]" />
          <span>Back to stock list</span>
        </button>

        <span className="text-xs text-[#9CA3AF]">
          Branch: <strong className="text-[#111827]">{scope.branchName || 'Dhaka Central'}</strong>
        </span>
      </div>

      {/* Main Card */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-2xs overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#10B981]">
              <Boxes className="w-5 h-5 stroke-[1.75]" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#111827] tracking-tight">
                Add New Stock
              </h1>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Register a new inventory item with unit purchase cost and retail selling price
              </p>
            </div>
          </div>
        </div>

        {/* Feedback Alerts */}
        {errorMessage && (
          <div className="m-5 mb-0 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="m-5 mb-0 p-3 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs text-[#065F46] flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0 text-[#10B981]" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {/* Product Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">
              Product Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={productName}
              onChange={(e) => {
                setProductName(e.target.value);
                if (!sku && e.target.value.length > 2) {
                  const prefix = e.target.value.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'SKU');
                  setSku(`${prefix}-${Math.floor(1000 + Math.random() * 9000)}`);
                }
              }}
              placeholder="e.g. Samsung Galaxy S24 Ultra 256GB"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
            />
          </div>

          {/* SKU & Category Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-[#111827]">
                  SKU / Barcode <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={generateSku}
                  className="text-[11px] text-[#10B981] hover:underline font-medium cursor-pointer"
                >
                  Auto-generate
                </button>
              </div>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                placeholder="e.g. SKU-SAMS-S24U"
                className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">
                Product Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
              >
                <option value="Electronics">Electronics & Smartphones</option>
                <option value="Accessories">Accessories & Wearables</option>
                <option value="Agricultural">Agricultural Produce / Grain</option>
                <option value="Consumer Goods">Consumer Goods & Packaged</option>
                <option value="Spares">Spare Parts & Hardware</option>
              </select>
            </div>
          </div>

          {/* Quantity */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">
              Initial Quantity (Units) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="e.g. 25"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] tabular-nums"
            />
          </div>

          {/* Purchase Price & Selling Price Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">
                Purchase Price (৳ BDT) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#9CA3AF] font-bold">
                  ৳
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-8 pr-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">
                Selling Price (৳ BDT) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#10B981] font-bold">
                  ৳
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-8 pr-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Margin & Profit Preview Box */}
          {(costNum > 0 || priceNum > 0) && (
            <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between text-xs">
              <span className="text-[#6B7280]">Calculated Gross Margin:</span>
              <div className="flex items-center gap-3">
                <span className="text-[#111827]">
                  Unit Profit: <strong className="text-[#10B981] tabular-nums">৳{profitPerUnit.toLocaleString()}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] font-semibold tabular-nums text-[11px]">
                  {marginPercentage}% Margin
                </span>
              </div>
            </div>
          )}

          {/* Supplier */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111827]">
              Supplier / Vendor Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Select or enter supplier name..."
                list="suppliers-list"
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981]"
              />
              <datalist id="suppliers-list">
                {supplierOptions.map((s, idx) => (
                  <option key={idx} value={s} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Buttons: Cancel + Save stock (mint green) */}
          <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setLocation('/stock')}
              className="px-4 py-2 rounded-lg bg-white border border-[#E5E7EB] hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-white text-xs font-semibold transition-all shadow-xs cursor-pointer active:scale-98"
            >
              {isLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              )}
              <span>Save stock</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
