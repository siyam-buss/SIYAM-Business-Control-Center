import React from 'react';
import { useLocation } from 'wouter';
import { ChevronRight, Home } from 'lucide-react';

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Executive Overview',
  '/executive': 'Group Executive Overview',
  '/shop-dashboard': 'Shop Dashboard',
  '/stock': 'Stock Inventory',
  '/add-stock': 'Add Stock Item',
  '/orders': 'Customer Orders',
  '/add-order': 'Create Customer Order',
  '/customers': 'Customers',
  '/due-management': 'Due Management',
  '/sales/new': 'Point of Sale (POS)',
  '/business': 'Business Unit Dashboard',
  '/branch': 'Shop & Branch Operations',
  '/pos': 'Point of Sale (POS) Counter',
  '/sales': 'Sales & Invoicing',
  '/purchases': 'Purchases & Vendor Bills',
  '/inventory': 'Multi-Warehouse Inventory',
  '/delivery': 'Logistics & Fleet Dispatch',
  '/wholesale': 'B2B Wholesale Portal',
  '/accounting': 'General Ledger & Chart of Accounts',
  '/forex': 'Multi-Currency & Forex Management',
  '/approvals': 'Maker-Checker Approval Workflows',
  '/ai': 'V9 Business AI Copilot',
  '/drive': 'Google Drive Cloud Storage',
  '/settings': 'Multi-Country Governance & Configuration',
};

export function Breadcrumbs() {
  const [location, setLocation] = useLocation();
  const currentLabel = ROUTE_LABELS[location] || 'Control Center';

  return (
    <nav aria-label="Breadcrumb" className="flex items-center text-xs text-[#6B7280] py-1">
      <button
        onClick={() => setLocation('/executive')}
        className="flex items-center gap-1 hover:text-[#111827] transition-colors"
      >
        <Home className="w-3.5 h-3.5 text-[#9CA3AF] stroke-[1.5]" />
        <span>SIYAM Group</span>
      </button>

      <ChevronRight className="w-3.5 h-3.5 mx-1.5 text-[#9CA3AF] stroke-[1.5]" />

      <span className="text-[#111827] font-medium">{currentLabel}</span>
    </nav>
  );
}
