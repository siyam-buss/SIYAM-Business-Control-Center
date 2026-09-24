import { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  useListOrganizations,
  useListBusinesses,
} from '@workspace/api-client-react';
import { Header } from '@/components/control-center/Header';
import { OverviewTab } from '@/components/control-center/OverviewTab';
import { HierarchyTab } from '@/components/control-center/HierarchyTab';
import { AccountsTab } from '@/components/control-center/AccountsTab';
import { ApprovalsTab } from '@/components/control-center/ApprovalsTab';
import { AuditTab } from '@/components/control-center/AuditTab';
import { SecurityTab } from '@/components/control-center/SecurityTab';
import type { ScopeState, ActiveTab } from '@/components/control-center/types';
import {
  LayoutDashboard,
  Building2,
  BookOpen,
  ShieldAlert,
  History,
  ShieldCheck,
} from 'lucide-react';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5000,
    },
  },
});

function ControlCenterShell() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  const [scope, setScope] = useState<ScopeState>({
    organizationId: '00000000-0000-4000-8000-000000000001',
    businessId: '00000000-0000-4000-8000-000000000011',
    branchId: '',
    warehouseId: '',
  });

  const { data: rawOrganizations } = useListOrganizations();
  const { data: rawBusinesses } = useListBusinesses(
    { organizationId: scope.organizationId },
    { query: { enabled: Boolean(scope.organizationId) } }
  );

  const organizations = Array.isArray(rawOrganizations) ? rawOrganizations : [];
  const businesses = Array.isArray(rawBusinesses) ? rawBusinesses : [];

  // Auto-sync initial scope if needed
  useEffect(() => {
    if (organizations.length > 0 && !scope.organizationId) {
      setScope((s) => ({ ...s, organizationId: organizations[0].id }));
    }
  }, [organizations, scope.organizationId]);

  useEffect(() => {
    if (businesses.length > 0 && (!scope.businessId || !businesses.some((b) => b.id === scope.businessId))) {
      setScope((s) => ({ ...s, businessId: businesses[0].id }));
    }
  }, [businesses, scope.businessId]);

  const navTabs: Array<{ id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'overview', label: 'System Overview', icon: LayoutDashboard },
    { id: 'hierarchy', label: 'Group Entities & Scopes', icon: Building2 },
    { id: 'accounts', label: 'Chart of Accounts & Ledger', icon: BookOpen },
    { id: 'approvals', label: 'Maker-Checker Approvals', icon: ShieldAlert },
    { id: 'audit', label: 'Audit Trail', icon: History },
    { id: 'security', label: 'Security & Scoped RBAC', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-slate-100/60 text-slate-900 flex flex-col font-sans antialiased">
      {/* Top Header with Scope Switcher & Live Health Probe */}
      <Header scope={scope} onScopeChange={setScope} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Bar */}
        <nav className="flex items-center gap-1 border-b border-slate-200 pb-0 overflow-x-auto no-scrollbar">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 bg-white font-bold shadow-2xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tab Views */}
        <div className="pb-12">
          {activeTab === 'overview' && <OverviewTab />}
          {activeTab === 'hierarchy' && <HierarchyTab scope={scope} onScopeChange={setScope} />}
          {activeTab === 'accounts' && <AccountsTab scope={scope} />}
          {activeTab === 'approvals' && <ApprovalsTab scope={scope} />}
          {activeTab === 'audit' && <AuditTab scope={scope} />}
          {activeTab === 'security' && <SecurityTab scope={scope} />}
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-3 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">SIYAM BUSINESS CONTROL CENTER</span>
            <span>•</span>
            <span>Phase 1 Architectural Foundation</span>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Node.js ESM + Express + PostgreSQL + Drizzle + React 19 + Tailwind
          </div>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ErrorBoundary>
          <ControlCenterShell />
        </ErrorBoundary>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
