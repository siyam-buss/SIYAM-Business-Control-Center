import React, { useState, useEffect } from 'react';
import {
  Download,
  AlertCircle,
  Users,
  CheckCircle2,
  DollarSign,
  Search,
  Check,
  Receipt,
  FileSpreadsheet,
} from 'lucide-react';
import {
  DueRecord,
  getDueRecords,
  getTotalCollected,
  collectDue,
  exportDueReportCSV,
} from '@/lib/customer-due-service';

export function DueManagement() {
  const [dues, setDues] = useState<DueRecord[]>([]);
  const [totalCollected, setTotalCollected] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Per-row collect input amounts: { [dueId]: string }
  const [collectInputs, setCollectInputs] = useState<Record<string, string>>({});
  
  // Feedback Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadData = () => {
    const list = getDueRecords();
    const collected = getTotalCollected();
    setDues(list);
    setTotalCollected(collected);

    // Initialize inputs with the current due amount
    const initialInputs: Record<string, string> = {};
    list.forEach((d) => {
      initialInputs[d.id] = d.dueAmount.toString();
    });
    setCollectInputs(initialInputs);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter dues by search
  const filteredDues = dues.filter((d) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      d.customerName.toLowerCase().includes(q) ||
      d.phone.includes(q) ||
      d.receiptNumber.toLowerCase().includes(q) ||
      d.address.toLowerCase().includes(q)
    );
  });

  // KPI Calculations
  const totalOutstandingDue = dues.reduce((sum, d) => sum + (d.dueAmount || 0), 0);
  const uniqueCustomersWithDueCount = new Set(dues.map((d) => d.phone.trim() || d.customerName.trim())).size;

  // Handle Collection Action
  const handleCollect = (due: DueRecord) => {
    const inputValue = collectInputs[due.id];
    const amount = Number(inputValue);

    if (!amount || amount <= 0) {
      setToastMessage('Please enter a valid collection amount.');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    const result = collectDue(due.id, amount);
    if (result.success) {
      setToastMessage(`Collected ৳${amount.toLocaleString()} from ${due.customerName}!`);
      loadData();
    } else {
      setToastMessage(result.message);
    }
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleInputChange = (dueId: string, val: string) => {
    setCollectInputs((prev) => ({
      ...prev,
      [dueId]: val,
    }));
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-10">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 bg-[#111827] text-white px-4 py-2.5 rounded-lg shadow-lg border border-[#374151] animate-in fade-in slide-in-from-top-2 text-xs">
          <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 sm:p-5 rounded-lg border border-[#E5E7EB]">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
            Due Management
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Track outstanding customer balances and collect due payments
          </p>
        </div>

        {/* Due Report CSV Button (White with download icon) */}
        <button
          onClick={exportDueReportCSV}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-white hover:bg-[#F9FAFB] text-[#374151] border border-[#E5E7EB] text-xs font-semibold tracking-wide transition-colors cursor-pointer shrink-0 shadow-none"
        >
          <Download className="w-4 h-4 text-[#6B7280]" />
          <span>Due Report</span>
        </button>
      </div>

      {/* SUMMARY KPI CARDS (3 Cards Row) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Outstanding due (AMBER color, NOT mint) */}
        <div className="bg-white rounded-lg border border-[#E5E7EB] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
              Outstanding due
            </span>
            <div className="w-7 h-7 rounded-md bg-[#FFFBEB] text-[#D97706] flex items-center justify-center">
              <AlertCircle className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#D97706] tracking-tight">
              {totalOutstandingDue > 0 ? `৳${totalOutstandingDue.toLocaleString()}` : '--'}
            </span>
            <span className="text-[11px] text-[#9CA3AF] block mt-0.5">
              Receivable from sales
            </span>
          </div>
        </div>

        {/* Customers with due */}
        <div className="bg-white rounded-lg border border-[#E5E7EB] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
              Customers with due
            </span>
            <div className="w-7 h-7 rounded-md bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center">
              <Users className="w-3.5 h-3.5 stroke-[2]" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#111827] tracking-tight">
              {uniqueCustomersWithDueCount > 0 ? uniqueCustomersWithDueCount : '--'}
            </span>
            <span className="text-[11px] text-[#9CA3AF] block mt-0.5">
              Parties with open balances
            </span>
          </div>
        </div>

        {/* Total collected (mint green) */}
        <div className="bg-white rounded-lg border border-[#E5E7EB] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
              Total collected
            </span>
            <div className="w-7 h-7 rounded-md bg-[#ECFDF5] text-[#10B981] flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#10B981] tracking-tight">
              {totalCollected > 0 ? `৳${totalCollected.toLocaleString()}` : '--'}
            </span>
            <span className="text-[11px] text-[#9CA3AF] block mt-0.5">
              Recovered cash & bank
            </span>
          </div>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-[#9CA3AF]" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by customer name, phone, receipt number..."
          className="block w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:ring-1 focus:ring-[#10B981] focus:border-[#10B981]"
        />
      </div>

      {/* DUE REPORT TABLE CARD */}
      <div className="bg-white rounded-lg border border-[#E5E7EB] overflow-hidden">
        {/* Table Header Row */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between bg-white">
          <h2 className="text-sm font-semibold text-[#111827]">Due report</h2>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]">
            {filteredDues.length} outstanding sale(s)
          </span>
        </div>

        {/* Table Viewport */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280] uppercase font-medium text-[11px] tracking-wider select-none">
                <th className="py-2.5 px-4 font-semibold">CUSTOMER</th>
                <th className="py-2.5 px-4 font-semibold">PHONE</th>
                <th className="py-2.5 px-4 font-semibold">RECEIPT</th>
                <th className="py-2.5 px-4 font-semibold">DATE</th>
                <th className="py-2.5 px-4 font-semibold text-right">TOTAL</th>
                <th className="py-2.5 px-4 font-semibold text-right">DUE</th>
                <th className="py-2.5 px-4 font-semibold text-center min-w-[200px]">COLLECT DUE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-[#111827]">
              {filteredDues.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#9CA3AF]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-[#ECFDF5] flex items-center justify-center text-[#10B981]">
                        <CheckCircle2 className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span className="text-sm font-semibold text-[#111827]">
                        {searchQuery ? 'No matching due records found' : 'No outstanding dues'}
                      </span>
                      <p className="text-xs text-[#6B7280]">
                        {searchQuery
                          ? 'Try adjusting your search criteria'
                          : 'All customer sales and bills are fully settled!'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredDues.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F9FAFB] transition-colors duration-150">
                    {/* Customer name + address small gray below name */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#111827] text-xs">
                        {item.customerName}
                      </div>
                      <div className="text-[11px] text-[#6B7280] truncate max-w-[200px]">
                        {item.address || 'Sonaimuri, Noakhali'}
                      </div>
                    </td>

                    {/* Phone */}
                    <td className="py-3 px-4 font-mono text-[11px] text-[#4B5563]">
                      {item.phone || '--'}
                    </td>

                    {/* Receipt number */}
                    <td className="py-3 px-4 font-mono text-[11px] font-medium text-[#111827]">
                      {item.receiptNumber}
                    </td>

                    {/* Date */}
                    <td className="py-3 px-4 text-[#6B7280] text-[11px]">
                      {item.date}
                    </td>

                    {/* Total amount (bold) */}
                    <td className="py-3 px-4 font-bold text-right text-[#111827]">
                      ৳{item.totalAmount.toLocaleString()}
                    </td>

                    {/* Due amount (amber, bold) */}
                    <td className="py-3 px-4 font-bold text-right text-[#D97706]">
                      ৳{item.dueAmount.toLocaleString()}
                    </td>

                    {/* Collect column: small input field "৳ amount" + "Collect" mint green button */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-[#6B7280] text-xs pointer-events-none">
                            ৳
                          </span>
                          <input
                            type="number"
                            value={collectInputs[item.id] !== undefined ? collectInputs[item.id] : item.dueAmount}
                            onChange={(e) => handleInputChange(item.id, e.target.value)}
                            placeholder="Amount"
                            className="w-24 pl-5 pr-2 py-1 text-xs bg-white border border-[#E5E7EB] rounded focus:ring-1 focus:ring-[#10B981] focus:border-[#10B981] outline-none text-[#111827] font-medium"
                          />
                        </div>
                        <button
                          onClick={() => handleCollect(item)}
                          className="px-3 py-1 rounded bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer shrink-0"
                        >
                          Collect
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
