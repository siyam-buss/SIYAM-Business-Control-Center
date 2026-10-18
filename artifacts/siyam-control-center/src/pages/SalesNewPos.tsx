import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { fetchCombinedStock, StockItem } from '@/lib/stock-service';
import {
  SaleRecord,
  SaleLineItem,
  getRecentSales,
  saveSale,
  generateReceiptNumber,
} from '@/lib/sales-order-service';
import {
  User,
  Phone,
  MapPin,
  Package,
  CreditCard,
  Printer,
  Check,
  AlertCircle,
  Plus,
  RefreshCw,
  ShoppingBag,
  Clock,
  Calendar,
  Building,
  Trash2,
} from 'lucide-react';

interface SaleFormLineItem {
  tempId: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number | string;
  rate: number | string;
  amount: number;
}

export function SalesNewPos() {
  const [, setLocation] = useLocation();
  const receiptPrintRef = useRef<HTMLDivElement>(null);

  // Stock Items & Recent Sales
  const [stockList, setStockList] = useState<StockItem[]>([]);
  const [recentSales, setRecentSales] = useState<SaleRecord[]>([]);

  // Form State: Customer Details
  const [receiptNumber, setReceiptNumber] = useState(generateReceiptNumber());
  const [customerName, setCustomerName] = useState('Tarequl Islam');
  const [phone, setPhone] = useState('01711223344');
  const [address, setAddress] = useState('Sonaimuri Bazaar, Noakhali');

  // Form State: Multi-Product Lines
  const [items, setItems] = useState<SaleFormLineItem[]>([
    {
      tempId: 'line-1',
      productId: '',
      productName: '',
      sku: '',
      quantity: 1,
      rate: 0,
      amount: 0,
    },
  ]);
  const [discount, setDiscount] = useState<number | string>(5000);

  // Form State: Payment Details
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'bKash' | 'Nagad' | 'Card' | 'Credit'>('Cash');
  const [amountPaidInput, setAmountPaidInput] = useState<string>('');
  const [saleDate, setSaleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saleTime, setSaleTime] = useState(() => {
    const d = new Date();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load stock catalog & recent sales
  useEffect(() => {
    fetchCombinedStock().then((products) => {
      setStockList(products);
      if (products.length > 0) {
        // Pre-populate with first product
        const first = products[0];
        setItems([
          {
            tempId: 'line-1',
            productId: first.id,
            productName: first.productName,
            sku: first.sku,
            quantity: 1,
            rate: first.sellingPrice || 125000,
            amount: first.sellingPrice || 125000,
          },
        ]);
      }
    });

    setRecentSales(getRecentSales());
  }, []);

  // Update a single line item field
  const handleItemChange = (
    index: number,
    field: 'productId' | 'quantity' | 'rate',
    value: any
  ) => {
    setItems((prev) => {
      const updated = [...prev];
      const target = { ...updated[index] };

      if (field === 'productId') {
        const prod = stockList.find((p) => p.id === value || p.sku === value);
        if (prod) {
          target.productId = prod.id;
          target.productName = prod.productName;
          target.sku = prod.sku;
          target.rate = prod.sellingPrice || 0;
          const currentQty = Math.max(1, Number(target.quantity) || 1);
          target.amount = currentQty * (prod.sellingPrice || 0);
        }
      } else if (field === 'quantity') {
        const qty = value === '' ? '' : Math.max(1, Number(value) || 1);
        target.quantity = qty;
        const currentRate = Math.max(0, Number(target.rate) || 0);
        target.amount = (Number(qty) || 0) * currentRate;
      } else if (field === 'rate') {
        const r = value === '' ? '' : Math.max(0, Number(value) || 0);
        target.rate = r;
        const currentQty = Math.max(1, Number(target.quantity) || 1);
        target.amount = currentQty * (Number(r) || 0);
      }

      updated[index] = target;
      return updated;
    });
  };

  // Add another product line
  const handleAddLine = () => {
    const existingIds = new Set(items.map((i) => i.productId));
    const nextProduct = stockList.find((p) => !existingIds.has(p.id)) || stockList[0];

    setItems((prev) => [
      ...prev,
      {
        tempId: `line-${Date.now()}-${Math.random()}`,
        productId: nextProduct ? nextProduct.id : '',
        productName: nextProduct ? nextProduct.productName : '',
        sku: nextProduct ? nextProduct.sku : '',
        quantity: 1,
        rate: nextProduct ? nextProduct.sellingPrice : 0,
        amount: nextProduct ? nextProduct.sellingPrice : 0,
      },
    ]);
  };

  // Remove a line item
  const handleRemoveLine = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Calculations
  const subtotal = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const discountNum = Math.max(0, Number(discount) || 0);
  const taxableAmount = Math.max(0, subtotal - discountNum);
  const vat = Math.round(taxableAmount * 0.05); // 5% VAT
  const netTotal = taxableAmount + vat;

  // Paid and Due
  const effectivePaid = amountPaidInput === '' ? netTotal : Math.max(0, Number(amountPaidInput) || 0);
  const dueAmount = Math.max(0, netTotal - effectivePaid);
  const totalUnits = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  // Print Receipt
  const handlePrintReceipt = () => {
    window.print();
  };

  // Save Sale Handler
  const handleSaveSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      alert('Please enter a customer name.');
      return;
    }
    const validItems = items.filter((it) => it.productName.trim());
    if (validItems.length === 0) {
      alert('Please select at least one product.');
      return;
    }

    setIsSubmitting(true);

    const saleLines: SaleLineItem[] = validItems.map((it) => ({
      id: `sli-${Date.now()}-${Math.random()}`,
      productId: it.productId,
      productName: it.productName,
      sku: it.sku,
      quantity: Math.max(1, Number(it.quantity) || 1),
      rate: Math.max(0, Number(it.rate) || 0),
      amount: Math.max(0, Number(it.amount) || 0),
    }));

    const saved = saveSale({
      receiptNumber,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      productId: saleLines[0]?.productId || '',
      productName: saleLines.map((i) => i.productName).join(', '),
      sku: saleLines[0]?.sku || '',
      quantity: totalUnits,
      rate: subtotal,
      items: saleLines,
      discount: discountNum,
      subtotal,
      vat,
      netTotal,
      paidAmount: effectivePaid,
      dueAmount,
      paymentMethod,
      saleDate,
      saleTime,
    });

    // Refresh recent sales
    setRecentSales(getRecentSales());

    // Show toast
    setToastMessage(`Sale ${receiptNumber} recorded successfully!`);
    setTimeout(() => setToastMessage(null), 4000);

    // Refresh available stock
    fetchCombinedStock().then(setStockList);

    // Reset with new receipt number
    setReceiptNumber(generateReceiptNumber());
    setAmountPaidInput('');
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6 pb-14 font-sans antialiased text-[#111827]">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-6 z-50 p-3.5 bg-[#10B981] text-white text-xs font-semibold rounded-lg shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <Check className="w-4 h-4 stroke-[3]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
            Sales Point-of-Sale (POS)
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Instant walk-in sales entry, live thermal receipt preview, and cash register settlement
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setLocation('/orders')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] shadow-2xs cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Orders Queue</span>
          </button>
          <button
            onClick={() => setLocation('/add-order')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2]" />
            <span>+ Add Order</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* TWO COLUMN LAYOUT: LEFT (Sale Form) | RIGHT (Live Receipt)      */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================ */}
        {/* LEFT COLUMN: Sale Form Card (7 Cols)                        */}
        {/* ============================================================ */}
        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl shadow-2xs p-5 sm:p-6 space-y-5">
          {/* Form Header */}
          <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-[#111827] tracking-tight">
                Sale information
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Record a walk-in sale, choose how the customer paid, and the totals will calculate automatically.
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded bg-[#F8FAFC] border border-[#E5E7EB] text-[#10B981]">
              {receiptNumber}
            </span>
          </div>

          <form onSubmit={handleSaveSale} className="space-y-5">
            {/* SECTION 1: Customer details */}
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                <User className="w-4 h-4 text-[#10B981] stroke-[2]" />
                <span>Customer details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#6B7280]">
                    Customer name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer name"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#6B7280]">
                    Phone number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6B7280]">
                  Address
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Customer address"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 2: Product and price (Multi-Product Table) */}
            <div className="space-y-3 pt-3 border-t border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                  <Package className="w-4 h-4 text-[#10B981] stroke-[2]" />
                  <span>Product and price</span>
                </div>
                <span className="text-[11px] text-[#6B7280]">
                  {items.length} product line{items.length !== 1 ? 's' : ''}
                </span>
              </div>

              {/* Table with columns: NO. | PRODUCT | QUANTITY | RATE | AMOUNT | DELETE */}
              <div className="border border-[#E5E7EB] rounded-lg overflow-x-auto bg-white">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#6B7280] font-semibold text-[11px] tracking-wider select-none">
                      <th className="py-2.5 px-3 w-10 text-center">NO.</th>
                      <th className="py-2.5 px-3 min-w-[200px]">PRODUCT</th>
                      <th className="py-2.5 px-3 w-20 text-center">QUANTITY</th>
                      <th className="py-2.5 px-3 w-28 text-right">RATE</th>
                      <th className="py-2.5 px-3 w-28 text-right">AMOUNT</th>
                      <th className="py-2.5 px-2 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB]">
                    {items.map((line, idx) => (
                      <tr key={line.tempId} className="hover:bg-[#F9FAFB]/60 transition-colors">
                        {/* NO. */}
                        <td className="py-2.5 px-3 text-center text-[#9CA3AF] font-mono text-[11px]">
                          {idx + 1}
                        </td>

                        {/* PRODUCT Dropdown */}
                        <td className="py-2.5 px-3">
                          <select
                            value={line.productId}
                            onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                          >
                            <option value="">Select product from Stock</option>
                            {stockList.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.productName} ({item.sku}) — Avail: {item.quantity} — ৳{item.sellingPrice.toLocaleString()}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* QUANTITY */}
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min="1"
                            required
                            value={line.quantity}
                            onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                            className="w-full px-2 py-1.5 text-xs text-center bg-white border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] tabular-nums"
                          />
                        </td>

                        {/* RATE */}
                        <td className="py-2.5 px-3 text-right">
                          <div className="relative">
                            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-[#9CA3AF] font-medium">
                              ৳
                            </span>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              required
                              value={line.rate}
                              onChange={(e) => handleItemChange(idx, 'rate', e.target.value)}
                              className="w-full pl-5 pr-2 py-1.5 text-xs text-right bg-white border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] tabular-nums"
                            />
                          </div>
                        </td>

                        {/* AMOUNT */}
                        <td className="py-2.5 px-3 text-right font-bold text-[#111827] tabular-nums text-xs">
                          ৳{(Number(line.amount) || 0).toLocaleString()}
                        </td>

                        {/* DELETE (Trash Icon) */}
                        <td className="py-2.5 px-2 text-center">
                          {items.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => handleRemoveLine(idx)}
                              className="p-1 rounded text-[#9CA3AF] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                              title="Delete line"
                            >
                              <Trash2 className="w-3.5 h-3.5 stroke-[2]" />
                            </button>
                          ) : (
                            <span className="w-3.5 h-3.5 inline-block" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* "+ Add another product" link (mint green with plus icon) */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981] hover:text-[#059669] hover:underline cursor-pointer py-1"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>+ Add another product</span>
                </button>
              </div>

              {/* Discount Input */}
              <div className="pt-2">
                <label className="block text-[11px] font-semibold text-[#6B7280] mb-1">
                  Discount Amount (৳)
                </label>
                <div className="relative max-w-xs">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#9CA3AF] font-bold">
                    ৳
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder="0"
                    className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 3: Payment */}
            <div className="space-y-3 pt-3 border-t border-[#E5E7EB]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                <CreditCard className="w-4 h-4 text-[#10B981] stroke-[2]" />
                <span>Payment</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#6B7280]">
                    Payment method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                  >
                    <option value="Cash">Cash in Register</option>
                    <option value="bKash">bKash Merchant</option>
                    <option value="Nagad">Nagad Direct</option>
                    <option value="Card">Debit / Credit Card</option>
                    <option value="Credit">Customer Credit (Due)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#6B7280]">
                    Amount paid
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#9CA3AF] font-bold">
                      ৳
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={amountPaidInput}
                      onChange={(e) => setAmountPaidInput(e.target.value)}
                      placeholder={`Full net amount (৳${netTotal.toLocaleString()})`}
                      className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981] tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#6B7280]">
                    Sale date
                  </label>
                  <input
                    type="date"
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#6B7280]">
                    Sale time
                  </label>
                  <input
                    type="text"
                    value={saleTime}
                    onChange={(e) => setSaleTime(e.target.value)}
                    placeholder="e.g. 11:30 AM"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>
            </div>

            {/* Bottom-right Summary Box */}
            <div className="pt-3 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-xs text-[#6B7280] space-y-0.5">
                <div>Products: <strong className="text-[#111827]">{items.length} line(s) ({totalUnits} units)</strong></div>
                <div>Method: <strong className="text-[#111827]">{paymentMethod}</strong></div>
              </div>

              <div className="w-full sm:w-64 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-[#6B7280]">
                  <span>Subtotal:</span>
                  <span className="tabular-nums font-medium text-[#111827]">৳{subtotal.toLocaleString()}</span>
                </div>

                {discountNum > 0 && (
                  <div className="flex items-center justify-between text-[#DC2626]">
                    <span>Discount:</span>
                    <span className="tabular-nums font-medium">-৳{discountNum.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[#6B7280]">
                  <span>VAT (5%):</span>
                  <span className="tabular-nums font-medium text-[#111827]">৳{vat.toLocaleString()}</span>
                </div>

                <div className="pt-1.5 border-t border-[#E5E7EB] flex items-center justify-between">
                  <span className="font-bold text-[#111827]">Net total:</span>
                  <span className="text-base font-bold text-[#10B981] tabular-nums">
                    ৳{netTotal.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-0.5 text-[11px]">
                  <span className="text-[#6B7280]">Due:</span>
                  <span className={`tabular-nums font-bold ${dueAmount > 0 ? 'text-[#D97706]' : 'text-[#6B7280]'}`}>
                    ৳{dueAmount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Full-width Mint Green Save Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-98 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4 stroke-[3]" />
              )}
              <span>Save sale</span>
            </button>
          </form>
        </div>

        {/* ============================================================ */}
        {/* RIGHT COLUMN: Live Receipt Preview Card (5 Cols)            */}
        {/* ============================================================ */}
        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[#111827] tracking-tight">
                Latest receipt
              </h2>
              <p className="text-[11px] text-[#6B7280]">
                Live customer receipt preview
              </p>
            </div>

            <button
              type="button"
              onClick={handlePrintReceipt}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#E5E7EB] text-xs font-semibold text-[#111827] transition-colors cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 stroke-[2] text-[#10B981]" />
              <span>Print Receipt</span>
            </button>
          </div>

          {/* Thermal Receipt Visual Box */}
          <div
            ref={receiptPrintRef}
            className="p-5 rounded-lg bg-white border border-[#E5E7EB] text-xs font-mono shadow-xs space-y-3 print:border-none print:shadow-none"
          >
            {/* Store Brand Header */}
            <div className="text-center space-y-0.5 border-b border-dashed border-[#CBD5E1] pb-3">
              <h3 className="text-base font-bold text-[#111827] tracking-wider uppercase font-sans">
                Zahir Store
              </h3>
              <p className="text-[11px] text-[#6B7280] font-sans">
                Noakhali · Sonaimuri
              </p>
              <p className="text-[10px] text-[#9CA3AF]">
                Tel: +880 1711-223344 · SIYAM Enterprise
              </p>
            </div>

            {/* Receipt Meta */}
            <div className="flex items-center justify-between text-[11px] border-b border-dashed border-[#CBD5E1] pb-2 text-[#475569]">
              <span className="font-bold text-[#111827]">{receiptNumber}</span>
              <span>{saleDate} · {saleTime}</span>
            </div>

            {/* Customer Details */}
            <div className="text-[11px] space-y-0.5 border-b border-dashed border-[#CBD5E1] pb-2.5">
              <div className="font-bold text-[#111827]">
                Customer: {customerName || '--'}
              </div>
              <div className="text-[#6B7280] flex items-center gap-1">
                <span>Phone:</span>
                <span>{phone || '--'}</span>
              </div>
              {address && (
                <div className="text-[#6B7280] truncate">
                  Address: {address}
                </div>
              )}
            </div>

            {/* Multi-Line Items Table in Live Receipt */}
            <div className="space-y-1.5 border-b border-dashed border-[#CBD5E1] pb-3 text-[11px]">
              <div className="flex items-center justify-between text-[#9CA3AF] font-bold">
                <span className="w-1/2">PRODUCT</span>
                <span className="w-1/4 text-center">QTY × RATE</span>
                <span className="w-1/4 text-right">AMOUNT</span>
              </div>

              {items.map((line, idx) => (
                <div key={line.tempId || idx} className="flex items-start justify-between font-sans py-0.5">
                  <div className="w-1/2 truncate font-medium text-[#111827]" title={line.productName}>
                    {line.productName || 'Select a product'}
                  </div>
                  <div className="w-1/4 text-center tabular-nums text-[#6B7280]">
                    {Number(line.quantity) || 1} × ৳{(Number(line.rate) || 0).toLocaleString()}
                  </div>
                  <div className="w-1/4 text-right font-bold tabular-nums text-[#111827]">
                    ৳{(Number(line.amount) || 0).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-1 text-[11px] pt-1 border-b border-dashed border-[#CBD5E1] pb-3">
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Subtotal:</span>
                <span className="tabular-nums font-medium text-[#111827]">৳{subtotal.toLocaleString()}</span>
              </div>

              {discountNum > 0 && (
                <div className="flex items-center justify-between text-[#DC2626]">
                  <span>Discount:</span>
                  <span className="tabular-nums font-medium">-৳{discountNum.toLocaleString()}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-[#6B7280]">
                <span>VAT (5%):</span>
                <span className="tabular-nums font-medium text-[#111827]">৳{vat.toLocaleString()}</span>
              </div>

              <div className="flex items-center justify-between pt-1 font-bold text-sm text-[#111827]">
                <span>Net Total:</span>
                <span className="text-[#10B981] tabular-nums font-sans">
                  ৳{netTotal.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Payment & Due Line */}
            <div className="pt-1 text-[11px] font-sans flex items-center justify-between bg-[#F8FAFC] p-2 rounded border border-[#E5E7EB]">
              <span className="font-semibold text-[#111827]">{paymentMethod}</span>
              <div className="text-right space-x-2">
                <span className="text-[#10B981] font-semibold tabular-nums">
                  Paid ৳{effectivePaid.toLocaleString()}
                </span>
                {dueAmount > 0 ? (
                  <span className="text-[#D97706] font-semibold tabular-nums">
                    · Due ৳{dueAmount.toLocaleString()}
                  </span>
                ) : (
                  <span className="text-[#6B7280] tabular-nums">
                    · Due ৳0
                  </span>
                )}
              </div>
            </div>

            {/* Footer note */}
            <div className="text-center text-[10px] text-[#9CA3AF] pt-2">
              <p>*** THANK YOU FOR SHOPPING WITH US ***</p>
              <p className="font-mono text-[9px] mt-0.5 tracking-widest">{receiptNumber}</p>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* BOTTOM: Recent Sales Table (Full Width)                         */}
      {/* ============================================================== */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#111827] tracking-tight">
              Recent Sales
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Live ledger of cashier invoices generated at this counter
            </p>
          </div>

          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
            {recentSales.length} Transactions
          </span>
        </div>

        {recentSales.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#6B7280]">
            No sales recorded yet. Use the form above to post your first sale.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#6B7280] font-semibold">
                <tr>
                  <th className="py-3 px-4">RECEIPT</th>
                  <th className="py-3 px-4">CUSTOMER</th>
                  <th className="py-3 px-4">PRODUCT</th>
                  <th className="py-3 px-4">DATE</th>
                  <th className="py-3 px-4 text-center">PAYMENT</th>
                  <th className="py-3 px-4 text-right">NET</th>
                  <th className="py-3 px-4 text-right">DUE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {recentSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-[#111827]">
                      {sale.receiptNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#111827]">{sale.customerName}</div>
                      <div className="text-[11px] text-[#6B7280]">{sale.phone}</div>
                    </td>
                    <td className="py-3 px-4">
                      {sale.items && sale.items.length > 0 ? (
                        <div>
                          <div className="font-medium text-[#111827]">
                            {sale.items
                              .map((it) => `${it.productName.split(' ')[0]} × ${it.quantity}`)
                              .join(', ')}
                          </div>
                          <div className="text-[11px] text-[#6B7280]">
                            {sale.items.length} product{sale.items.length > 1 ? 's' : ''} ({sale.items.reduce((acc, it) => acc + it.quantity, 0)} units)
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="font-medium text-[#111827]">{sale.productName}</div>
                          <div className="text-[11px] text-[#6B7280]">
                            {sale.quantity} × ৳{(sale.rate || 0).toLocaleString()}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#6B7280]">
                      <div>{sale.saleDate}</div>
                      <div className="text-[10px] text-[#9CA3AF]">{sale.saleTime}</div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#E5E7EB] text-[#111827]">
                        {sale.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#10B981] tabular-nums">
                      ৳{sale.netTotal.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {sale.dueAmount > 0 ? (
                        <span className="font-bold text-[#D97706]">৳{sale.dueAmount.toLocaleString()}</span>
                      ) : (
                        <span className="text-[#9CA3AF]">৳0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
