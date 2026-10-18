import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { fetchCombinedStock, StockItem } from '@/lib/stock-service';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  Download,
  AlertTriangle,
  ArrowUpDown,
  RefreshCw,
  PackageCheck,
  PackageX,
  ExternalLink,
} from 'lucide-react';

export function StockList() {
  const [, setLocation] = useLocation();
  const [stock, setStock] = useState<StockItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  const loadStock = async () => {
    setIsLoading(true);
    try {
      const items = await fetchCombinedStock();
      setStock(items);
    } catch (e) {
      console.error('Failed to load stock list', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStock();
  }, []);

  const filteredItems = stock.filter((item) => {
    const matchesSearch =
      item.sku.toLowerCase().includes(search.toLowerCase()) ||
      item.productName.toLowerCase().includes(search.toLowerCase()) ||
      item.supplier.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === 'IN_STOCK') return item.quantity >= 10;
    if (statusFilter === 'LOW_STOCK') return item.quantity > 0 && item.quantity < 10;
    if (statusFilter === 'OUT_OF_STOCK') return item.quantity <= 0;
    return true;
  });

  const totalQuantity = stock.reduce((sum, item) => sum + item.quantity, 0);
  const totalValuation = stock.reduce((sum, item) => sum + item.quantity * item.sellingPrice, 0);
  const lowStockCount = stock.filter((i) => i.quantity > 0 && i.quantity < 10).length;

  const handleExport = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['SKU,Product,Quantity,PurchasePrice,SellingPrice,Supplier', ...stock.map((i) => `${i.sku},"${i.productName}",${i.quantity},${i.purchasePrice},${i.sellingPrice},"${i.supplier}"`)].join(
        '\n'
      );
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `stock_inventory_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4 pb-12 font-sans antialiased text-[#111827]">
      {/* Top Header */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111827]">
                Stock Inventory
              </h1>
              <span className="text-[11px] font-semibold text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 rounded-full">
                {stock.length} SKUs Listed
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Live physical inventory, warehouse counts, cost basis and selling rates
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#E5E7EB] hover:bg-[#F8FAFC] text-[#374151] text-xs font-medium transition-colors shadow-2xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#6B7280]" />
              <span>Export</span>
            </button>

            <button
              onClick={() => setLocation('/add-stock')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer active:scale-98"
            >
              <Plus className="w-4 h-4 stroke-[2]" />
              <span>+ Add stock</span>
            </button>
          </div>
        </div>

        {/* 3 Metric Mini Stat Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-[#E5E7EB]">
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6B7280] block">Total SKUs in Catalog</span>
            <span className="text-lg font-bold text-[#111827] tabular-nums mt-0.5 block">
              {stock.length > 0 ? stock.length : '--'}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6B7280] block">Total Units on Hand</span>
            <span className="text-lg font-bold text-[#111827] tabular-nums mt-0.5 block">
              {stock.length > 0 ? `${totalQuantity.toLocaleString()} Units` : '--'}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E5E7EB]">
            <span className="text-[11px] font-medium text-[#6B7280] block">Total Valuation (Selling Price)</span>
            <span className="text-lg font-bold text-[#10B981] tabular-nums mt-0.5 block">
              {stock.length > 0 ? `৳${totalValuation.toLocaleString()}` : '--'}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-3 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none stroke-[1.5]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by SKU, product name, or supplier..."
            className="w-full pl-9 pr-3 py-1.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] focus:outline-none focus:border-[#10B981] focus:bg-white placeholder:text-[#9CA3AF]"
          />
        </div>

        {/* Filter Segmented Controls */}
        <div className="flex items-center gap-1 w-full sm:w-auto overflow-x-auto">
          {[
            { id: 'ALL', label: 'All Items' },
            { id: 'IN_STOCK', label: 'In Stock' },
            { id: 'LOW_STOCK', label: 'Low Stock (<10)' },
            { id: 'OUT_OF_STOCK', label: 'Out of Stock' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-[#10B981] text-white shadow-xs font-semibold'
                  : 'bg-[#F8FAFC] hover:bg-[#F1F5F9] text-[#475569] border border-[#E5E7EB]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stock Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-2xs overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-[#F3F4F6] flex items-center justify-center mx-auto mb-3 text-[#9CA3AF]">
              <Boxes className="w-6 h-6 stroke-[1.5]" />
            </div>
            <h3 className="text-base font-semibold text-[#111827]">No stock added</h3>
            <p className="text-xs text-[#6B7280] mt-1 max-w-sm mx-auto">
              {search
                ? `No stock items matching "${search}". Try clearing your search query.`
                : 'Your warehouse catalog is currently empty. Record your initial stock items to begin inventory management.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#E5E7EB] text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
                >
                  Clear search
                </button>
              )}
              <button
                onClick={() => setLocation('/add-stock')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add stock</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#6B7280] font-semibold">
                <tr>
                  <th className="py-3.5 px-4">SKU</th>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4 text-right">Quantity</th>
                  <th className="py-3.5 px-4 text-right">Purchase Price</th>
                  <th className="py-3.5 px-4 text-right">Selling Price</th>
                  <th className="py-3.5 px-4">Supplier</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-4 font-mono font-medium text-[#111827]">
                      {item.sku}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#111827]">{item.productName}</div>
                      <div className="text-[11px] text-[#6B7280]">{item.category || 'General SKU'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold tabular-nums text-[#111827]">
                      {item.quantity}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-[#6B7280]">
                      ৳{item.purchasePrice.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-bold text-[#10B981]">
                      ৳{item.sellingPrice.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569]">
                      {item.supplier}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          item.status === 'In Stock'
                            ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                            : item.status === 'Low Stock'
                            ? 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]'
                            : 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer */}
        {filteredItems.length > 0 && (
          <div className="p-3 bg-[#F8FAFC] border-t border-[#E5E7EB] flex items-center justify-between text-xs text-[#6B7280]">
            <span>Showing {filteredItems.length} of {stock.length} total entries</span>
            <span>SIYAM Multi-Warehouse System</span>
          </div>
        )}
      </div>
    </div>
  );
}
