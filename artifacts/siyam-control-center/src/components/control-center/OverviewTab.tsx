import React from 'react';
import {
  useGetSystemSummary,
  useReadinessCheck,
  useHealthCheck,
} from '@workspace/api-client-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Building2,
  Briefcase,
  GitBranch,
  Warehouse,
  History,
  CheckCircle2,
  Clock,
  Ban,
  Shield,
  Server,
  Lock,
  FileCheck2,
} from 'lucide-react';

export const OverviewTab: React.FC = () => {
  const { data: summary, isLoading: summaryLoading } = useGetSystemSummary();
  const { data: readiness } = useReadinessCheck();
  const { data: health } = useHealthCheck();

  const modules = Array.isArray(summary?.modules) ? summary.modules : [];

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'available':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100 flex items-center gap-1 font-mono text-[11px]">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            AVAILABLE
          </Badge>
        );
      case 'foundation':
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-300 hover:bg-amber-100 flex items-center gap-1 font-mono text-[11px]">
            <Clock className="w-3 h-3 text-amber-600" />
            FOUNDATION
          </Badge>
        );
      case 'not_available':
      default:
        return (
          <Badge variant="outline" className="text-slate-400 border-slate-200 flex items-center gap-1 font-mono text-[11px]">
            <Ban className="w-3 h-3 text-slate-400" />
            PHASE 2 (PLANNED)
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Executive Architecture Summary */}
      <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 text-xs">
                ARCHITECTURAL FOUNDATION
              </Badge>
              <span className="text-xs text-slate-400 font-mono">ID: SIYAM-CORE-P1</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Enterprise Governance & Control Engine
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl mt-1">
              Phase 1 foundation establishes the immutable multi-tenant boundary, strict scoped role-based access control, Bangladesh standard Chart of Accounts, and tamper-evident cryptographic audit logs for SIYAM Group.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-slate-800/80 p-3 rounded-lg border border-slate-700 text-xs">
            <Server className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="font-semibold text-slate-200">Express + PostgreSQL Core</div>
              <div className="text-slate-400 text-[11px]">
                Health: {health?.status === 'ok' ? 'Healthy' : 'Checking'} • Readiness: {readiness?.status === 'ready' ? 'Ready' : 'Pending'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Aggregate Counts Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="border-slate-200">
          <CardContent className="p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Organizations</div>
              <div className="text-2xl font-bold text-slate-900">{summary?.organizationCount ?? '-'}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Business Entities</div>
              <div className="text-2xl font-bold text-slate-900">{summary?.businessCount ?? '-'}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <GitBranch className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Branches</div>
              <div className="text-2xl font-bold text-slate-900">{summary?.branchCount ?? '-'}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardContent className="p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Warehouse className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Warehouses</div>
              <div className="text-2xl font-bold text-slate-900">{summary?.warehouseCount ?? '-'}</div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 col-span-2 md:col-span-1">
          <CardContent className="p-4 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Audit Events</div>
              <div className="text-2xl font-bold text-slate-900">{summary?.auditEventCount ?? '-'}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Module Readiness Matrix */}
      <Card className="border-slate-200">
        <CardHeader className="pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">
                Phase 1 Module Activation Status
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Architectural boundaries and implementation state per Phase 1 Master Specification
              </CardDescription>
            </div>
            <Badge variant="outline" className="text-xs text-slate-600 font-mono">
              8 Subsystems Tracked
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {modules.map((mod, idx) => (
              <div
                key={idx}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-slate-50/50 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center font-mono text-xs font-semibold shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{mod.name}</div>
                    <div className="text-xs text-slate-500">{mod.note}</div>
                  </div>
                </div>
                <div className="shrink-0">{getStatusBadge(mod.status)}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Architectural Safeguards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
              <Shield className="w-4 h-4 text-indigo-600" />
              <span>Multi-Tenant Isolation</span>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-xs text-slate-600 leading-relaxed">
            Every business document, branch asset, and warehouse transaction is strictly partitioned by Organization ID and Business ID to guarantee zero data leakage between group companies.
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
              <Lock className="w-4 h-4 text-emerald-600" />
              <span>Tamper-Evident Ledger</span>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-xs text-slate-600 leading-relaxed">
            All system mutations are permanently stamped with SHA-256 cryptographic hashes, capturing before/after state diffs, actor identities, and correlation IDs that cannot be altered.
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm">
              <FileCheck2 className="w-4 h-4 text-blue-600" />
              <span>Accounting Integrity</span>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1 text-xs text-slate-600 leading-relaxed">
            Enforces strict double-entry balance verification, predefined 1000-7000 account classes, locked fiscal accounting periods, and maker-checker approval controls for financial exceptions.
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
