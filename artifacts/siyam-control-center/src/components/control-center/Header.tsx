import React from 'react';
import {
  useHealthCheck,
  useReadinessCheck,
  useGetCurrentUser,
  useListOrganizations,
  useListBusinesses,
  useListBranches,
} from '@workspace/api-client-react';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Building2, ShieldCheck, Activity, User, Layers } from 'lucide-react';
import type { ScopeState } from './types';

interface HeaderProps {
  scope: ScopeState;
  onScopeChange: (scope: ScopeState) => void;
}

export const Header: React.FC<HeaderProps> = ({ scope, onScopeChange }) => {
  const { data: health } = useHealthCheck();
  const { data: readiness } = useReadinessCheck();
  const { data: user } = useGetCurrentUser();
  const { data: rawOrganizations } = useListOrganizations();
  const { data: rawBusinesses } = useListBusinesses(
    { organizationId: scope.organizationId },
    { query: { enabled: Boolean(scope.organizationId) } }
  );
  const { data: rawBranches } = useListBranches(
    { businessId: scope.businessId },
    { query: { enabled: Boolean(scope.businessId) } }
  );

  const organizations = Array.isArray(rawOrganizations) ? rawOrganizations : [];
  const businesses = Array.isArray(rawBusinesses) ? rawBusinesses : [];
  const branches = Array.isArray(rawBranches) ? rawBranches : [];

  const isServerReady = health?.status === 'ok' && readiness?.status === 'ready';

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3 gap-3">
          {/* Brand & Subtitle */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-lg tracking-wider shadow-sm">
              S
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-tight">
                  SIYAM BUSINESS CONTROL CENTER
                </h1>
                <Badge variant="outline" className="text-xs font-mono font-medium border-emerald-300 text-emerald-700 bg-emerald-50">
                  PHASE 1
                </Badge>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Enterprise Group Management & Accounting Control Core
              </p>
            </div>
          </div>

          {/* System Status & Current User */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Live Probe Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium">
              <span className={`w-2 h-2 rounded-full ${isServerReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
              <Activity className="w-3.5 h-3.5 text-slate-500" />
              <span>{isServerReady ? 'System Ready' : 'Connecting'}</span>
              <span className="text-slate-400 font-mono text-[10px]">v1.0.0</span>
            </div>

            {/* Current Signed In User */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-800">
              <User className="w-3.5 h-3.5 text-slate-500" />
              <div className="flex flex-col">
                <span className="font-semibold leading-tight">
                  {user?.displayName || 'Siyam Ahmed'}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {user?.email || 'prosiyam0001@gmail.com'}
                </span>
              </div>
              <Badge className="ml-1 text-[10px] bg-slate-900 text-white font-mono px-1.5 py-0.5">
                SUPER_ADMIN
              </Badge>
            </div>
          </div>
        </div>

        {/* Global Scope Switcher Bar */}
        <div className="border-t border-slate-100 py-2.5 flex flex-wrap items-center gap-3 text-xs bg-slate-50/50 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex items-center gap-1.5 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>Active Scope:</span>
          </div>

          {/* Organization Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Org:</span>
            <Select
              value={scope.organizationId}
              onValueChange={(val) => {
                onScopeChange({
                  ...scope,
                  organizationId: val,
                });
              }}
            >
              <SelectTrigger className="h-8 text-xs bg-white border-slate-200 min-w-[150px]">
                <SelectValue placeholder="Select Organization" />
              </SelectTrigger>
              <SelectContent>
                {organizations?.map((org) => (
                  <SelectItem key={org.id} value={org.id} className="text-xs">
                    {org.name} ({org.baseCurrencyCode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Business Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Business:</span>
            <Select
              value={scope.businessId}
              onValueChange={(val) => {
                onScopeChange({
                  ...scope,
                  businessId: val,
                  branchId: '', // Reset branch when business changes
                });
              }}
            >
              <SelectTrigger className="h-8 text-xs bg-white border-slate-200 min-w-[220px]">
                <SelectValue placeholder="Select Business Entity" />
              </SelectTrigger>
              <SelectContent>
                {businesses?.map((b) => (
                  <SelectItem key={b.id} value={b.id} className="text-xs">
                    <span className="font-semibold mr-1.5">{b.name}</span>
                    <span className="text-[10px] text-slate-400 uppercase">({b.businessType})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Branch Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Branch:</span>
            <Select
              value={scope.branchId || 'ALL'}
              onValueChange={(val) => {
                onScopeChange({
                  ...scope,
                  branchId: val === 'ALL' ? '' : val,
                });
              }}
            >
              <SelectTrigger className="h-8 text-xs bg-white border-slate-200 min-w-[180px]">
                <SelectValue placeholder="All Branches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL" className="text-xs font-semibold">
                  All Branches (Consolidated)
                </SelectItem>
                {branches?.map((br) => (
                  <SelectItem key={br.id} value={br.id} className="text-xs">
                    {br.name} ({br.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="ml-auto text-[11px] text-slate-500 hidden lg:flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Scoped Multi-Tenant Security Isolation Enforced</span>
          </div>
        </div>
      </div>
    </header>
  );
};
