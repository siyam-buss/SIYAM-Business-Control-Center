import React, { useState } from 'react';
import { useListApprovalRequests } from '@workspace/api-client-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  CheckCircle2,
  Clock,
  XCircle,
  ShieldAlert,
  UserCheck,
  FileText,
} from 'lucide-react';
import type { ScopeState } from './types';

interface ApprovalsTabProps {
  scope: ScopeState;
}

export const ApprovalsTab: React.FC<ApprovalsTabProps> = ({ scope }) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'requested' | 'approved' | 'rejected'>('ALL');

  const { data: rawRequests, isLoading } = useListApprovalRequests({
    businessId: scope.businessId || undefined,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
  });

  const requests = Array.isArray(rawRequests) ? rawRequests : [];

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'requested':
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-300 flex items-center gap-1 font-mono text-[10px]">
            <Clock className="w-3 h-3 text-amber-600" />
            PENDING CHECKER
          </Badge>
        );
      case 'approved':
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 flex items-center gap-1 font-mono text-[10px]">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            AUTHORIZED
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-rose-50 text-rose-700 border-rose-300 flex items-center gap-1 font-mono text-[10px]">
            <XCircle className="w-3 h-3 text-rose-600" />
            REJECTED
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-slate-400 border-slate-200 text-[10px] font-mono">
            {status || 'UNKNOWN'}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Maker-Checker Policy Banner */}
      <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-800 text-amber-400 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              Maker-Checker Dual Authorization & Segregation of Duties
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 max-w-2xl">
              Transactions exceeding threshold values (such as discount overrides, inventory shrinkage variances, and capital expenditures) require explicit secondary executive authorization before journal posting.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {(['ALL', 'requested', 'approved', 'rejected'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
                statusFilter === st
                  ? 'bg-white text-slate-900 font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {st === 'ALL' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Requests Table Card */}
      <Card className="border-slate-200">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              Authorization Requests Queue ({requests?.length || 0})
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Document events queued for secondary checker sign-off
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <TableHead className="w-40">Action Type</TableHead>
                <TableHead>Reason & Justification</TableHead>
                <TableHead className="w-28 text-right">Threshold</TableHead>
                <TableHead className="w-48">Maker (Requester)</TableHead>
                <TableHead className="w-36 text-center">Status</TableHead>
                <TableHead className="w-36 text-right">Decided</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-400">
                    No approval requests found matching status filter.
                  </TableCell>
                </TableRow>
              ) : (
                requests?.map((req) => (
                  <TableRow key={req.id} className="text-xs">
                    <TableCell>
                      <div className="font-bold font-mono text-slate-900">
                        {req.actionType}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                        <FileText className="w-3 h-3" />
                        {req.documentId.slice(0, 13)}...
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-slate-700 leading-relaxed">{req.reason}</span>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold text-slate-900">
                      {req.threshold ? `৳${req.threshold.toLocaleString()}` : '—'}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-slate-800">{req.requestedByName}</div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(req.requestedAt).toLocaleString()}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {getStatusBadge(req.status)}
                    </TableCell>
                    <TableCell className="text-right">
                      {req.decidedAt ? (
                        <div>
                          <div className="text-[11px] text-slate-700 font-medium flex items-center justify-end gap-1">
                            <UserCheck className="w-3 h-3 text-emerald-600" />
                            {req.approvedByName || 'Authorized'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(req.decidedAt).toLocaleDateString()}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs italic">Awaiting checker</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
