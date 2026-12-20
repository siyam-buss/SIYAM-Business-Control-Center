import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Switch, Route, useLocation, Redirect } from 'wouter';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { Login } from '@/pages/Login';
import { RegisterOwner } from '@/pages/RegisterOwner';
import { ExecutiveDashboard } from '@/pages/ExecutiveDashboard';
import { BusinessDashboard } from '@/pages/BusinessDashboard';
import { BranchDashboard } from '@/pages/BranchDashboard';
import { PosTerminal } from '@/pages/PosTerminal';
import { AiCopilot } from '@/pages/AiCopilot';
import { ShopDashboard } from '@/pages/ShopDashboard';
import { StockList } from '@/pages/StockList';
import { AddStock } from '@/pages/AddStock';
import { SalesNewPos } from '@/pages/SalesNewPos';
import { OrdersList } from '@/pages/OrdersList';
import { AddOrder } from '@/pages/AddOrder';
import { CustomerManagement } from '@/pages/CustomerManagement';
import { DueManagement } from '@/pages/DueManagement';
import { PlaceholderModule } from '@/pages/PlaceholderModule';
import { TeamManagement } from '@/pages/TeamManagement';
import { GoogleDrive } from '@/pages/GoogleDrive';
import { ModuleGuard } from '@/components/common/ModuleGuard';
import { isOwnerRegistered } from '@/lib/team-access-service';
import { Toaster } from '@/components/ui/toaster';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5000,
    },
  },
});

function AppShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();

  if (!isOwnerRegistered() && location !== '/register') {
    return <Redirect to="/register" />;
  }

  if (!isAuthenticated && location !== '/login' && location !== '/register') {
    return <Redirect to="/login" />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] flex font-sans antialiased overflow-x-hidden">
      {/* Precision Collapsible Sidebar */}
      <Sidebar />

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Context Header */}
        <Header />

        {/* Dynamic Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-4">
          <Breadcrumbs />
          {children}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Switch>
          <Route path="/register" component={RegisterOwner} />
          <Route path="/login" component={Login} />

          <Route path="/">
            <AppShell>
              <ExecutiveDashboard />
            </AppShell>
          </Route>

          <Route path="/executive">
            <AppShell>
              <ExecutiveDashboard />
            </AppShell>
          </Route>

          <Route path="/business">
            <AppShell>
              <BusinessDashboard />
            </AppShell>
          </Route>

          <Route path="/branch">
            <AppShell>
              <BranchDashboard />
            </AppShell>
          </Route>

          <Route path="/shop-dashboard">
            <AppShell>
              <ShopDashboard />
            </AppShell>
          </Route>

          <Route path="/stock">
            <AppShell>
              <ModuleGuard moduleKey="stock">
                <StockList />
              </ModuleGuard>
            </AppShell>
          </Route>

          <Route path="/add-stock">
            <AppShell>
              <ModuleGuard moduleKey="add_stock">
                <AddStock />
              </ModuleGuard>
            </AppShell>
          </Route>

          <Route path="/orders">
            <AppShell>
              <ModuleGuard moduleKey="orders">
                <OrdersList />
              </ModuleGuard>
            </AppShell>
          </Route>

          <Route path="/add-order">
            <AppShell>
              <ModuleGuard moduleKey="orders">
                <AddOrder />
              </ModuleGuard>
            </AppShell>
          </Route>

          <Route path="/customers">
            <AppShell>
              <ModuleGuard moduleKey="customers">
                <CustomerManagement />
              </ModuleGuard>
            </AppShell>
          </Route>

          <Route path="/due-management">
            <AppShell>
              <ModuleGuard moduleKey="due_management">
                <DueManagement />
              </ModuleGuard>
            </AppShell>
          </Route>

          <Route path="/sales/new">
            <AppShell>
              <ModuleGuard moduleKey="sales">
                <SalesNewPos />
              </ModuleGuard>
            </AppShell>
          </Route>

          <Route path="/pos">
            <AppShell>
              <PosTerminal />
            </AppShell>
          </Route>

          <Route path="/ai">
            <AppShell>
              <AiCopilot />
            </AppShell>
          </Route>

          <Route path="/drive">
            <AppShell>
              <GoogleDrive />
            </AppShell>
          </Route>

          <Route path="/sales">
            <AppShell>
              <PlaceholderModule
                moduleName="Retail & Commercial Sales"
                moduleCode="V4-SALES"
                description="Sales orders, cash invoices, credit sales, and customer receivables ledger."
                badgeText="Active Ledger"
              />
            </AppShell>
          </Route>

          <Route path="/purchases">
            <AppShell>
              <PlaceholderModule
                moduleName="Purchases & Vendor Bills"
                moduleCode="V4-PURCHASES"
                description="Supplier purchase orders, goods receipt notes (GRN), and trade payables."
                badgeText="3-Way Match"
              />
            </AppShell>
          </Route>

          <Route path="/inventory">
            <AppShell>
              <PlaceholderModule
                moduleName="Multi-Warehouse Inventory"
                moduleCode="V4-INVENTORY"
                description="FIFO stock balances, inter-branch stock transfers, and automated reorder alerts."
                badgeText="FIFO Tracked"
              />
            </AppShell>
          </Route>

          <Route path="/delivery">
            <AppShell>
              <PlaceholderModule
                moduleName="Logistics & Fleet Dispatch"
                moduleCode="V8-FLEET"
                description="Driver dispatch routes, vehicle loading manifests, and cash collection."
                badgeText="Fleet Monitored"
              />
            </AppShell>
          </Route>

          <Route path="/wholesale">
            <AppShell>
              <PlaceholderModule
                moduleName="B2B Wholesale Portal"
                moduleCode="V8-DISTRIBUTION"
                description="Tiered dealer pricing, bulk orders, and commercial credit terms."
                badgeText="Tier-1 Dealers"
              />
            </AppShell>
          </Route>

          <Route path="/accounting">
            <AppShell>
              <PlaceholderModule
                moduleName="General Ledger & Chart of Accounts"
                moduleCode="V5-GL"
                description="Double-entry journal entries, trial balance, and statutory financial statements."
                badgeText="BFRS / IFRS"
              />
            </AppShell>
          </Route>

          <Route path="/forex">
            <AppShell>
              <PlaceholderModule
                moduleName="Multi-Currency & Forex"
                moduleCode="V10-FOREX"
                description="Spot exchange rates, revaluations, and realized/unrealized gain-loss reports."
                badgeText="Sub-Module 5"
              />
            </AppShell>
          </Route>

          <Route path="/approvals">
            <AppShell>
              <PlaceholderModule
                moduleName="Maker-Checker Approval Workflows"
                moduleCode="V2-GOVERNANCE"
                description="Dual-control authorization queue for high-value sales, bills, and journals."
                badgeText="3 Pending"
              />
            </AppShell>
          </Route>

          <Route path="/settings/team">
            <AppShell>
              <ModuleGuard moduleKey="team_management">
                <TeamManagement />
              </ModuleGuard>
            </AppShell>
          </Route>

          <Route path="/settings">
            <AppShell>
              <PlaceholderModule
                moduleName="Multi-Country Governance & Standards"
                moduleCode="V10-COUNTRY"
                description="Operating jurisdictions (BD, AE, UK, SG, US), tax frameworks, and fiscal years."
                badgeText="Sub-Module 6"
              />
            </AppShell>
          </Route>

          {/* Catch-all fallback */}
          <Route>
            <AppShell>
              <Redirect to="/executive" />
            </AppShell>
          </Route>
        </Switch>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
