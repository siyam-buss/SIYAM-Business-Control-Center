import React, { useState } from 'react';
import { useLocation } from 'wouter';
import {
  LayoutDashboard,
  Store,
  CreditCard,
  ShoppingCart,
  Boxes,
  Package,
  PlusCircle,
  ShoppingBag,
  Users,
  AlertCircle,
  BookOpen,
  BarChart3,
  Settings,
  HelpCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Building2,
  ChevronDown,
  Layers,
  Building,
  Factory,
  Wheat,
  Truck,
  ShieldAlert,
  DollarSign,
  Receipt,
  ShieldCheck,
  HardDrive,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { canUserAccessModule } from '@/lib/team-access-service';

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const { user, switchDemoRole } = useAuth();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isEnterpriseExpanded, setIsEnterpriseExpanded] = useState(false);

  // Core Zahir Store Workspace Navigation Items
  const workspaceNavItems = [
    {
      key: 'dashboard',
      label: 'Dashboard',
      href: '/shop-dashboard',
      icon: LayoutDashboard,
    },
    {
      key: 'stock',
      label: 'Stock',
      href: '/stock',
      icon: Boxes,
    },
    {
      key: 'add_stock',
      label: 'Add Stock',
      href: '/add-stock',
      icon: PlusCircle,
    },
    {
      key: 'sales',
      label: 'Sales Entry',
      href: '/sales/new',
      icon: CreditCard,
      badge: 'POS',
    },
    {
      key: 'orders',
      label: 'Orders',
      href: '/orders',
      icon: ShoppingBag,
    },
    {
      key: 'customers',
      label: 'Customers',
      href: '/customers',
      icon: Users,
    },
    {
      key: 'due_management',
      label: 'Due Management',
      href: '/due-management',
      icon: Receipt,
      dueBadge: true,
    },
    {
      key: 'stock',
      label: 'Products',
      href: '/stock',
      icon: Package,
    },
    {
      key: 'finances',
      label: 'Finances',
      href: '/accounting',
      icon: BookOpen,
    },
    {
      key: 'analytics',
      label: 'Analytics',
      href: '/sales',
      icon: BarChart3,
    },
  ];

  // Support Section Items
  const supportNavItems = [
    {
      key: 'google_drive',
      label: 'Google Drive',
      href: '/drive',
      icon: HardDrive,
      badge: 'Cloud',
    },
    {
      key: 'team_management',
      label: 'Team Management',
      href: '/settings/team',
      icon: ShieldCheck,
      badge: 'Admin',
    },
    {
      key: 'settings',
      label: 'Settings',
      href: '/settings',
      icon: Settings,
    },
    {
      key: 'ai',
      label: 'Help & Support',
      href: '/ai',
      icon: HelpCircle,
    },
  ];

  // Filter items based on active employee role permissions
  const filteredWorkspaceNavItems = workspaceNavItems.filter((item) => {
    return canUserAccessModule(user, item.key);
  });

  const filteredSupportNavItems = supportNavItems.filter((item) => {
    if (item.key === 'team_management') {
      return user?.role === 'OWNER' || canUserAccessModule(user, 'team_management');
    }
    return true;
  });

  // Optional Enterprise Siyam Group links (for executive oversight)
  const enterpriseNavItems = [
    { label: 'Group Executive', href: '/executive', icon: LayoutDashboard },
    { label: 'Business Units', href: '/business', icon: Building2 },
    { label: 'Branch Operations', href: '/branch', icon: Store },
    { label: 'Approvals Queue', href: '/approvals', icon: ShieldAlert, badgeCount: 3 },
  ];

  return (
    <>
      {/* Mobile Menu Trigger */}
      <button
        onClick={() => setIsMobileOpen(true)}
        className="lg:hidden fixed bottom-4 right-4 z-50 p-3 bg-[#10B981] hover:bg-[#059669] text-white rounded-full shadow-md transition-transform active:scale-95"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 z-50 transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Main Aside Container */}
      <aside
        className={`fixed lg:static top-0 bottom-0 left-0 z-50 flex flex-col bg-white border-r border-[#E5E7EB] transition-all duration-200 ease-in-out ${
          isCollapsed ? 'w-16' : 'w-64'
        } ${
          isMobileOpen
            ? 'translate-x-0 w-72'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* BRAND HEADER: Zahir Store Logo Icon + Name */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#E5E7EB]">
          {!isCollapsed ? (
            <div
              onClick={() => setLocation('/shop-dashboard')}
              className="flex items-center gap-2.5 cursor-pointer select-none"
            >
              {/* Zahir Store Logo Icon: Mint green with Store icon */}
              <div className="w-8 h-8 rounded-lg bg-[#10B981] text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                <Store className="w-4.5 h-4.5 stroke-[2.2]" />
              </div>
              <div className="leading-tight">
                <span className="font-bold text-[#111827] text-sm tracking-tight block">
                  Zahir Store
                </span>
                <span className="text-[11px] text-[#6B7280] tracking-normal block">
                  Noakhali · Sonaimuri
                </span>
              </div>
            </div>
          ) : (
            <div
              onClick={() => setLocation('/shop-dashboard')}
              className="w-8 h-8 mx-auto rounded-lg bg-[#10B981] text-white flex items-center justify-center font-bold cursor-pointer"
              title="Zahir Store"
            >
              <Store className="w-4 h-4 stroke-[2.2]" />
            </div>
          )}

          {/* Collapse Toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1 rounded-md text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4 stroke-[1.5]" />
            ) : (
              <ChevronLeft className="w-4 h-4 stroke-[1.5]" />
            )}
          </button>

          {/* Mobile Close Button */}
          <button
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden p-1 rounded-md text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6]"
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        {/* NAVIGATION LINKS CONTAINER */}
        <div className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
          {/* WORKSPACE SECTION */}
          <div className="space-y-0.5">
            {!isCollapsed && (
              <div className="px-2.5 py-1 text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                Workspace
              </div>
            )}
            {filteredWorkspaceNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                location === item.href ||
                (item.href === '/shop-dashboard' && location === '/');

              return (
                <button
                  key={item.label}
                  onClick={() => {
                    setLocation(item.href);
                    setIsMobileOpen(false);
                  }}
                  title={isCollapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#ECFDF5] text-[#059669] font-semibold border-l-2 border-[#10B981]'
                      : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 stroke-[1.75] ${
                      isActive ? 'text-[#10B981]' : 'text-[#6B7280]'
                    }`}
                  />
                  {!isCollapsed && (
                    <div className="flex-1 flex items-center justify-between truncate">
                      <span className="truncate text-left">{item.label}</span>
                      {item.badge && (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] shrink-0">
                          {item.badge}
                        </span>
                      )}
                      {item.dueBadge && (
                        <span className="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0" title="Active Dues" />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* SUPPORT SECTION */}
          <div className="space-y-0.5 pt-1">
            {!isCollapsed && (
              <div className="px-2.5 py-1 text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                Support
              </div>
            )}
            {filteredSupportNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href;

              return (
                <button
                  key={item.label}
                  onClick={() => {
                    setLocation(item.href);
                    setIsMobileOpen(false);
                  }}
                  title={isCollapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[#ECFDF5] text-[#059669] font-semibold border-l-2 border-[#10B981]'
                      : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 stroke-[1.75] ${
                      isActive ? 'text-[#10B981]' : 'text-[#6B7280]'
                    }`}
                  />
                  {!isCollapsed && (
                    <div className="flex-1 flex items-center justify-between truncate">
                      <span className="truncate text-left">{item.label}</span>
                      {item.badge && (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* GROUP EXECUTIVE & ENTERPRISE COLLAPSIBLE (Maintains full multi-business capabilities) */}
          {!isCollapsed && (
            <div className="pt-2 border-t border-[#E5E7EB]/60">
              <button
                onClick={() => setIsEnterpriseExpanded(!isEnterpriseExpanded)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold text-[#6B7280] hover:text-[#111827] uppercase tracking-wider cursor-pointer"
              >
                <span>SIYAM Group ERP</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#9CA3AF] transition-transform duration-200 ${
                    isEnterpriseExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isEnterpriseExpanded && (
                <div className="mt-1 space-y-0.5 animate-in fade-in slide-in-from-top-1">
                  {enterpriseNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = location === item.href;
                    return (
                      <button
                        key={item.label}
                        onClick={() => {
                          setLocation(item.href);
                          setIsMobileOpen(false);
                        }}
                        className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#F3F4F6] text-[#111827] font-semibold'
                            : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
                        <span className="truncate text-left flex-1">{item.label}</span>
                        {item.badgeCount && (
                          <span className="h-4 px-1.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[10px] font-medium flex items-center justify-center shrink-0">
                            {item.badgeCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* BOTTOM: "Owner Pro Insights" dark card with "Explore Pro" white button */}
        {!isCollapsed ? (
          <div className="p-2.5 border-t border-[#E5E7EB] bg-white">
            <div className="p-3 rounded-lg bg-[#111827] text-white border border-[#1F2937]">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-5 h-5 rounded bg-[#10B981]/20 text-[#10B981] flex items-center justify-center shrink-0">
                  <Sparkles className="w-3 h-3 stroke-[2.5]" />
                </div>
                <span className="text-xs font-bold text-white tracking-tight">
                  Owner Pro Insights
                </span>
              </div>
              <p className="text-[11px] text-[#9CA3AF] leading-tight mb-2.5">
                AI inventory prediction & profit margins
              </p>
              <button
                onClick={() => setLocation('/ai')}
                className="w-full py-1.5 px-3 rounded bg-white hover:bg-[#F3F4F6] text-[#111827] text-xs font-bold tracking-wide transition-colors cursor-pointer text-center"
              >
                Explore Pro
              </button>
            </div>

            {/* Employee Persona indicator if switched */}
            {user?.role !== 'OWNER' && (
              <div className="mt-2.5 p-2 rounded-md bg-[#EFF6FF] border border-[#BFDBFE] text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#1D4ED8] uppercase tracking-wider">
                    Persona: {user?.roleTitle}
                  </span>
                  <button
                    onClick={() => switchDemoRole('OWNER')}
                    className="text-[10px] text-[#2563EB] hover:underline font-semibold cursor-pointer"
                  >
                    Exit to Owner
                  </button>
                </div>
                <div className="text-[11px] font-medium text-[#1E3A8A] truncate mt-0.5">
                  {user?.name}
                </div>
              </div>
            )}

            {/* User status */}
            <div className="flex items-center gap-2 px-2 pt-2 text-xs">
              <div className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
              <div className="truncate text-left flex-1">
                <span className="text-[#111827] font-medium truncate block">
                  {user?.name?.split(' ')[0] || 'Owner'}
                </span>
                <span className="text-[10px] text-[#9CA3AF] block truncate">
                  {user?.role === 'OWNER' ? 'Zahir Store Admin' : `${user?.roleTitle} Mode`}
                </span>
              </div>
              {user?.role !== 'OWNER' && (
                <button
                  onClick={() => switchDemoRole('OWNER')}
                  className="text-[10px] text-[#059669] hover:underline font-medium"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-3 border-t border-[#E5E7EB] bg-white text-center">
            <button
              onClick={() => setLocation('/ai')}
              title="Owner Pro Insights"
              className="w-8 h-8 mx-auto rounded-lg bg-[#111827] text-[#10B981] flex items-center justify-center hover:bg-black transition-colors"
            >
              <Sparkles className="w-4 h-4 stroke-[2]" />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
