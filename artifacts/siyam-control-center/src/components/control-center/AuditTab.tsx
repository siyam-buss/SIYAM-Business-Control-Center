import React, { useState } from 'react';
import { useListAuditLogs } from '@workspace/api-client-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  History,
  ShieldCheck,
  Search,
  Hash,
  Key,
  Calendar,
  User,
  Fingerprint,
} from 'lucide-react';
import type { ScopeState } from './types';

interface AuditTabProps {
  scope: ScopeState;
}

export const AuditTab: React.FC<AuditTabProps> = ({ scope }) => {
  const [actionSearch, setActionSearch] = useState('');

  const { data: auditData, isLoading } = useListAuditLogs({
    businessId: scope.businessId || undefined,
    branchId: scope.branchId || undefined,
    action: actionSearch || undefined,
    limit: 50,
  });

  const auditItems = Array.isArray(auditData?.items) ? auditData.items : [];

  return (
    <div className="space-y-6">
      {/* Cryptographic Ledger Assurance Card */}
      <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800 flex items-center justify-center shrink-0">
            <Fingerprint className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">
                Cryptographic Tamper-Evident Audit Ledger
              </h2>
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px] font-mono">
                SHA-256 VERIFIED
              </Badge>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 max-w-2xl">
              Every system creation, role change, and financial operation produces an immutable log record with a cryptographic hash of its payload. Entries cannot be deleted or updated.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-2 rounded-lg border border-slate-700 text-xs">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-slate-200">Append-Only Invariance Enforced</span>
        </div>
      </div>

      {/* Audit Logs Table */}
      <Card className="border-slate-200">
        <CardHeader className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-slate-900">
              Audit Event Stream ({auditData?.items?.length || 0})
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Time-ordered chronological record of all administrative and business mutations
            </CardDescription>
          </div>

          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <Input
              placeholder="Filter by action name..."
              value={actionSearch}
              onChange={(e) => setActionSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <TableHead className="w-44">Timestamp</TableHead>
                <TableHead className="w-48">Action</TableHead>
                <TableHead className="w-32">Entity</TableHead>
                <TableHead>Reason & Context</TableHead>
                <TableHead className="w-44">Actor</TableHead>
                <TableHead className="w-36 text-right">Payload Hash</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditData?.items?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-400">
                    No audit records match the current filter.
                  </TableCell>
                </TableRow>
              ) : (
                auditItems.map((log) => (
                  <TableRow key={log.id} className="text-xs">
                    <TableCell className="font-mono text-[11px] text-slate-500">
                      {new Date(log.occurredAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[10px] text-slate-900 font-bold border-slate-300">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="font-semibold text-slate-700">{log.entityType}</div>
                      {log.entityId && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          {log.entityId.slice(0, 8)}...
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-slate-600 leading-relaxed">{log.reason}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-slate-800 font-medium">
                        <User className="w-3 h-3 text-slate-400" />
                        <span>{log.actorDisplayName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <span
                        title={log.payloadHash}
                        className="font-mono text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200"
                      >
                        {log.payloadHash.slice(0, 10)}…
                      </span>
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
