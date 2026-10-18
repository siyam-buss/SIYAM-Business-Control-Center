import React, { useState } from 'react';
import { useAuth, DEMO_USERS, UserRole } from '@/lib/auth-context';
import {
  Building2,
  Sparkles,
  ChevronDown,
  Moon,
  Sun,
  LogOut,
  UserCheck,
  TrendingUp,
  Globe,
  Store,
  Search,
  Bell,
} from 'lucide-react';
import { useLocation } from 'wouter';

export function Header() {
  const { user, scope, setScope, switchDemoRole, logout, theme, toggleTheme } = useAuth();
  const [, setLocation] = useLocation();

  const [isRoleMenuOpen, setIsRoleMenuOpen] = useState(false);
  const [isScopeMenuOpen, setIsScopeMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const countries = [
    { code: 'BD', name: 'Bangladesh (HQ)', flag: '🇧🇩', currency: 'BDT' },
    { code: 'AE', name: 'UAE / Dubai', flag: '🇦🇪', currency: 'AED' },
    { code: 'GB', name: 'UK / London', flag: '🇬🇧', currency: 'GBP' },
    { code: 'SG', name: 'Singapore', flag: '🇸🇬', currency: 'SGD' },
    { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD' },
  ];

  const businesses = [
    { id: '00000000-0000-4000-8000-000000000011', name: 'SIYAM Mobile & Electronics' },
    { id: '00000000-0000-4000-8000-000000000012', name: 'SIYAM Agro Industries' },
    { id: '00000000-0000-4000-8000-000000000013', name: 'SIYAM Auto Rice Mill' },
    { id: '00000000-0000-4000-8000-000000000014', name: 'SIYAM Wholesale Distribution' },
    { id: '00000000-0000-4000-8000-000000000015', name: 'SIYAM Property & Assets' },
  ];

  const branches = [
    { id: '00000000-0000-4000-8000-000000000021', name: 'Dhaka Central Flagship' },
    { id: '00000000-0000-4000-8000-000000000022', name: 'Chattogram Commercial Hub' },
    { id: '00000000-0000-4000-8000-000000000023', name: 'Bogura Mill Complex' },
    { id: '00000000-0000-4000-8000-000000000024', name: 'Dubai Deira Trade Center' },
  ];

  // Spot Rates for Currency Ticker
  const spotRates = [
    { pair: 'USD/BDT', rate: '122.50', change: '+0.12%' },
    { pair: 'AED/BDT', rate: '33.35', change: '+0.05%' },
    { pair: 'GBP/BDT', rate: '155.80', change: '-0.20%' },
    { pair: 'SGD/BDT', rate: '91.20', change: '+0.15%' },
  ];

  return (
    <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E5E7EB] flex items-center justify-between px-4 sm:px-6">
      {/* LEFT: Search Anything ⌘K (Shoppers Reference) + Scope Switcher */}
      <div className="flex items-center gap-3">
        {/* Search Input Bar with ⌘K Badge */}
        <div className="relative hidden md:flex items-center">
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 pointer-events-none stroke-[1.5]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search anything..."
            className="w-56 lg:w-64 pl-8 pr-8 py-1.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs text-[#111827] focus:outline-none focus:border-[#10B981] focus:bg-white placeholder:text-[#9CA3AF] transition-colors"
          />
          <span className="absolute right-2.5 text-[10px] text-[#9CA3AF] font-medium border border-[#E5E7EB] bg-white px-1.5 py-0.2 rounded">
            ⌘K
          </span>
        </div>

        {/* Global Scope Cascade */}
        <div className="relative">
          <button
            onClick={() => setIsScopeMenuOpen(!isScopeMenuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E5E7EB] hover:bg-[#F8FAFC] text-xs font-medium text-[#111827] transition-colors shadow-2xs"
          >
            <Building2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 stroke-[1.5]" />
            <div className="flex items-center gap-1.5">
              <span className="text-[#111827] font-medium">{scope.countryName.split(' ')[0]}</span>
              <span className="text-[#9CA3AF]">/</span>
              <span className="text-[#10B981] font-medium max-w-[140px] truncate">{scope.businessName}</span>
            </div>
            <ChevronDown className="w-3 h-3 text-[#9CA3AF] shrink-0 ml-0.5 stroke-[1.5]" />
          </button>

          {/* Scope Dropdown */}
          {isScopeMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setIsScopeMenuOpen(false)}
              />
              <div className="absolute left-0 top-full mt-1.5 w-80 bg-white border border-[#E5E7EB] rounded-lg shadow-lg p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="space-y-3 text-xs">
                  {/* Country Selector */}
                  <div>
                    <label className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                      <Globe className="w-3 h-3 text-[#10B981] stroke-[1.5]" />
                      Operating Jurisdiction
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      {countries.map((c) => (
                        <button
                          key={c.code}
                          onClick={() => {
                            setScope((prev) => ({
                              ...prev,
                              countryCode: c.code,
                              countryName: c.name,
                              currency: c.currency,
                            }));
                          }}
                          className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-left transition-colors ${
                            scope.countryCode === c.code
                              ? 'bg-[#ECFDF5] text-[#059669] font-medium border border-[#A7F3D0]'
                              : 'hover:bg-[#F8FAFC] text-[#475569]'
                          }`}
                        >
                          <span className="text-sm">{c.flag}</span>
                          <span className="truncate">{c.name.split(' ')[0]}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Business Selector */}
                  <div className="border-t border-[#E5E7EB] pt-2.5">
                    <label className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                      <Building2 className="w-3 h-3 text-[#10B981] stroke-[1.5]" />
                      Business Entity
                    </label>
                    <div className="space-y-1 max-h-36 overflow-y-auto">
                      {businesses.map((b) => (
                        <button
                          key={b.id}
                          onClick={() => {
                            setScope((prev) => ({
                              ...prev,
                              businessId: b.id,
                              businessName: b.name,
                            }));
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-left transition-colors ${
                            scope.businessId === b.id
                              ? 'bg-[#ECFDF5] text-[#059669] font-medium border border-[#A7F3D0]'
                              : 'hover:bg-[#F8FAFC] text-[#475569]'
                          }`}
                        >
                          <span className="truncate">{b.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Branch Selector */}
                  <div className="border-t border-[#E5E7EB] pt-2.5">
                    <label className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                      <Store className="w-3 h-3 text-[#10B981] stroke-[1.5]" />
                      Branch / Shop Location
                    </label>
                    <div className="space-y-1">
                      {branches.map((br) => (
                        <button
                          key={br.id}
                          onClick={() => {
                            setScope((prev) => ({
                              ...prev,
                              branchId: br.id,
                              branchName: br.name,
                            }));
                            setIsScopeMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-left transition-colors ${
                            scope.branchId === br.id
                              ? 'bg-[#ECFDF5] text-[#059669] font-medium border border-[#A7F3D0]'
                              : 'hover:bg-[#F8FAFC] text-[#475569]'
                          }`}
                        >
                          <span className="truncate">{br.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* CENTER: Real-Time Currency Ticker */}
      <div className="hidden lg:flex items-center gap-4 px-3 py-1 bg-[#F8FAFC] border border-[#E5E7EB] rounded-md text-xs">
        <span className="text-[#6B7280] flex items-center gap-1 text-[11px] font-medium">
          <TrendingUp className="w-3 h-3 text-[#10B981] stroke-[1.5]" />
          FOREX:
        </span>
        {spotRates.map((s) => (
          <div key={s.pair} className="flex items-center gap-1.5 text-[#111827]">
            <span className="text-[#6B7280] text-[11px]">{s.pair}</span>
            <span className="font-medium text-[#111827] tabular-nums">{s.rate}</span>
            <span
              className={`text-[10px] font-medium tabular-nums ${
                s.change.startsWith('+') ? 'text-[#10B981]' : 'text-[#EF4444]'
              }`}
            >
              {s.change}
            </span>
          </div>
        ))}
      </div>

      {/* RIGHT: AI Assistant + Role Switcher + User Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* V9 AI Copilot Quick Launcher */}
        <button
          onClick={() => setLocation('/ai')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#059669] border border-[#A7F3D0] transition-colors cursor-pointer text-xs font-medium"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#10B981] stroke-[1.5]" />
          <span className="hidden sm:inline">AI Copilot</span>
        </button>

        {/* Notification Bell */}
        <button
          className="relative p-2 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F8FAFC] transition-colors"
          title="Notifications"
        >
          <Bell className="w-4 h-4 stroke-[1.5]" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#10B981] border border-white" />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F8FAFC] transition-colors"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 stroke-[1.5]" /> : <Moon className="w-4 h-4 stroke-[1.5]" />}
        </button>

        {/* User Role Profile Switcher */}
        <div className="relative">
          <button
            onClick={() => setIsRoleMenuOpen(!isRoleMenuOpen)}
            className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-md hover:bg-[#F8FAFC] transition-colors border border-transparent hover:border-[#E5E7EB]"
          >
            <div className="w-7 h-7 rounded-full bg-[#10B981] flex items-center justify-center text-white font-medium text-xs">
              {user?.name?.[0] || 'S'}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-xs font-medium text-[#111827] leading-none truncate max-w-[120px]">
                {user?.name || 'Guest'}
              </div>
              <div className="text-[10px] text-[#10B981] font-medium mt-0.5 leading-none">
                {user?.role || 'OWNER'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF] stroke-[1.5]" />
          </button>

          {/* Quick Role Switcher Dropdown */}
          {isRoleMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsRoleMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1.5 w-64 bg-white border border-[#E5E7EB] rounded-lg shadow-lg p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-2 border-b border-[#E5E7EB] text-xs">
                  <p className="font-semibold text-[#111827]">{user?.name}</p>
                  <p className="text-[11px] text-[#6B7280] truncate">{user?.email}</p>
                  <p className="text-[10px] text-[#10B981] font-medium mt-1">{user?.roleTitle}</p>
                </div>

                <div className="p-1.5 text-xs">
                  <span className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider px-2 py-1 block">
                    Switch Active Persona
                  </span>
                  {(Object.keys(DEMO_USERS) as UserRole[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        switchDemoRole(r);
                        setIsRoleMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-left transition-colors ${
                        user?.role === r
                          ? 'bg-[#ECFDF5] text-[#059669] font-medium'
                          : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#111827]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <UserCheck className="w-3.5 h-3.5 text-[#10B981] stroke-[1.5]" />
                        <span>{DEMO_USERS[r].roleTitle.split('—')[0]}</span>
                      </span>
                      <span className="text-[10px] text-[#9CA3AF]">{r}</span>
                    </button>
                  ))}
                </div>

                <div className="border-t border-[#E5E7EB] p-1 space-y-1">
                  {user?.role === 'OWNER' && (
                    <button
                      onClick={() => {
                        setIsRoleMenuOpen(false);
                        setLocation('/settings/team');
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[#111827] hover:bg-[#ECFDF5] hover:text-[#059669] transition-colors text-xs font-medium cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-[#10B981] stroke-[1.5]" />
                      <span>Team & Access Control</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      logout();
                      setIsRoleMenuOpen(false);
                      setLocation('/login');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[#EF4444] hover:bg-[#FEF2F2] transition-colors text-xs font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5 stroke-[1.5]" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
