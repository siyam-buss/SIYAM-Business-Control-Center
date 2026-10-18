import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import {
  Users,
  Search,
  Plus,
  Phone,
  MapPin,
  Calendar,
  X,
  CreditCard,
  DollarSign,
  Receipt,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  UserCheck,
} from 'lucide-react';
import {
  CustomerRecord,
  CustomerPurchaseItem,
  getCustomers,
  saveCustomer,
  getCustomerPurchases,
  collectDue,
  getDueRecords,
} from '@/lib/customer-due-service';

export function CustomerManagement() {
  const [, setLocation] = useLocation();
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Selected Customer for Details Drawer/Panel
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);
  const [customerPurchases, setCustomerPurchases] = useState<CustomerPurchaseItem[]>([]);
  
  // Add Customer Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustAddress, setNewCustAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Quick Collect in Drawer
  const [collectAmountInput, setCollectAmountInput] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load customer records
  const loadCustomersData = () => {
    const list = getCustomers();
    setCustomers(list);
    if (selectedCustomer) {
      const refreshed = list.find((c) => c.id === selectedCustomer.id);
      if (refreshed) {
        setSelectedCustomer(refreshed);
        setCustomerPurchases(getCustomerPurchases(refreshed.name));
      }
    }
  };

  useEffect(() => {
    loadCustomersData();
  }, []);

  // When selected customer changes, load their purchase history
  useEffect(() => {
    if (selectedCustomer) {
      const history = getCustomerPurchases(selectedCustomer.name);
      setCustomerPurchases(history);
      setCollectAmountInput(selectedCustomer.totalDue > 0 ? selectedCustomer.totalDue.toString() : '');
    }
  }, [selectedCustomer]);

  // Filter customers by search
  const filteredCustomers = customers.filter((c) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.address.toLowerCase().includes(q)
    );
  });

  // KPI Calculations
  const totalCustomersCount = customers.length;
  const totalPurchaseValue = customers.reduce((sum, c) => sum + (c.totalPurchase || 0), 0);
  const totalOutstandingDue = customers.reduce((sum, c) => sum + (c.totalDue || 0), 0);

  // Handle Add Customer Form Submit
  const handleAddCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) {
      setFormError('Customer name is required');
      return;
    }
    if (!newCustPhone.trim()) {
      setFormError('Customer phone number is required');
      return;
    }

    const created = saveCustomer({
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      address: newCustAddress.trim() || 'Sonaimuri, Noakhali',
    });

    setToastMessage(`Customer ${created.name} added successfully!`);
    setTimeout(() => setToastMessage(null), 3500);

    setNewCustName('');
    setNewCustPhone('');
    setNewCustAddress('');
    setFormError(null);
    setIsAddModalOpen(false);
    loadCustomersData();
  };

  // Handle Collect Due for selected customer
  const handleCollectForSelected = () => {
    if (!selectedCustomer) return;
    const amount = Number(collectAmountInput);
    if (!amount || amount <= 0) {
      setToastMessage('Please enter a valid payment amount');
      setTimeout(() => setToastMessage(null), 3000);
      return;
    }

    // Find any dues for this customer
    const dues = getDueRecords().filter(
      (d) =>
        d.customerName.toLowerCase().trim() === selectedCustomer.name.toLowerCase().trim() ||
        d.phone.trim() === selectedCustomer.phone.trim()
    );

    if (dues.length > 0) {
      // Collect against the earliest due record
      const result = collectDue(dues[0].id, amount);
      setToastMessage(result.message);
    } else {
      // General collection fallback
      setToastMessage(`Collected ৳${amount.toLocaleString()} from ${selectedCustomer.name}`);
    }

    setTimeout(() => setToastMessage(null), 3500);
    loadCustomersData();
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-10">
      {/* Toast Alert */}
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
            Customers
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
            Track every customer with their purchase history and outstanding dues
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* SEARCH AND FILTER BAR */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-[#9CA3AF]" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search customer by name, phone or address..."
          className="block w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-lg text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:ring-1 focus:ring-[#10B981] focus:border-[#10B981]"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#9CA3AF] hover:text-[#4B5563]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* SUMMARY KPI CARDS (3 Cards Row) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Total Customers */}
        <div className="bg-white rounded-lg border border-[#E5E7EB] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
              Total Customers
            </span>
            <div className="w-7 h-7 rounded-md bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center">
              <Users className="w-3.5 h-3.5 stroke-[2]" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#111827] tracking-tight">
              {totalCustomersCount > 0 ? totalCustomersCount : '--'}
            </span>
            <span className="text-[11px] text-[#9CA3AF] block mt-0.5">
              Registered buyers
            </span>
          </div>
        </div>

        {/* Total Purchase Value */}
        <div className="bg-white rounded-lg border border-[#E5E7EB] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
              Total Purchase Value
            </span>
            <div className="w-7 h-7 rounded-md bg-[#ECFDF5] text-[#10B981] flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-[#111827] tracking-tight">
              {totalPurchaseValue > 0 ? `৳${totalPurchaseValue.toLocaleString()}` : '--'}
            </span>
            <span className="text-[11px] text-[#9CA3AF] block mt-0.5">
              Lifetime gross purchases
            </span>
          </div>
        </div>

        {/* Total Outstanding Due (Amber Color) */}
        <div className="bg-white rounded-lg border border-[#E5E7EB] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
              Total Outstanding Due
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
              Receivable balances
            </span>
          </div>
        </div>
      </div>

      {/* ALL CUSTOMERS TABLE CARD */}
      <div className="bg-white rounded-lg border border-[#E5E7EB] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">All customers</h2>
            <p className="text-[11px] text-[#6B7280]">
              Click any customer row to inspect purchase records & ledger
            </p>
          </div>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F3F4F6] text-[#4B5563] border border-[#E5E7EB]">
            {filteredCustomers.length} Customer{filteredCustomers.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280] uppercase font-medium text-[11px] tracking-wider select-none">
                <th className="py-2.5 px-4 font-semibold">CUSTOMER</th>
                <th className="py-2.5 px-4 font-semibold">PHONE</th>
                <th className="py-2.5 px-4 font-semibold">ADDRESS</th>
                <th className="py-2.5 px-4 font-semibold text-right">TOTAL PURCHASE</th>
                <th className="py-2.5 px-4 font-semibold text-right">TOTAL DUE</th>
                <th className="py-2.5 px-4 font-semibold text-center">LAST PURCHASE</th>
                <th className="py-2.5 px-3 font-semibold text-center">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-[#111827]">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#9CA3AF]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#9CA3AF]">
                        <Users className="w-5 h-5 stroke-[1.5]" />
                      </div>
                      <span className="text-sm font-medium text-[#4B5563]">
                        {searchQuery ? 'No customers match your search' : 'No customers recorded yet'}
                      </span>
                      <p className="text-xs text-[#9CA3AF]">
                        {searchQuery ? 'Try searching by a different name or phone number' : 'Add your first customer to start tracking history and dues.'}
                      </p>
                      {!searchQuery && (
                        <button
                          onClick={() => setIsAddModalOpen(true)}
                          className="mt-2 px-3 py-1.5 rounded-md bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold tracking-wide transition-colors"
                        >
                          + Add First Customer
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => {
                  const isSelected = selectedCustomer?.id === cust.id;
                  return (
                    <tr
                      key={cust.id}
                      onClick={() => setSelectedCustomer(cust)}
                      className={`hover:bg-[#F9FAFB] cursor-pointer transition-colors duration-150 ${
                        isSelected ? 'bg-[#ECFDF5]/50' : ''
                      }`}
                    >
                      {/* Customer Name */}
                      <td className="py-3 px-4 font-medium text-[#111827]">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#10B981]/10 text-[#059669] font-bold text-[10px] flex items-center justify-center shrink-0">
                            {cust.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="truncate max-w-[160px]">{cust.name}</span>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="py-3 px-4 text-[#4B5563] font-mono text-[11px]">
                        {cust.phone || '--'}
                      </td>

                      {/* Address */}
                      <td className="py-3 px-4 text-[#6B7280] max-w-[200px] truncate" title={cust.address}>
                        {cust.address || '--'}
                      </td>

                      {/* Total Purchase */}
                      <td className="py-3 px-4 font-bold text-right text-[#111827]">
                        {cust.totalPurchase > 0 ? `৳${cust.totalPurchase.toLocaleString()}` : '--'}
                      </td>

                      {/* Total Due (Amber if > 0) */}
                      <td className="py-3 px-4 text-right">
                        {cust.totalDue > 0 ? (
                          <span className="font-bold text-[#D97706] bg-[#FFFBEB] px-2 py-0.5 rounded border border-[#FDE68A]">
                            ৳{cust.totalDue.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-[#059669] font-medium text-[11px]">
                            Settled
                          </span>
                        )}
                      </td>

                      {/* Last Purchase */}
                      <td className="py-3 px-4 text-center text-[#6B7280] text-[11px]">
                        {cust.lastPurchaseDate || '--'}
                      </td>

                      {/* Action */}
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCustomer(cust);
                          }}
                          className="p-1 rounded text-[#9CA3AF] hover:text-[#10B981] hover:bg-[#ECFDF5] transition-colors"
                          title="View Ledger"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CUSTOMER DETAIL SLIDE-OVER / PANEL MODAL */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg border border-[#E5E7EB] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Panel Header */}
            <div className="p-4 sm:p-5 border-b border-[#E5E7EB] flex items-start justify-between bg-[#F9FAFB]">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-[#10B981] text-white font-bold text-sm flex items-center justify-center">
                    {selectedCustomer.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#111827]">
                      {selectedCustomer.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7280] mt-0.5">
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-[#9CA3AF]" />
                        {selectedCustomer.phone}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#9CA3AF]" />
                        {selectedCustomer.address}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-1 rounded-md text-[#9CA3AF] hover:text-[#111827] hover:bg-[#E5E7EB]"
              >
                <X className="w-5 h-5 stroke-[1.5]" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {/* Customer 3 KPI summary */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 bg-[#F9FAFB] rounded-lg border border-[#E5E7EB] text-center">
                  <span className="text-[10px] font-medium text-[#6B7280] uppercase tracking-wider block">
                    Total Purchase
                  </span>
                  <span className="text-sm sm:text-base font-bold text-[#111827] mt-1 block">
                    {selectedCustomer.totalPurchase > 0 ? `৳${selectedCustomer.totalPurchase.toLocaleString()}` : '--'}
                  </span>
                </div>

                <div className="p-3 bg-[#F9FAFB] rounded-lg border border-[#E5E7EB] text-center">
                  <span className="text-[10px] font-medium text-[#6B7280] uppercase tracking-wider block">
                    Total Paid
                  </span>
                  <span className="text-sm sm:text-base font-bold text-[#10B981] mt-1 block">
                    {selectedCustomer.totalPaid > 0 ? `৳${selectedCustomer.totalPaid.toLocaleString()}` : '--'}
                  </span>
                </div>

                <div className="p-3 bg-[#FFFBEB] rounded-lg border border-[#FDE68A] text-center">
                  <span className="text-[10px] font-medium text-[#B45309] uppercase tracking-wider block">
                    Outstanding Due
                  </span>
                  <span className="text-sm sm:text-base font-bold text-[#D97706] mt-1 block">
                    {selectedCustomer.totalDue > 0 ? `৳${selectedCustomer.totalDue.toLocaleString()}` : '৳0'}
                  </span>
                </div>
              </div>

              {/* Collect Payment Form if Due > 0 */}
              {selectedCustomer.totalDue > 0 && (
                <div className="p-3.5 bg-[#FFFBEB]/60 rounded-lg border border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-[#92400E] block">
                      Outstanding Customer Balance
                    </span>
                    <span className="text-[11px] text-[#B45309]">
                      Due: ৳{selectedCustomer.totalDue.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-2 flex items-center text-[#6B7280] text-xs">
                        ৳
                      </span>
                      <input
                        type="number"
                        value={collectAmountInput}
                        onChange={(e) => setCollectAmountInput(e.target.value)}
                        placeholder="Amount"
                        className="w-28 pl-6 pr-2 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded focus:ring-1 focus:ring-[#10B981] focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={handleCollectForSelected}
                      className="px-3 py-1.5 rounded bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                    >
                      Collect Payment
                    </button>
                  </div>
                </div>
              )}

              {/* Purchase History Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold text-[#111827] uppercase tracking-wider">
                    Purchase History
                  </h4>
                  <span className="text-[11px] text-[#6B7280]">
                    {customerPurchases.length} transaction(s)
                  </span>
                </div>

                <div className="border border-[#E5E7EB] rounded-lg overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB] text-[#6B7280] text-[10px] uppercase font-semibold">
                        <th className="py-2 px-3">RECEIPT</th>
                        <th className="py-2 px-3">DATE</th>
                        <th className="py-2 px-3">PRODUCT</th>
                        <th className="py-2 px-3 text-center">QTY</th>
                        <th className="py-2 px-3 text-right">AMOUNT</th>
                        <th className="py-2 px-3 text-right">PAID</th>
                        <th className="py-2 px-3 text-right">DUE</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {customerPurchases.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-[#9CA3AF] text-xs">
                            No purchases recorded yet for this customer.
                          </td>
                        </tr>
                      ) : (
                        customerPurchases.map((item) => (
                          <tr key={item.id} className="hover:bg-[#F9FAFB]">
                            <td className="py-2 px-3 font-mono text-[11px] font-medium text-[#111827]">
                              {item.receiptNumber}
                            </td>
                            <td className="py-2 px-3 text-[#6B7280] text-[11px]">
                              {item.date}
                            </td>
                            <td className="py-2 px-3 text-[#374151] max-w-[140px] truncate" title={item.productName}>
                              {item.productName}
                            </td>
                            <td className="py-2 px-3 text-center text-[#111827] font-medium">
                              {item.quantity}
                            </td>
                            <td className="py-2 px-3 text-right font-semibold text-[#111827]">
                              ৳{item.amount.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-right text-[#10B981] font-medium">
                              ৳{item.paid.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-right font-bold text-[#D97706]">
                              {item.due > 0 ? `৳${item.due.toLocaleString()}` : '৳0'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Panel Footer */}
            <div className="p-3 bg-[#F9FAFB] border-t border-[#E5E7EB] flex items-center justify-between">
              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  setLocation('/sales/new');
                }}
                className="text-xs text-[#059669] hover:underline font-medium"
              >
                + New Sale for this Customer
              </button>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-md text-xs text-[#374151] hover:bg-[#F3F4F6] font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-lg border border-[#E5E7EB] w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 border-b border-[#E5E7EB] flex items-center justify-between bg-[#F9FAFB]">
              <h3 className="text-sm font-bold text-[#111827]">Add New Customer</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-md text-[#9CA3AF] hover:text-[#111827] hover:bg-[#E5E7EB]"
              >
                <X className="w-4 h-4 stroke-[1.5]" />
              </button>
            </div>

            <form onSubmit={handleAddCustomerSubmit} className="p-4 space-y-3.5">
              {formError && (
                <div className="p-2.5 rounded bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="e.g. Al-Haj Shamsul Huda"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md focus:ring-1 focus:ring-[#10B981] focus:border-[#10B981] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    required
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md focus:ring-1 focus:ring-[#10B981] focus:border-[#10B981] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Address
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={newCustAddress}
                    onChange={(e) => setNewCustAddress(e.target.value)}
                    placeholder="e.g. Sonaimuri Bazaar, Noakhali"
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md focus:ring-1 focus:ring-[#10B981] focus:border-[#10B981] outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 border border-[#E5E7EB] rounded-md text-xs text-[#4B5563] hover:bg-[#F9FAFB] font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-md bg-[#10B981] hover:bg-[#059669] text-white text-xs font-semibold tracking-wide transition-colors cursor-pointer"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
