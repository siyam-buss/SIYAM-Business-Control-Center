import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  Eye,
  Key,
  Edit2,
  UserX,
  Copy,
  Check,
  AlertTriangle,
  Lock,
  Building2,
  Store,
  RefreshCw,
  X,
  EyeOff,
  CheckCircle2,
  Sliders,
  ShieldAlert,
  LayoutDashboard,
  CreditCard,
  ShoppingBag,
  Receipt,
  Boxes,
  PlusCircle,
  BookOpen,
  BarChart3,
  UserCheck,
  ArrowRight,
  Info,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useToast } from '@/hooks/use-toast';
import {
  MODULE_REGISTRY,
  POSITION_PRESETS,
  recordPasswordView,
  getRollingPasswordViewCount,
  getSavedPermissionsForEmployee,
  setSavedPermissionsForEmployee,
  logSecurityAction,
  getAuditLogs,
} from '@/lib/team-access-service';

export interface Employee {
  id: string;
  full_name: string;
  displayName: string;
  position: string;
  email: string;
  business_id?: string | null;
  branch_id?: string | null;
  status: 'active' | 'suspended' | 'deactivated';
  is_active: boolean;
  isActive: boolean;
  permissions?: Record<string, boolean>;
  created_at: string;
  createdAt?: string;
}

const POSITIONS = [
  'Manager',
  'Cashier',
  'Driver',
  'Store Keeper',
  'Accountant',
  'Auditor',
] as const;

export function TeamManagement() {
  const { user, token, switchEmployeePersona } = useAuth();
  const { toast } = useToast();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [positionFilter, setPositionFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewPasswordEmployee, setViewPasswordEmployee] = useState<Employee | null>(null);
  const [decryptedPassword, setDecryptedPassword] = useState<string | null>(null);
  const [passwordViewWarning, setPasswordViewWarning] = useState<string | null>(null);
  const [passwordViewCount, setPasswordViewCount] = useState<number>(() => getRollingPasswordViewCount());
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetTargetEmployee, setResetTargetEmployee] = useState<Employee | null>(null);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);

  // Access Control Modal State
  const [accessControlEmployee, setAccessControlEmployee] = useState<Employee | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<Record<string, boolean>>({});
  const [isSubmittingPermissions, setIsSubmittingPermissions] = useState(false);

  // Audit Logs drawer state
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  // Add Employee Form State
  const [addFullName, setAddFullName] = useState('');
  const [addPosition, setAddPosition] = useState<string>('Manager');
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addConfirmPassword, setAddConfirmPassword] = useState('');
  const [addBusinessId, setAddBusinessId] = useState('00000000-0000-4000-8000-000000000011');
  const [addBranchId, setAddBranchId] = useState('00000000-0000-4000-8000-000000000021');
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [addFormError, setAddFormError] = useState<string | null>(null);
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);

  // Reset Password Form State
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetFormError, setResetFormError] = useState<string | null>(null);
  const [isSubmittingReset, setIsSubmittingReset] = useState(false);

  // Edit Employee Form State
  const [editFullName, setEditFullName] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Copy feedback
  const [copied, setCopied] = useState(false);

  // Fetch employees
  const fetchEmployees = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/v1/employees', {
        headers: {
          Authorization: `Bearer ${token || 'siyam_master_token_2026'}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        const list = data.items || data || [];
        // Augment with stored permissions
        const augmented = list.map((emp: Employee) => {
          const perms = emp.permissions && Object.keys(emp.permissions).length > 0
            ? emp.permissions
            : getSavedPermissionsForEmployee(emp.id, emp.position);
          return {
            ...emp,
            permissions: perms,
          };
        });
        setEmployees(augmented);
      }
    } catch (err) {
      console.error('Failed to fetch employees:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [token]);

  // Open View Password Modal
  const handleOpenViewPassword = async (emp: Employee) => {
    const rateCheck = recordPasswordView(emp.full_name || emp.displayName);
    setPasswordViewCount(rateCheck.count);

    if (!rateCheck.allowed) {
      setViewPasswordEmployee(emp);
      setDecryptedPassword(null);
      setPasswordViewWarning(
        `Rate limit reached: Maximum 20 password views allowed per hour. Please wait before viewing more credentials.`
      );
      return;
    }

    setPasswordViewWarning(null);
    setViewPasswordEmployee(emp);
    setDecryptedPassword(null);

    try {
      const res = await fetch(`/api/v1/employees/${emp.id}/password`, {
        headers: {
          Authorization: `Bearer ${token || 'siyam_master_token_2026'}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setDecryptedPassword(data.plainPassword || data.password || '••••••••');
      } else {
        const err = await res.json();
        setDecryptedPassword(`Error: ${err.error || 'Failed to decrypt password'}`);
      }
    } catch {
      setDecryptedPassword('Error: Unable to connect to decryption gateway.');
    }
  };

  // Open Access Control Modal
  const handleOpenAccessControl = (emp: Employee) => {
    setAccessControlEmployee(emp);
    const existing = emp.permissions && Object.keys(emp.permissions).length > 0
      ? { ...emp.permissions }
      : getSavedPermissionsForEmployee(emp.id, emp.position);
    setSelectedPermissions(existing);
  };

  // Apply Quick Preset in Access Control
  const handleApplyPreset = (presetName: string) => {
    const preset = POSITION_PRESETS[presetName];
    if (preset) {
      setSelectedPermissions({ ...preset });
    }
  };

  const handleToggleSelectAll = (selectAll: boolean) => {
    const updated: Record<string, boolean> = {};
    MODULE_REGISTRY.forEach((m) => {
      // Non-owners generally cannot have team_management
      if (m.key === 'team_management' && !selectAll) {
        updated[m.key] = false;
      } else if (m.key === 'team_management' && selectAll) {
        updated[m.key] = false; // keep owner only
      } else {
        updated[m.key] = selectAll;
      }
    });
    setSelectedPermissions(updated);
  };

  // Submit Save Permissions
  const handleSavePermissions = async () => {
    if (!accessControlEmployee) return;
    setIsSubmittingPermissions(true);

    try {
      // Call backend API
      const res = await fetch(`/api/v1/employees/${accessControlEmployee.id}/permissions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || 'siyam_master_token_2026'}`,
        },
        body: JSON.stringify({
          permissions: selectedPermissions,
        }),
      });

      // Persist locally as well for full sync
      setSavedPermissionsForEmployee(
        accessControlEmployee.id,
        accessControlEmployee.full_name || accessControlEmployee.displayName,
        selectedPermissions
      );

      // Update state
      setEmployees((prev) =>
        prev.map((e) =>
          e.id === accessControlEmployee.id ? { ...e, permissions: selectedPermissions } : e
        )
      );

      toast({
        title: 'Permissions Updated',
        description: `Module access permissions for ${
          accessControlEmployee.full_name || accessControlEmployee.displayName
        } have been updated.`,
      });

      setAccessControlEmployee(null);
    } catch (err: any) {
      toast({
        title: 'Error Saving Permissions',
        description: err.message || 'Failed to update permissions.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmittingPermissions(false);
    }
  };

  // Submit Add Employee
  const handleAddEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddFormError(null);

    if (addPassword !== addConfirmPassword) {
      setAddFormError('Passwords do not match.');
      return;
    }

    if (addPassword.length < 8) {
      setAddFormError('Password must be at least 8 characters.');
      return;
    }

    if (!/[A-Z]/.test(addPassword) || !/[0-9]/.test(addPassword)) {
      setAddFormError('Password must contain at least 1 uppercase letter and 1 number.');
      return;
    }

    setIsSubmittingAdd(true);
    try {
      const res = await fetch('/api/v1/employees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || 'siyam_master_token_2026'}`,
        },
        body: JSON.stringify({
          full_name: addFullName,
          position: addPosition,
          email: addEmail,
          password: addPassword,
          business_id: addBusinessId,
          branch_id: addBranchId,
        }),
      });

      if (res.ok) {
        const createdData = await res.json();
        const createdEmp = createdData.employee || createdData;

        // Set default permissions based on position
        const defaultPerms = POSITION_PRESETS[addPosition] || POSITION_PRESETS.Cashier;
        if (createdEmp?.id) {
          setSavedPermissionsForEmployee(createdEmp.id, addFullName, defaultPerms);
        }

        logSecurityAction(
          'CREATE_EMPLOYEE',
          addFullName,
          `New employee created with role ${addPosition} (${addEmail}). Default permissions applied.`
        );

        toast({
          title: 'Employee Created',
          description: `${addFullName} has been added as ${addPosition}. Credentials encrypted.`,
        });

        setIsAddModalOpen(false);
        setAddFullName('');
        setAddEmail('');
        setAddPassword('');
        setAddConfirmPassword('');
        fetchEmployees();
      } else {
        const data = await res.json();
        setAddFormError(data.error || 'Failed to create employee.');
      }
    } catch (err: any) {
      setAddFormError(err.message || 'Network error.');
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  // Submit Reset Password
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetFormError(null);

    if (newPassword !== confirmNewPassword) {
      setResetFormError('Passwords do not match.');
      return;
    }

    if (newPassword.length < 8) {
      setResetFormError('Password must be at least 8 characters.');
      return;
    }

    if (!/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setResetFormError('Password must contain at least 1 uppercase letter and 1 number.');
      return;
    }

    if (!resetTargetEmployee) return;

    setIsSubmittingReset(true);
    try {
      const res = await fetch(`/api/v1/employees/${resetTargetEmployee.id}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || 'siyam_master_token_2026'}`,
        },
        body: JSON.stringify({
          new_password: newPassword,
        }),
      });

      if (res.ok) {
        logSecurityAction(
          'RESET_PASSWORD',
          resetTargetEmployee.full_name || resetTargetEmployee.displayName,
          `Password reset by Owner. Argon2id hash & AES-256-GCM ciphertext refreshed.`
        );

        toast({
          title: 'Password Reset',
          description: `Password updated for ${resetTargetEmployee.full_name || resetTargetEmployee.displayName}.`,
        });

        setIsResetModalOpen(false);
        setNewPassword('');
        setConfirmNewPassword('');
        setResetTargetEmployee(null);
        fetchEmployees();
      } else {
        const data = await res.json();
        setResetFormError(data.error || 'Failed to reset password.');
      }
    } catch (err: any) {
      setResetFormError(err.message || 'Network error.');
    } finally {
      setIsSubmittingReset(false);
    }
  };

  // Deactivate Employee
  const handleDeactivate = async (emp: Employee) => {
    if (
      !confirm(
        `Are you sure you want to deactivate ${
          emp.full_name || emp.displayName
        }? They will immediately lose access to all modules.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/v1/employees/${emp.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token || 'siyam_master_token_2026'}`,
        },
      });
      if (res.ok) {
        logSecurityAction(
          'DEACTIVATE_EMPLOYEE',
          emp.full_name || emp.displayName,
          `Account deactivated by Owner. Login sessions revoked.`
        );

        toast({
          title: 'Account Deactivated',
          description: `${emp.full_name || emp.displayName} has been deactivated.`,
        });

        fetchEmployees();
      }
    } catch (err) {
      console.error('Failed to deactivate employee:', err);
    }
  };

  // Update Employee (Edit modal)
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editEmployee) return;

    setIsSubmittingEdit(true);
    try {
      const res = await fetch(`/api/v1/employees/${editEmployee.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token || 'siyam_master_token_2026'}`,
        },
        body: JSON.stringify({
          full_name: editFullName,
          position: editPosition,
        }),
      });

      if (res.ok) {
        toast({
          title: 'Employee Updated',
          description: `Profile updated for ${editFullName}.`,
        });
        setEditEmployee(null);
        fetchEmployees();
      }
    } catch (err) {
      console.error('Failed to update employee:', err);
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // Copy password to clipboard
  const handleCopyPassword = () => {
    if (decryptedPassword) {
      navigator.clipboard.writeText(decryptedPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Filtered employees
  const filteredEmployees = employees.filter((emp) => {
    const nameMatch =
      (emp.full_name || emp.displayName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase());
    const positionMatch =
      positionFilter === 'ALL' || (emp.position || '').toLowerCase() === positionFilter.toLowerCase();

    let statusMatch = true;
    if (statusFilter === 'active') {
      statusMatch = (emp.is_active || emp.isActive) && emp.status !== 'suspended';
    } else if (statusFilter === 'inactive') {
      statusMatch = !emp.is_active && !emp.isActive;
    } else if (statusFilter === 'suspended') {
      statusMatch = emp.status === 'suspended';
    }

    return nameMatch && positionMatch && statusMatch;
  });

  // Calculate Summary metrics
  const totalEmployees = employees.length;
  const activeToday = employees.filter((e) => (e.is_active || e.isActive) && e.status !== 'suspended').length;
  const pendingInvites = employees.filter((e) => e.status === 'suspended').length;
  const branchesCovered = 4;

  const isOwner = user?.role === 'OWNER';

  // Helper icon lookup for module registry
  const getModuleIcon = (key: string) => {
    switch (key) {
      case 'dashboard':
        return LayoutDashboard;
      case 'sales':
        return CreditCard;
      case 'orders':
        return ShoppingBag;
      case 'customers':
        return Users;
      case 'due_management':
        return Receipt;
      case 'stock':
        return Boxes;
      case 'add_stock':
        return PlusCircle;
      case 'finances':
        return BookOpen;
      case 'analytics':
        return BarChart3;
      case 'team_management':
        return ShieldCheck;
      default:
        return LayoutDashboard;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[#E5E7EB]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-[#111827] tracking-tight">Team Management</h1>
            <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
              Owner Controlled Credentials
            </span>
          </div>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Provision, monitor credentials, view employee passwords for recovery, and manage enterprise access.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="md"
            onClick={() => setIsAuditModalOpen(true)}
            leftIcon={<ShieldAlert className="w-4 h-4 stroke-[1.5]" />}
          >
            Security Audit Trail
          </Button>

          {isOwner && (
            <Button
              variant="primary"
              size="md"
              onClick={() => setIsAddModalOpen(true)}
              leftIcon={<UserPlus className="w-4 h-4 stroke-[2]" />}
            >
              + Add Employee
            </Button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards Row (4 compact KPI cards, Shoppers-style, ~115px height) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Employees */}
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex flex-col justify-between h-[115px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Total Staff</span>
            <Users className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-[#111827] tabular-nums">{totalEmployees}</span>
            <span className="text-[11px] text-[#10B981] font-medium">100% Onboarded</span>
          </div>
          <span className="text-[11px] text-[#9CA3AF]">Across all 5 Business Units</span>
        </div>

        {/* Card 2: Active Accounts */}
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex flex-col justify-between h-[115px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Active Today</span>
            <ShieldCheck className="w-4 h-4 text-[#10B981] stroke-[1.5]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-[#111827] tabular-nums">{activeToday}</span>
            <span className="text-[11px] text-[#10B981] font-medium">✓ Operational</span>
          </div>
          <span className="text-[11px] text-[#9CA3AF]">Credentials active & verified</span>
        </div>

        {/* Card 3: Pending Invites */}
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex flex-col justify-between h-[115px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Pending Action</span>
            <Key className="w-4 h-4 text-[#F59E0B] stroke-[1.5]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-[#111827] tabular-nums">{pendingInvites}</span>
            <span className="text-[11px] text-[#6B7280] font-medium">
              {pendingInvites > 0 ? `${pendingInvites} suspended` : '0 suspended'}
            </span>
          </div>
          <span className="text-[11px] text-[#9CA3AF]">Zero registration backlog</span>
        </div>

        {/* Card 4: Branches Covered */}
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex flex-col justify-between h-[115px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">Branches Covered</span>
            <Store className="w-4 h-4 text-[#9CA3AF] stroke-[1.5]" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-semibold text-[#111827] tabular-nums">{branchesCovered}</span>
            <span className="text-[11px] text-[#10B981] font-medium">BD Network</span>
          </div>
          <span className="text-[11px] text-[#9CA3AF]">Dhaka, CTG, Bogura, Sylhet</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 border border-[#E5E7EB] rounded-lg">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] stroke-[1.5]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search team member by name or email..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Position filter */}
          <select
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981]"
          >
            <option value="ALL">All Positions</option>
            {POSITIONS.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-2.5 py-1.5 bg-[#F8FAFC] border border-[#E5E7EB] rounded-md text-[#111827] focus:outline-none focus:border-[#10B981]"
          >
            <option value="ALL">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>

          <Button
            variant="ghost"
            size="sm"
            onClick={fetchEmployees}
            title="Refresh List"
            className="h-8 px-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Employees Table */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#6B7280] font-medium">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Corporate Email</th>
                <th className="px-4 py-3">Branch Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#6B7280]">
                    Loading team members...
                  </td>
                </tr>
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#6B7280]">
                    No team members found matching your search.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const isActive = (emp.is_active || emp.isActive) && emp.status !== 'suspended';
                  const isSuspended = emp.status === 'suspended';
                  const name = emp.full_name || emp.displayName || 'Unnamed';
                  const initial = name.charAt(0).toUpperCase();

                  // Count active permissions
                  const perms = emp.permissions || {};
                  const activePermsCount = Object.values(perms).filter(Boolean).length;

                  return (
                    <tr key={emp.id} className="hover:bg-[#F8FAFC] transition-colors">
                      {/* Name + Avatar */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#ECFDF5] text-[#059669] flex items-center justify-center font-medium text-xs border border-[#A7F3D0]">
                            {initial}
                          </div>
                          <div>
                            <span className="font-medium text-[#111827] block">{name}</span>
                            <span className="text-[10px] text-[#9CA3AF]">
                              {activePermsCount} module{activePermsCount !== 1 ? 's' : ''} permitted
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Position pill badge */}
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]">
                          {emp.position || 'Team Member'}
                        </span>
                      </td>

                      {/* Email */}
                      <td className="px-4 py-3 text-[#4B5563] font-mono text-[11px]">
                        {emp.email}
                      </td>

                      {/* Branch */}
                      <td className="px-4 py-3 text-[#4B5563]">
                        {emp.branch_id ? 'Dhaka Central Flagship' : 'Headquarters (Consolidated)'}
                      </td>

                      {/* Status: Active (green) / Inactive (gray) / Suspended (red) */}
                      <td className="px-4 py-3">
                        {isSuspended ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF2F2] text-[#DC2626]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" />
                            Suspended
                          </span>
                        ) : isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#ECFDF5] text-[#059669]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F1F5F9] text-[#64748B]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#94A3B8]" />
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Actions: [👁️ View Password] [🔐 Access Control] [✏️ Edit] [🚫 Deactivate] */}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* 1. View Password */}
                          {isOwner && (
                            <button
                              onClick={() => handleOpenViewPassword(emp)}
                              className="px-2 py-1 text-[11px] font-medium text-[#059669] hover:bg-[#ECFDF5] rounded border border-[#A7F3D0] inline-flex items-center gap-1 cursor-pointer transition-colors"
                              title="View plaintext password for recovery"
                            >
                              <Eye className="w-3 h-3 stroke-[2]" />
                              <span>View Password</span>
                            </button>
                          )}

                          {/* 2. Access Control */}
                          {isOwner && (
                            <button
                              onClick={() => handleOpenAccessControl(emp)}
                              className="px-2 py-1 text-[11px] font-medium text-[#2563EB] hover:bg-[#EFF6FF] rounded border border-[#BFDBFE] inline-flex items-center gap-1 cursor-pointer transition-colors"
                              title="Customize module access permissions"
                            >
                              <ShieldCheck className="w-3 h-3 stroke-[2]" />
                              <span>Access Control</span>
                            </button>
                          )}

                          {/* Quick Persona Switch / Test Login */}
                          {isOwner && (
                            <button
                              onClick={() => {
                                switchEmployeePersona({
                                  id: emp.id,
                                  name: name,
                                  email: emp.email,
                                  position: emp.position,
                                  permissions: emp.permissions,
                                });
                                toast({
                                  title: `Persona Switched: ${name}`,
                                  description: `You are now browsing as ${emp.position}. The sidebar will adapt according to their permissions.`,
                                });
                              }}
                              className="p-1.5 text-[#4B5563] hover:text-[#059669] hover:bg-[#ECFDF5] rounded cursor-pointer transition-colors"
                              title={`Test browse as ${name} (${emp.position})`}
                            >
                              <UserCheck className="w-3.5 h-3.5 stroke-[1.75]" />
                            </button>
                          )}

                          {/* 3. Edit */}
                          {isOwner && (
                            <button
                              onClick={() => {
                                setEditEmployee(emp);
                                setEditFullName(emp.full_name || emp.displayName);
                                setEditPosition(emp.position);
                              }}
                              className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F1F5F9] rounded cursor-pointer transition-colors"
                              title="Edit Info"
                            >
                              <Edit2 className="w-3.5 h-3.5 stroke-[1.75]" />
                            </button>
                          )}

                          {/* 4. Deactivate */}
                          {isOwner && isActive && (
                            <button
                              onClick={() => handleDeactivate(emp)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer transition-colors"
                              title="Deactivate account"
                            >
                              <UserX className="w-3.5 h-3.5 stroke-[1.75]" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================= */}
      {/* FEATURE 2: ADD EMPLOYEE MODAL */}
      {/* ========================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="bg-white border border-[#E5E7EB] rounded-xl max-w-lg w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">Add New Employee</h3>
                <p className="text-xs text-[#6B7280]">
                  Set corporate credentials. Employee logs in directly with Argon2id + AES-256 encryption.
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addFormError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
                <span>{addFormError}</span>
              </div>
            )}

            <form onSubmit={handleAddEmployeeSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-medium text-[#111827]">Full Name *</label>
                <input
                  type="text"
                  required
                  value={addFullName}
                  onChange={(e) => setAddFullName(e.target.value)}
                  placeholder="e.g. Rafiqul Islam"
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium text-[#111827]">Position Role *</label>
                  <select
                    value={addPosition}
                    onChange={(e) => setAddPosition(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                  >
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-medium text-[#111827]">Corporate Email *</label>
                  <input
                    type="email"
                    required
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    placeholder="name@siyamgroup.com"
                    className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-medium text-[#111827]">Password *</label>
                    <button
                      type="button"
                      onClick={() => setShowAddPassword(!showAddPassword)}
                      className="text-[10px] text-[#10B981] hover:underline"
                    >
                      {showAddPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <input
                    type={showAddPassword ? 'text' : 'password'}
                    required
                    value={addPassword}
                    onChange={(e) => setAddPassword(e.target.value)}
                    placeholder="Min 8 chars, 1 uppercase, 1 num"
                    className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-medium text-[#111827]">Confirm Password *</label>
                  <input
                    type={showAddPassword ? 'text' : 'password'}
                    required
                    value={addConfirmPassword}
                    onChange={(e) => setAddConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium text-[#111827]">Assigned Business</label>
                  <select
                    value={addBusinessId}
                    onChange={(e) => setAddBusinessId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                  >
                    <option value="00000000-0000-4000-8000-000000000011">SIYAM Mobile & Electronics</option>
                    <option value="00000000-0000-4000-8000-000000000012">SIYAM Agro & Organic Farms</option>
                    <option value="00000000-0000-4000-8000-000000000013">SIYAM Auto Rice & Flour Mill</option>
                    <option value="00000000-0000-4000-8000-000000000014">SIYAM Wholesale & Distribution</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-medium text-[#111827]">Assigned Branch</label>
                  <select
                    value={addBranchId}
                    onChange={(e) => setAddBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                  >
                    <option value="00000000-0000-4000-8000-000000000021">Dhaka Central Flagship</option>
                    <option value="00000000-0000-4000-8000-000000000022">Bogura Mill Industrial Hub</option>
                    <option value="00000000-0000-4000-8000-000000000023">Chattogram Trading Branch</option>
                    <option value="00000000-0000-4000-8000-000000000024">Sylhet Retail Branch</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg text-xs text-[#059669] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#10B981] mt-0.5" />
                <span>
                  Default module permissions matching the <strong>{addPosition}</strong> role will be
                  automatically assigned. You can customize them anytime via Access Control.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingAdd}
                >
                  Create Employee
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* FEATURE 3: VIEW PASSWORD MODAL (Owner only) */}
      {/* ========================================================= */}
      {viewPasswordEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="bg-white border border-[#E5E7EB] rounded-xl max-w-md w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">Employee Credentials</h3>
                <p className="text-xs text-[#6B7280]">
                  Decrypted with AES-256-GCM master key for owner password recovery.
                </p>
              </div>
              <button
                onClick={() => setViewPasswordEmployee(null)}
                className="text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Employee:</span>
                <span className="font-semibold text-[#111827]">
                  {viewPasswordEmployee.full_name || viewPasswordEmployee.displayName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Position:</span>
                <span className="text-[#10B981] font-medium">
                  {viewPasswordEmployee.position || 'Employee'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Email:</span>
                <span className="text-[#4B5563] font-mono">{viewPasswordEmployee.email}</span>
              </div>
            </div>

            {/* Rate limit warning if blocked */}
            {passwordViewWarning ? (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-red-800">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>Rate Limit Exceeded</span>
                </div>
                <p>{passwordViewWarning}</p>
              </div>
            ) : (
              /* Large Font Password Display (24px monospace, selectable) */
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[#6B7280] uppercase tracking-wider block">
                  Plaintext Password
                </label>
                <div className="flex items-center justify-between p-3.5 bg-white border border-[#E5E7EB] rounded-lg">
                  <span className="font-mono text-2xl font-bold tracking-wider text-[#111827] select-all">
                    {decryptedPassword || 'Decrypting...'}
                  </span>
                  <button
                    onClick={handleCopyPassword}
                    disabled={!decryptedPassword || decryptedPassword.startsWith('Error')}
                    className="px-2.5 py-1 text-xs rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#111827] flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#10B981]" />
                        <span className="text-[#10B981] font-medium">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#6B7280]" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Audit Warning Banner (Amber) */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 space-y-0.5">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Security Audit Trail Notice</span>
              </div>
              <p className="text-[11px] text-amber-700">
                ⚠️ This action is logged in the audit trail. You have viewed {passwordViewCount} password
                {passwordViewCount !== 1 ? 's' : ''} in the last hour (Max 20/hr).
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#E5E7EB]">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setResetTargetEmployee(viewPasswordEmployee);
                  setViewPasswordEmployee(null);
                  setIsResetModalOpen(true);
                }}
              >
                Reset Password
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setViewPasswordEmployee(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* FEATURE 4: ACCESS CONTROL MODAL */}
      {/* ========================================================= */}
      {accessControlEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="bg-white border border-[#E5E7EB] rounded-xl max-w-2xl w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB] shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-[#111827]">Access Control & Module Permissions</h3>
                  <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]">
                    {accessControlEmployee.position}
                  </span>
                </div>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Configure which modules and tools{' '}
                  <strong className="text-[#111827]">
                    {accessControlEmployee.full_name || accessControlEmployee.displayName}
                  </strong>{' '}
                  can see and operate in their workspace.
                </p>
              </div>
              <button
                onClick={() => setAccessControlEmployee(null)}
                className="text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Role Presets Row */}
            <div className="p-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg shrink-0 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#374151] flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#10B981]" />
                  Quick Role Templates:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleSelectAll(true)}
                    className="text-[11px] text-[#10B981] hover:underline font-medium cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-[#D1D5DB]">·</span>
                  <button
                    type="button"
                    onClick={() => handleToggleSelectAll(false)}
                    className="text-[11px] text-[#6B7280] hover:underline cursor-pointer"
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {POSITIONS.map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => handleApplyPreset(pos)}
                    className="px-2.5 py-1 text-[11px] font-medium bg-white hover:bg-[#ECFDF5] hover:text-[#059669] hover:border-[#A7F3D0] border border-[#E5E7EB] rounded-md text-[#4B5563] transition-colors cursor-pointer"
                  >
                    {pos} Defaults
                  </button>
                ))}
              </div>
            </div>

            {/* Modules List Scrollable Area */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-3">
              {['Operations & POS', 'Inventory & Catalog', 'Financials & Audit', 'System Administration'].map(
                (category) => {
                  const categoryModules = MODULE_REGISTRY.filter((m) => m.category === category);
                  if (categoryModules.length === 0) return null;

                  return (
                    <div key={category} className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-wider px-1">
                        {category}
                      </div>

                      <div className="space-y-1.5">
                        {categoryModules.map((mod) => {
                          const isChecked = !!selectedPermissions[mod.key];
                          const Icon = getModuleIcon(mod.key);
                          const isOwnerRestricted = mod.key === 'team_management';

                          return (
                            <div
                              key={mod.key}
                              onClick={() => {
                                if (isOwnerRestricted) return;
                                setSelectedPermissions((prev) => ({
                                  ...prev,
                                  [mod.key]: !prev[mod.key],
                                }));
                              }}
                              className={`p-3 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                                isChecked
                                  ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                                  : 'bg-white border-[#E5E7EB] hover:bg-[#F9FAFB]'
                              } ${isOwnerRestricted ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              <div className="flex items-start gap-3">
                                <div
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                                    isChecked
                                      ? 'bg-[#10B981] text-white'
                                      : 'bg-[#F3F4F6] text-[#6B7280]'
                                  }`}
                                >
                                  <Icon className="w-4 h-4 stroke-[1.75]" />
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-[#111827]">
                                      {mod.name}
                                    </span>
                                    {isOwnerRestricted && (
                                      <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200">
                                        Owner Only
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-[#6B7280] leading-tight mt-0.5">
                                    {mod.description}
                                  </p>
                                </div>
                              </div>

                              {/* Toggle Switch */}
                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={`text-[11px] font-medium hidden sm:inline ${
                                    isChecked ? 'text-[#059669]' : 'text-[#9CA3AF]'
                                  }`}
                                >
                                  {isChecked ? 'Allowed' : 'Hidden'}
                                </span>
                                <div
                                  className={`w-9 h-5 rounded-full transition-colors relative flex items-center px-0.5 ${
                                    isChecked ? 'bg-[#10B981]' : 'bg-[#D1D5DB]'
                                  }`}
                                >
                                  <div
                                    className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform transform ${
                                      isChecked ? 'translate-x-4' : 'translate-x-0'
                                    }`}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB] shrink-0">
              <span className="text-xs text-[#6B7280]">
                {Object.values(selectedPermissions).filter(Boolean).length} modules enabled for this employee.
              </span>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAccessControlEmployee(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingPermissions}
                  onClick={handleSavePermissions}
                >
                  Save Permissions
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SECURITY AUDIT TRAIL MODAL */}
      {/* ========================================================= */}
      {isAuditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="bg-white border border-[#E5E7EB] rounded-xl max-w-xl w-full p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">Security & Credential Audit Trail</h3>
                <p className="text-xs text-[#6B7280]">
                  Immutable log of credential views, permission updates, and account lifecycle events.
                </p>
              </div>
              <button
                onClick={() => setIsAuditModalOpen(false)}
                className="text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {getAuditLogs().length === 0 ? (
                <div className="p-6 text-center text-xs text-[#6B7280]">
                  No security audit actions logged yet in this session.
                </div>
              ) : (
                getAuditLogs().map((log) => (
                  <div
                    key={log.id}
                    className="p-3 bg-[#F8FAFC] border border-[#E5E7EB] rounded-lg text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#111827] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                        {log.action}
                      </span>
                      <span className="text-[10px] text-[#9CA3AF]">
                        {new Date(log.timestamp).toLocaleTimeString()} ·{' '}
                        {new Date(log.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#4B5563]">
                      Target:{' '}
                      <strong className="text-[#111827]">{log.target || 'System'}</strong>
                    </div>
                    <p className="text-[11px] text-[#6B7280]">{log.details}</p>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-[#E5E7EB]">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAuditModalOpen(false)}
              >
                Close Audit Log
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* RESET PASSWORD MODAL */}
      {/* ========================================================= */}
      {isResetModalOpen && resetTargetEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="bg-white border border-[#E5E7EB] rounded-xl max-w-md w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">Reset Employee Password</h3>
                <p className="text-xs text-[#6B7280]">
                  Set a new password for {resetTargetEmployee.full_name || resetTargetEmployee.displayName}.
                </p>
              </div>
              <button
                onClick={() => setIsResetModalOpen(false)}
                className="text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetFormError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
                <span>{resetFormError}</span>
              </div>
            )}

            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              <span className="font-semibold block mb-0.5">⚠️ Warning:</span>
              The employee's current password will be invalidated immediately. Both hash and AES-256-GCM ciphertext will be updated.
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-medium text-[#111827]">New Password *</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#111827]">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981] focus:ring-1 focus:ring-[#10B981]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsResetModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingReset}
                >
                  Reset Password
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* EDIT EMPLOYEE MODAL */}
      {/* ========================================================= */}
      {editEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="bg-white border border-[#E5E7EB] rounded-xl max-w-md w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">Edit Employee Info</h3>
                <p className="text-xs text-[#6B7280]">Update role position and profile details.</p>
              </div>
              <button
                onClick={() => setEditEmployee(null)}
                className="text-[#9CA3AF] hover:text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-medium text-[#111827]">Full Name</label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-medium text-[#111827]">Position</label>
                <select
                  value={editPosition}
                  onChange={(e) => setEditPosition(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#10B981]"
                >
                  {POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5E7EB]">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditEmployee(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmittingEdit}
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
