import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { OrderRecord, getOrders } from '@/lib/sales-order-service';
import {
  ShoppingBag,
  Plus,
  Truck,
  Calendar,
  Search,
  Download,
  CheckCircle,
  Clock,
  ArrowUpDown,
} from 'lucide-react';

export function OrdersList() {
  const [, setLocation] = useLocation();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'DELIVERY' | 'PICKUP'>('ALL');

  useEffect(() => {
    setOrders(getOrders());
  }, []);

  const totalOrders = orders.length;
  const totalSales = orders.reduce((sum, ord) => sum + ord.totalPayable, 0);
  const deliveryOrdersCount = orders.filter((o) => o.fulfillment === 'delivery').length;

  const filteredOrders = orders.filter((ord) => {
    const matchesSearch =
      ord.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      ord.customerName.toLowerCase().includes(search.toLowerCase()) ||
      ord.address.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (filterType === 'DELIVERY') return ord.fulfillment === 'delivery';
    if (filterType === 'PICKUP') return ord.fulfillment === 'pickup';
    return true;
  });

  const handleExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        'OrderNumber,Customer,DateTime,ItemsCount,Fulfillment,Total',
        ...orders.map(
          (o) =>
            `${o.orderNumber},"${o.customerName}","${o.date} ${o.time}",${o.items.length},"${o.fulfillment}",${o.totalPayable}`
        ),
      ].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `orders_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4 pb-14 font-sans antialiased text-[#111827]">
      {/* ============================================================== */}
      {/* HEADER: Orders + Subtitle + "+ New order" mint green button    */}
      {/* ============================================================== */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
              Orders
            </h1>
            <p className="text-xs text-[#6B7280] mt-0.5">
              View every sale with its customer, products and delivery details
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] hover:bg-[#F8FAFC] text-xs font-semibold text-[#475569] shadow-2xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
            <button
              onClick={() => setLocation('/add-order')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold transition-colors shadow-xs cursor-pointer active:scale-98"
            >
              <Plus className="w-4 h-4 stroke-[2]" />
              <span>+ New order</span>
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/* SUMMARY ROW: 3 KPI Cards                                    */}
        {/* ============================================================ */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-4 pt-4 border-t border-[#E5E7EB]">
          {/* Card 1: Total orders */}
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-[#6B7280]">Total orders</span>
              <div className="text-xl font-bold text-[#111827] tabular-nums mt-0.5">
                {totalOrders > 0 ? `${totalOrders} orders` : '--'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center text-[#10B981]">
              <ShoppingBag className="w-4 h-4 stroke-[2]" />
            </div>
          </div>

          {/* Card 2: Total sales */}
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-[#6B7280]">Total sales</span>
              <div className="text-xl font-bold text-[#10B981] tabular-nums mt-0.5">
                {totalSales > 0 ? `৳${totalSales.toLocaleString()}` : '--'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] flex items-center justify-center text-[#10B981]">
              <span className="text-sm font-bold">৳</span>
            </div>
          </div>

          {/* Card 3: Delivery orders */}
          <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-[#6B7280]">Delivery orders</span>
              <div className="text-xl font-bold text-[#111827] tabular-nums mt-0.5">
                {deliveryOrdersCount > 0 ? `${deliveryOrdersCount} dispatched` : '--'}
              </div>
            </div>
            <div className="w-9 h-9 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center text-[#3B82F6]">
              <Truck className="w-4 h-4 stroke-[2]" />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-3 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order number or customer..."
            className="w-full pl-9 pr-3 py-1.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] focus:outline-none focus:border-[#10B981] focus:bg-white placeholder:text-[#9CA3AF]"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          {[
            { id: 'ALL', label: 'All Orders' },
            { id: 'DELIVERY', label: 'Delivery' },
            { id: 'PICKUP', label: 'Store Pickup' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                filterType === tab.id
                  ? 'bg-[#10B981] text-white shadow-xs'
                  : 'bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#475569] border border-[#E5E7EB]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ============================================================== */}
      {/* TABLE: All orders                                              */}
      {/* ============================================================== */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E5E7EB] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#111827] tracking-tight">
            All orders
          </h2>
          <span className="text-xs text-[#6B7280]">
            Showing {filteredOrders.length} order(s)
          </span>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="py-14 px-4 text-center">
            <ShoppingBag className="w-10 h-10 text-[#9CA3AF] mx-auto mb-2 stroke-[1.5]" />
            <h3 className="text-sm font-semibold text-[#111827]">No orders found</h3>
            <p className="text-xs text-[#6B7280] mt-1 max-w-sm mx-auto">
              There are no orders matching your query. Record a new sale to see it listed here.
            </p>
            <button
              onClick={() => setLocation('/add-order')}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#10B981] text-white text-xs font-bold shadow-xs hover:bg-[#059669] cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create First Order
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#6B7280] font-semibold">
                <tr>
                  <th className="py-3.5 px-4">ORDER NUMBER</th>
                  <th className="py-3.5 px-4">CUSTOMER</th>
                  <th className="py-3.5 px-4">DATE & TIME</th>
                  <th className="py-3.5 px-4">ITEMS</th>
                  <th className="py-3.5 px-4 text-center">DELIVERY</th>
                  <th className="py-3.5 px-4 text-right">TOTAL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#F8FAFC] transition-colors">
                    {/* ORDER NUMBER */}
                    <td className="py-3.5 px-4 font-mono font-medium text-[#111827]">
                      {ord.orderNumber}
                    </td>

                    {/* CUSTOMER */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#111827]">{ord.customerName}</div>
                      <div className="text-[11px] text-[#6B7280] truncate max-w-xs">{ord.address}</div>
                    </td>

                    {/* DATE & TIME */}
                    <td className="py-3.5 px-4 text-[#475569]">
                      <div>{ord.date}</div>
                      <div className="text-[10px] text-[#9CA3AF]">{ord.time}</div>
                    </td>

                    {/* ITEMS */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#111827]">
                        {ord.items.length} item(s)
                      </div>
                      <div className="text-[11px] text-[#6B7280] truncate max-w-xs">
                        {ord.items.map((i) => `${i.productName} (${i.quantity}x)`).join(', ')}
                      </div>
                    </td>

                    {/* DELIVERY BADGE */}
                    <td className="py-3.5 px-4 text-center">
                      {ord.fulfillment === 'delivery' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] font-semibold text-[11px]">
                          <Truck className="w-3.5 h-3.5" />
                          <span>Delivery</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] font-semibold text-[11px]">
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Pickup</span>
                        </span>
                      )}
                    </td>

                    {/* TOTAL */}
                    <td className="py-3.5 px-4 text-right font-bold text-[#10B981] tabular-nums text-sm">
                      ৳{ord.totalPayable.toLocaleString()}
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
