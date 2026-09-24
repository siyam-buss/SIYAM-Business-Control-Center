import React, { useState } from 'react';
import {
  useListOrganizations,
  useListBusinesses,
  useListBranches,
  useListWarehouses,
  useCreateBusiness,
  useCreateBranch,
  useCreateWarehouse,
  getListBusinessesQueryKey,
  getListBranchesQueryKey,
  getListWarehousesQueryKey,
  getGetSystemSummaryQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Building2,
  Briefcase,
  GitBranch,
  Warehouse,
  Plus,
  MapPin,
  Clock,
  Coins,
  CheckCircle2,
} from 'lucide-react';
import type { ScopeState } from './types';

interface HierarchyTabProps {
  scope: ScopeState;
  onScopeChange: (scope: ScopeState) => void;
}

export const HierarchyTab: React.FC<HierarchyTabProps> = ({ scope, onScopeChange }) => {
  const queryClient = useQueryClient();

  const { data: rawOrganizations } = useListOrganizations();
  const { data: rawBusinesses } = useListBusinesses(
    { organizationId: scope.organizationId },
    { query: { enabled: Boolean(scope.organizationId) } }
  );
  const { data: rawBranches } = useListBranches(
    { businessId: scope.businessId },
    { query: { enabled: Boolean(scope.businessId) } }
  );
  const { data: rawWarehouses } = useListWarehouses(
    {
      businessId: scope.businessId,
      branchId: scope.branchId || undefined,
    },
    { query: { enabled: Boolean(scope.businessId) } }
  );

  const organizations = Array.isArray(rawOrganizations) ? rawOrganizations : [];
  const businesses = Array.isArray(rawBusinesses) ? rawBusinesses : [];
  const branches = Array.isArray(rawBranches) ? rawBranches : [];
  const warehouses = Array.isArray(rawWarehouses) ? rawWarehouses : [];

  // Mutations
  const createBusinessMutation = useCreateBusiness({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBusinessesQueryKey({ organizationId: scope.organizationId }) });
        queryClient.invalidateQueries({ queryKey: getGetSystemSummaryQueryKey() });
        setIsNewBizOpen(false);
      },
    },
  });

  const createBranchMutation = useCreateBranch({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBranchesQueryKey({ businessId: scope.businessId }) });
        queryClient.invalidateQueries({ queryKey: getGetSystemSummaryQueryKey() });
        setIsNewBranchOpen(false);
      },
    },
  });

  const createWarehouseMutation = useCreateWarehouse({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({
          queryKey: getListWarehousesQueryKey({ businessId: scope.businessId, branchId: scope.branchId || undefined }),
        });
        queryClient.invalidateQueries({ queryKey: getGetSystemSummaryQueryKey() });
        setIsNewWarehouseOpen(false);
      },
    },
  });

  // Modal State
  const [isNewBizOpen, setIsNewBizOpen] = useState(false);
  const [bizForm, setBizForm] = useState({
    name: '',
    businessType: 'mobile' as const,
    baseCurrencyCode: 'BDT',
  });

  const [isNewBranchOpen, setIsNewBranchOpen] = useState(false);
  const [branchForm, setBranchForm] = useState({
    name: '',
    code: '',
    address: '',
    timezone: 'Asia/Dhaka',
  });

  const [isNewWarehouseOpen, setIsNewWarehouseOpen] = useState(false);
  const [whForm, setWhForm] = useState({
    name: '',
    code: '',
    branchId: '',
    warehouseType: 'warehouse' as const,
  });

  const activeOrg = organizations?.find((o) => o.id === scope.organizationId) || organizations?.[0];
  const activeBiz = businesses?.find((b) => b.id === scope.businessId) || businesses?.[0];

  return (
    <div className="space-y-6">
      {/* 1. Root Enterprise Organization Card */}
      <Card className="border-slate-200">
        <CardHeader className="p-5 pb-3 border-b border-slate-100 flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-bold text-slate-900">
                  {activeOrg?.name || 'SIYAM Group'}
                </CardTitle>
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300 text-[10px] font-mono">
                  ACTIVE
                </Badge>
              </div>
              <CardDescription className="text-xs text-slate-500">
                Root Enterprise Organization • Slug: <span className="font-mono">{activeOrg?.slug}</span>
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-slate-400" />
              <span>Base Currency: <strong>{activeOrg?.baseCurrencyCode}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>Timezone: <strong>{activeOrg?.timezone}</strong></span>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* 2. Business Entities Division */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-slate-500" />
              <span>Group Business Entities ({businesses?.length || 0})</span>
            </h3>
            <p className="text-xs text-slate-500">
              Select a business to scope branches, warehouses, and financial charts
            </p>
          </div>

          <Dialog open={isNewBizOpen} onOpenChange={setIsNewBizOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-8 gap-1.5 bg-slate-900 text-white hover:bg-slate-800 text-xs">
                <Plus className="w-3.5 h-3.5" />
                Add Business Unit
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Register New Business Unit</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div>
                  <Label className="text-xs">Business Entity Name</Label>
                  <Input
                    placeholder="e.g. SIYAM Seeds & Fertilizer Distribution"
                    value={bizForm.name}
                    onChange={(e) => setBizForm({ ...bizForm, name: e.target.value })}
                    className="text-xs h-9 mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Business Domain Type</Label>
                  <Select
                    value={bizForm.businessType}
                    onValueChange={(v: any) => setBizForm({ ...bizForm, businessType: v })}
                  >
                    <SelectTrigger className="text-xs h-9 mt-1">
                      <SelectValue placeholder="Select business domain" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mobile">Mobile Phones & Retail</SelectItem>
                      <SelectItem value="agriculture">Agriculture & Organic Farming</SelectItem>
                      <SelectItem value="mill">Grain Processing & Rice/Flour Mill</SelectItem>
                      <SelectItem value="distribution">Wholesale & Distribution</SelectItem>
                      <SelectItem value="property">Real Estate & Properties</SelectItem>
                      <SelectItem value="logistics">Transport & Logistics Fleet</SelectItem>
                      <SelectItem value="other">Other Commercial Unit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Base Currency</Label>
                  <Input
                    value={bizForm.baseCurrencyCode}
                    onChange={(e) => setBizForm({ ...bizForm, baseCurrencyCode: e.target.value.toUpperCase() })}
                    className="text-xs h-9 mt-1 font-mono uppercase"
                    maxLength={3}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setIsNewBizOpen(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={!bizForm.name || createBusinessMutation.isPending}
                  onClick={() => {
                    createBusinessMutation.mutate({
                      data: {
                        organizationId: scope.organizationId,
                        name: bizForm.name,
                        businessType: bizForm.businessType,
                        baseCurrencyCode: bizForm.baseCurrencyCode,
                        fiscalYearStart: new Date(),
                      },
                    });
                  }}
                  className="bg-slate-900 text-white"
                >
                  {createBusinessMutation.isPending ? 'Creating...' : 'Create Business'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Business Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {businesses?.map((b) => {
            const isSelected = b.id === scope.businessId;
            return (
              <div
                key={b.id}
                onClick={() => onScopeChange({ ...scope, businessId: b.id, branchId: '' })}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <Badge variant="outline" className="text-[10px] font-mono uppercase border-slate-300 text-slate-600 mb-1.5">
                      {b.businessType}
                    </Badge>
                    <div className="font-bold text-sm text-slate-900 leading-snug">{b.name}</div>
                  </div>
                  {isSelected && (
                    <Badge className="bg-indigo-600 text-white text-[10px] px-1.5">
                      ACTIVE SCOPE
                    </Badge>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span>Currency: <strong className="text-slate-700">{b.baseCurrencyCode}</strong></span>
                  <span className="flex items-center gap-1 text-emerald-600">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Operational</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Operational Branches & Warehouses Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Branches Column */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-slate-500" />
              <span>Branches ({branches?.length || 0})</span>
            </h3>

            <Dialog open={isNewBranchOpen} onOpenChange={setIsNewBranchOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1 border-slate-300">
                  <Plus className="w-3 h-3" />
                  Add Branch
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Add Branch to {activeBiz?.name}</DialogTitle>
                </DialogHeader>
                <div className="space-y-3 py-2">
                  <div>
                    <Label className="text-xs">Branch Name</Label>
                    <Input
                      placeholder="e.g. Bogura Processing Hub"
                      value={branchForm.name}
                      onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                      className="text-xs h-9 mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Branch Code</Label>
                    <Input
                      placeholder="e.g. BOG-002"
                      value={branchForm.code}
                      onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })}
                      className="text-xs h-9 mt-1 font-mono uppercase"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Physical Address</Label>
                    <Input
                      placeholder="Sherpur Road, Bogura"
                      value={branchForm.address}
                      onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
                      className="text-xs h-9 mt-1"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" size="sm" onClick={() => setIsNewBranchOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={!branchForm.name || !branchForm.code || createBranchMutation.isPending}
                    onClick={() => {
                      createBranchMutation.mutate({
                        data: {
                          businessId: scope.businessId,
                          name: branchForm.name,
                          code: branchForm.code,
                          address: branchForm.address,
                          timezone: branchForm.timezone,
                        },
                      });
                    }}
                    className="bg-slate-900 text-white"
                  >
                    {createBranchMutation.isPending ? 'Saving...' : 'Add Branch'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-2">
            {branches?.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                No branches registered for this business unit.
              </div>
            ) : (
              branches?.map((br) => {
                const isSelectedBranch = br.id === scope.branchId;
                return (
                  <div
                    key={br.id}
                    onClick={() => onScopeChange({ ...scope, branchId: isSelectedBranch ? '' : br.id })}
                    className={`p-3.5 rounded-lg border text-xs cursor-pointer transition-all ${
                      isSelectedBranch
                        ? 'border-indigo-600 bg-indigo-50/50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{br.name}</span>
                        <Badge variant="outline" className="text-[10px] font-mono text-slate-600">
                          {br.code}
                        </Badge>
                      </div>
                      <Badge className="bg-slate-100 text-slate-700 text-[10px] hover:bg-slate-100">
                        {br.status}
                      </Badge>
                    </div>
                    {br.address && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-slate-500 text-[11px]">
                        <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                        <span className="truncate">{br.address}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Warehouses Column */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Warehouse className="w-4 h-4 text-slate-500" />
              <span>Storage Facilities & Warehouses ({warehouses?.length || 0})</span>
            </h3>

            <Dialog open={isNewWarehouseOpen} onOpenChange={setIsNewWarehouseOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1 border-slate-300">
                  <Plus className="w-3 h-3" />
                  Add Facility
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Register Storage Facility</DialogTitle>
                </DialogHeader>
                <div className="space-y-3 py-2">
                  <div>
                    <Label className="text-xs">Select Operating Branch</Label>
                    <Select
                      value={whForm.branchId}
                      onValueChange={(v) => setWhForm({ ...whForm, branchId: v })}
                    >
                      <SelectTrigger className="text-xs h-9 mt-1">
                        <SelectValue placeholder="Choose branch" />
                      </SelectTrigger>
                      <SelectContent>
                        {branches?.map((br) => (
                          <SelectItem key={br.id} value={br.id} className="text-xs">
                            {br.name} ({br.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Facility Name</Label>
                    <Input
                      placeholder="e.g. Automated Grain Silo Storage"
                      value={whForm.name}
                      onChange={(e) => setWhForm({ ...whForm, name: e.target.value })}
                      className="text-xs h-9 mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Facility Code</Label>
                    <Input
                      placeholder="e.g. WH-BOG-SILO"
                      value={whForm.code}
                      onChange={(e) => setWhForm({ ...whForm, code: e.target.value.toUpperCase() })}
                      className="text-xs h-9 mt-1 font-mono uppercase"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Facility Type</Label>
                    <Select
                      value={whForm.warehouseType}
                      onValueChange={(v: any) => setWhForm({ ...whForm, warehouseType: v })}
                    >
                      <SelectTrigger className="text-xs h-9 mt-1">
                        <SelectValue placeholder="Facility type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="warehouse">Central Distribution Warehouse</SelectItem>
                        <SelectItem value="store">Store / Retail Godown</SelectItem>
                        <SelectItem value="farm_storage">Farm / Silo Bulk Storage</SelectItem>
                        <SelectItem value="mill">Mill Finished Goods Godown</SelectItem>
                        <SelectItem value="transit">Transit Hub</SelectItem>
                        <SelectItem value="other">Other Storage</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" size="sm" onClick={() => setIsNewWarehouseOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    disabled={!whForm.name || !whForm.code || !whForm.branchId || createWarehouseMutation.isPending}
                    onClick={() => {
                      createWarehouseMutation.mutate({
                        data: {
                          businessId: scope.businessId,
                          branchId: whForm.branchId,
                          name: whForm.name,
                          code: whForm.code,
                          warehouseType: whForm.warehouseType,
                        },
                      });
                    }}
                    className="bg-slate-900 text-white"
                  >
                    {createWarehouseMutation.isPending ? 'Saving...' : 'Add Facility'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="space-y-2">
            {warehouses?.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                No storage facilities assigned to this branch/business.
              </div>
            ) : (
              warehouses?.map((wh) => (
                <div
                  key={wh.id}
                  className="p-3.5 rounded-lg border border-slate-200 bg-white text-xs hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{wh.name}</span>
                      <Badge variant="outline" className="text-[10px] font-mono text-slate-600">
                        {wh.code}
                      </Badge>
                    </div>
                    <Badge className="bg-slate-100 text-slate-700 font-mono text-[10px]">
                      {wh.warehouseType}
                    </Badge>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-slate-500 text-[11px]">
                    <span>Branch ID: <span className="font-mono">{wh.branchId.slice(0, 8)}...</span></span>
                    <span className="text-emerald-600 font-medium">Ready for Stock Tracking</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
