import React from 'react';
import {
  useListRoles,
  useListPermissions,
  useGetAccessContext,
} from '@workspace/api-client-react';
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
  ShieldCheck,
  Lock,
  Key,
  UserCheck,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import type { ScopeState } from './types';

interface SecurityTabProps {
  scope: ScopeState;
}

export const SecurityTab: React.FC<SecurityTabProps> = ({ scope }) => {
  const { data: accessContext } = useGetAccessContext();
  const { data: rawRoles } = useListRoles(
    { organizationId: scope.organizationId },
    { query: { enabled: Boolean(scope.organizationId) } }
  );
  const { data: rawPermissions } = useListPermissions();

  const roles = Array.isArray(rawRoles) ? rawRoles : [];
  const permissions = Array.isArray(rawPermissions) ? rawPermissions : [];
  const contextRoles = Array.isArray(accessContext?.roles) ? accessContext.roles : [];

  return (
    <div className="space-y-6">
      {/* Security Architecture Principle */}
      <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">
                Scoped Role-Based Access Control (RBAC) Engine
              </h2>
              <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 text-[10px] font-mono">
                VERSION {accessContext?.permissionVersion || 1}
              </Badge>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 max-w-2xl">
              Permissions are never assigned globally without context. Roles are strictly partitioned across hierarchical scopes (Organization, Business, Branch, and Warehouse) to uphold the principle of least privilege.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-2 rounded-lg border border-slate-700 text-xs">
          <Lock className="w-4 h-4 text-emerald-400" />
          <span className="text-slate-200">Session Authorization Active</span>
        </div>
      </div>

      {/* Grid: Defined Roles & Current User Assignments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Defined Roles */}
        <Card className="border-slate-200">
          <CardHeader className="p-4 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900">
              Enterprise Role Definitions ({roles?.length || 0})
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Standard system and custom organizational roles
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-slate-100">
              {roles?.map((role) => (
                <div key={role.id} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50">
                  <div>
                    <div className="font-bold text-slate-900">{role.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      ID: {role.id.slice(0, 13)}...
                    </div>
                  </div>
                  <Badge
                    variant={role.isSystemRole ? 'default' : 'outline'}
                    className={`text-[10px] font-mono ${
                      role.isSystemRole
                        ? 'bg-slate-900 text-white'
                        : 'border-slate-300 text-slate-700'
                    }`}
                  >
                    {role.isSystemRole ? 'SYSTEM ROLE' : 'CUSTOM ROLE'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Current Active User Access Scope */}
        <Card className="border-slate-200">
          <CardHeader className="p-4 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900">
              Current Executive Access Context
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Active session principal: {accessContext?.user?.displayName}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Clerk User ID:</span>
                <span className="font-mono text-[11px] text-slate-800">{accessContext?.user?.clerkUserId}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Principal Status:</span>
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px]">
                  {accessContext?.user?.status?.toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Assigned Roles:</span>
                <div className="flex flex-wrap gap-1">
                  {contextRoles.map((r) => (
                    <Badge key={r.id} className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px]">
                      {r.roleName}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="text-[11px] text-slate-500 leading-relaxed">
              Executive super administrator has full oversight across all business units with immutable audit logging on every administrative mutation.
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Permissions Matrix */}
      <Card className="border-slate-200">
        <CardHeader className="p-4 border-b border-slate-100">
          <CardTitle className="text-base font-bold text-slate-900">
            System Permission Directory ({permissions?.length || 0})
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Granular access controls enforced across API endpoints and functional subsystems
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="text-[11px] uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <TableHead className="w-48">Permission Code</TableHead>
                <TableHead className="w-36">Module</TableHead>
                <TableHead>Description & Functional Capability</TableHead>
                <TableHead className="w-28 text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {permissions?.map((perm) => (
                <TableRow key={perm.id} className="text-xs">
                  <TableCell className="font-mono font-bold text-slate-900">
                    {perm.code}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-[10px] uppercase border-slate-200 text-slate-700">
                      {perm.module}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {perm.description}
                  </TableCell>
                  <TableCell className="text-right">
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      Active
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
