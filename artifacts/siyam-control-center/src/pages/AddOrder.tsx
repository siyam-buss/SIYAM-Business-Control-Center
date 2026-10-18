import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { fetchCombinedStock, StockItem } from '@/lib/stock-service';
import {
  saveOrder,
  generateOrderNumber,
  OrderLineItem,
} from '@/lib/sales-order-service';
import {
  ShoppingBag,
  ArrowLeft,
  Plus,
  Trash2,
  Truck,
  Check,
  Calendar,
  Clock,
  User,
  MapPin,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

export function AddOrder() {
  const [, setLocation] = useLocation();

  // Stock catalog
  const [stockList, setStockList] = useState<StockItem[]>([]);

  // Order Information
  const [orderNumber] = useState(generateOrderNumber());
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [orderTime, setOrderTime] = useState(() => {
    const d = new Date();
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  // Sold products (multi-line items)
  const [items, setItems] = useState<
    Array<{
      tempId: string;
      productId: string;
      productName: string;
      sku: string;
      quantity: number;
      rate: number;
      amount: number;
    }>
  >([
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

  // Fulfillment
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [deliveryCharge, setDeliveryCharge] = useState<number | string>(0);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load stock catalog
  useEffect(() => {
    fetchCombinedStock().then((products) => {
      setStockList(products);
      if (products.length > 0) {
        setItems([
          {
            tempId: 'line-1',
            productId: products[0].id,
            productName: products[0].productName,
            sku: products[0].sku,
            quantity: 1,
            rate: products[0].sellingPrice,
            amount: products[0].sellingPrice,
          },
        ]);
      }
    });
  }, []);

  // Update line item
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
          target.rate = prod.sellingPrice;
          target.amount = (target.quantity || 1) * prod.sellingPrice;
        }
      } else if (field === 'quantity') {
        const qty = Math.max(1, Number(value) || 1);
        target.quantity = qty;
        target.amount = qty * target.rate;
      } else if (field === 'rate') {
        const r = Math.max(0, Number(value) || 0);
        target.rate = r;
        target.amount = (target.quantity || 1) * r;
      }

      updated[index] = target;
      return updated;
    });
  };

  // Add line item
  const handleAddLine = () => {
    const first = stockList[0];
    setItems((prev) => [
      ...prev,
      {
        tempId: `line-${Date.now()}-${Math.random()}`,
        productId: first ? first.id : '',
        productName: first ? first.productName : '',
        sku: first ? first.sku : '',
        quantity: 1,
        rate: first ? first.sellingPrice : 0,
        amount: first ? first.sellingPrice : 0,
      },
    ]);
  };

  // Remove line item
  const handleRemoveLine = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Calculations
  const subtotal = items.reduce((sum, item) => sum + (item.amount || 0), 0);
  const deliveryChargeNum = fulfillment === 'delivery' ? Math.max(0, Number(deliveryCharge) || 0) : 0;
  const totalPayable = subtotal + deliveryChargeNum;

  // Handle Form Submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!customerName.trim()) {
      setErrorMessage('Please enter customer name.');
      return;
    }
    if (!address.trim()) {
      setErrorMessage('Please enter delivery address.');
      return;
    }
    if (items.some((i) => !i.productId || i.quantity <= 0)) {
      setErrorMessage('Please verify all line items have a selected product and quantity.');
      return;
    }

    setIsLoading(true);

    try {
      const orderItems: OrderLineItem[] = items.map((it, idx) => ({
        id: `ord-item-${Date.now()}-${idx}`,
        productId: it.productId,
        productName: it.productName,
        sku: it.sku,
        quantity: it.quantity,
        rate: it.rate,
        amount: it.amount,
      }));

      saveOrder({
        orderNumber,
        customerName: customerName.trim(),
        address: address.trim(),
        date: orderDate,
        time: orderTime,
        items: orderItems,
        fulfillment,
        fulfillmentLabel:
          fulfillment === 'delivery'
            ? 'We will deliver by vehicle'
            : 'Customer will take it in cash from the shop',
        deliveryCharge: deliveryChargeNum,
        subtotal,
        totalPayable,
        status: fulfillment === 'delivery' ? 'Out for Delivery' : 'Completed',
      });

      // Navigate to orders list
      setTimeout(() => {
        setLocation('/orders');
      }, 500);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to save order. Please check inputs.');
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-14 font-sans antialiased text-[#111827]">
      {/* Back button */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setLocation('/orders')}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#111827] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2]" />
          <span>Back to orders</span>
        </button>

        <span className="text-xs text-[#9CA3AF]">
          Zahir Store · Sales Order Register
        </span>
      </div>

      {/* Main Card */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-2xs overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#E5E7EB]">
          <h1 className="text-lg font-bold text-[#111827] tracking-tight">
            Add Order
          </h1>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Create a detailed sale entry for your customer
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="m-5 mb-0 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
          {/* ========================================================== */}
          {/* SECTION 1: Order information                               */}
          {/* ========================================================== */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <User className="w-4 h-4 text-[#10B981] stroke-[2]" />
              <span>Order information</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Order Number */}
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6B7280]">
                  Order number
                </label>
                <input
                  type="text"
                  readOnly
                  value={orderNumber}
                  className="w-full px-3 py-2 text-xs font-mono font-bold bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-[#10B981] cursor-not-allowed select-all"
                />
              </div>

              {/* Customer Name */}
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6B7280]">
                  Customer name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Al-Haj Shamsul Huda"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                />
              </div>
            </div>

            {/* Address */}
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#6B7280]">
                Customer address <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Chowmuhani Bus Stand Road, Noakhali"
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                />
              </div>
            </div>

            {/* Date and Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6B7280]">
                  Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6B7280]">
                  Time
                </label>
                <input
                  type="text"
                  value={orderTime}
                  onChange={(e) => setOrderTime(e.target.value)}
                  placeholder="e.g. 11:30 AM"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                />
              </div>
            </div>
          </div>

          {/* ========================================================== */}
          {/* SECTION 2: Sold products (Multi-Line Table)                */}
          {/* ========================================================== */}
          <div className="space-y-3 pt-4 border-t border-[#E5E7EB]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                <ShoppingBag className="w-4 h-4 text-[#10B981] stroke-[2]" />
                <span>Sold products</span>
              </div>
              <span className="text-[11px] text-[#6B7280]">
                {items.length} line item(s)
              </span>
            </div>

            <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#6B7280] font-semibold">
                  <tr>
                    <th className="py-2.5 px-3 w-12 text-center">#</th>
                    <th className="py-2.5 px-3 min-w-[220px]">Product</th>
                    <th className="py-2.5 px-3 w-24 text-right">Quantity</th>
                    <th className="py-2.5 px-3 w-32 text-right">Rate (৳)</th>
                    <th className="py-2.5 px-3 w-32 text-right">Amount (৳)</th>
                    <th className="py-2.5 px-3 w-10 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7EB]">
                  {items.map((item, idx) => (
                    <tr key={item.tempId} className="hover:bg-[#F8FAFC] transition-colors">
                      {/* Line Number */}
                      <td className="py-2.5 px-3 text-center text-[#9CA3AF] font-bold">
                        {idx + 1}
                      </td>

                      {/* Product dropdown */}
                      <td className="py-2 px-3">
                        <select
                          value={item.productId}
                          onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981]"
                        >
                          {stockList.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.productName} ({p.sku}) — Stock: {p.quantity}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Quantity */}
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="1"
                          required
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          className="w-full px-2 py-1.5 text-xs text-right bg-white border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981] tabular-nums"
                        />
                      </td>

                      {/* Rate */}
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          required
                          value={item.rate}
                          onChange={(e) => handleItemChange(idx, 'rate', e.target.value)}
                          className="w-full px-2 py-1.5 text-xs text-right bg-white border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981] tabular-nums"
                        />
                      </td>

                      {/* Amount (Auto Calculated) */}
                      <td className="py-2.5 px-3 text-right font-bold text-[#111827] tabular-nums">
                        ৳{item.amount.toLocaleString()}
                      </td>

                      {/* Remove Line */}
                      <td className="py-2 px-2 text-center">
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(idx)}
                            className="p-1 rounded text-[#9CA3AF] hover:text-[#DC2626] transition-colors"
                            title="Remove row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* + Add another product link */}
            <div className="pt-1">
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10B981] hover:text-[#059669] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2]" />
                <span>+ Add another product</span>
              </button>
            </div>
          </div>

          {/* ========================================================== */}
          {/* SECTION 3: Customer receives order                         */}
          {/* ========================================================== */}
          <div className="space-y-4 pt-4 border-t border-[#E5E7EB]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <Truck className="w-4 h-4 text-[#10B981] stroke-[2]" />
              <span>Customer receives order</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#6B7280]">
                  Fulfillment method
                </label>
                <select
                  value={fulfillment}
                  onChange={(e) => {
                    const next = e.target.value as 'pickup' | 'delivery';
                    setFulfillment(next);
                    if (next === 'delivery' && Number(deliveryCharge) === 0) {
                      setDeliveryCharge(350);
                    }
                  }}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                >
                  <option value="pickup">Customer will take it in cash from the shop</option>
                  <option value="delivery">We will deliver by vehicle</option>
                </select>
              </div>

              {/* Delivery Charge (Conditional) */}
              {fulfillment === 'delivery' && (
                <div className="space-y-1 animate-in fade-in zoom-in-95 duration-150">
                  <label className="block text-[11px] font-semibold text-[#6B7280]">
                    Delivery charge (৳)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#9CA3AF] font-bold">
                      ৳
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={deliveryCharge}
                      onChange={(e) => setDeliveryCharge(e.target.value)}
                      placeholder="0"
                      className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] tabular-nums"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ========================================================== */}
          {/* BOTTOM-RIGHT SUMMARY & ACTIONS                             */}
          {/* ========================================================== */}
          <div className="pt-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row items-end justify-between gap-4">
            <div className="text-xs text-[#6B7280] space-y-0.5">
              <div>Total items: <strong className="text-[#111827]">{items.reduce((s, i) => s + (Number(i.quantity) || 0), 0)} unit(s)</strong></div>
              <div>Mode: <strong className="text-[#111827]">{fulfillment === 'delivery' ? 'Dispatched Fleet Delivery' : 'Direct Shop Pickup'}</strong></div>
            </div>

            <div className="w-full sm:w-64 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#6B7280]">
                <span>Subtotal:</span>
                <span className="tabular-nums font-semibold text-[#111827]">
                  ৳{subtotal.toLocaleString()}
                </span>
              </div>

              {fulfillment === 'delivery' && (
                <div className="flex items-center justify-between text-[#3B82F6]">
                  <span>Delivery charge:</span>
                  <span className="tabular-nums font-semibold">
                    ৳{deliveryChargeNum.toLocaleString()}
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-between">
                <span className="font-bold text-sm text-[#111827]">Total payable:</span>
                <span className="text-lg font-bold text-[#10B981] tabular-nums">
                  ৳{totalPayable.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setLocation('/orders')}
              className="px-4 py-2 rounded-lg bg-white border border-[#E5E7EB] hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-98"
            >
              {isLoading ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-4 h-4 stroke-[3]" />
              )}
              <span>Save order</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
