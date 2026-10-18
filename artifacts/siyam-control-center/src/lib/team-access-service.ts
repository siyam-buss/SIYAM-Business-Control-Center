import { UserProfile } from './auth-context';

export interface ModuleDefinition {
  key: string;
  name: string;
  category: 'Operations & POS' | 'Inventory & Catalog' | 'Financials & Audit' | 'System Administration';
  route: string;
  description: string;
}

export const MODULE_REGISTRY: ModuleDefinition[] = [
  {
    key: 'dashboard',
    name: 'Shop Dashboard',
    category: 'Operations & POS',
    route: '/shop-dashboard',
    description: 'Real-time sales, order KPIs, revenue totals, and branch summaries',
  },
  {
    key: 'sales',
    name: 'Sales Entry (POS)',
    category: 'Operations & POS',
    route: '/sales/new',
    description: 'Walk-in customer checkout, multi-item invoicing, cash/card receipt generator',
  },
  {
    key: 'orders',
    name: 'Orders List',
    category: 'Operations & POS',
    route: '/orders',
    description: 'Track customer order backlog, dispatch status, and fulfillment updates',
  },
  {
    key: 'customers',
    name: 'Customer Ledger',
    category: 'Operations & POS',
    route: '/customers',
    description: 'Customer directory, purchase transaction history, and contact books',
  },
  {
    key: 'due_management',
    name: 'Due Management',
    category: 'Operations & POS',
    route: '/due-management',
    description: 'Credit receivables, debt recovery, and due payment collection records',
  },
  {
    key: 'stock',
    name: 'Stock Inventory',
    category: 'Inventory & Catalog',
    route: '/stock',
    description: 'Live physical quantities, inventory cost rates, and low stock notices',
  },
  {
    key: 'add_stock',
    name: 'Add Stock (Inward)',
    category: 'Inventory & Catalog',
    route: '/add-stock',
    description: 'Receive vendor shipments, register new SKU items, and cost batches',
  },
  {
    key: 'finances',
    name: 'Finances & Ledger',
    category: 'Financials & Audit',
    route: '/accounting',
    description: 'General ledger, charts of accounts, profit & loss, double-entry audit',
  },
  {
    key: 'analytics',
    name: 'Business Analytics',
    category: 'Financials & Audit',
    route: '/sales',
    description: 'Gross margin insights, sales performance graphs, and volume analysis',
  },
  {
    key: 'team_management',
    name: 'Team Management',
    category: 'System Administration',
    route: '/settings/team',
    description: 'Provision employee accounts, recovery credentials, and module permissions',
  },
];

export const POSITION_PRESETS: Record<string, Record<string, boolean>> = {
  Manager: {
    dashboard: true,
    stock: true,
    add_stock: true,
    sales: true,
    orders: true,
    customers: true,
    due_management: true,
    finances: true,
    analytics: true,
    team_management: false,
  },
  Cashier: {
    dashboard: false,
    stock: false,
    add_stock: false,
    sales: true,
    orders: true,
    customers: false,
    due_management: false,
    finances: false,
    analytics: false,
    team_management: false,
  },
  Driver: {
    dashboard: false,
    stock: false,
    add_stock: false,
    sales: false,
    orders: true,
    customers: false,
    due_management: false,
    finances: false,
    analytics: false,
    team_management: false,
  },
  'Store Keeper': {
    dashboard: false,
    stock: true,
    add_stock: true,
    sales: false,
    orders: false,
    customers: false,
    due_management: false,
    finances: false,
    analytics: false,
    team_management: false,
  },
  Accountant: {
    dashboard: true,
    stock: false,
    add_stock: false,
    sales: false,
    orders: false,
    customers: false,
    due_management: false,
    finances: true,
    analytics: true,
    team_management: false,
  },
  Auditor: {
    dashboard: true,
    stock: true,
    add_stock: false,
    sales: false,
    orders: true,
    customers: true,
    due_management: true,
    finances: true,
    analytics: true,
    team_management: false,
  },
};

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target?: string;
  details: string;
}

const AUDIT_STORAGE_KEY = 'zahir_security_audit_logs';
const PASSWORD_VIEW_KEY = 'zahir_pwd_view_timestamps';
const EMPLOYEE_PERMS_KEY_PREFIX = 'zahir_employee_perms_';

export function getAuditLogs(): AuditLogEntry[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function logSecurityAction(action: string, target: string, details: string, actor = 'Sayed Siyam (Owner)') {
  if (typeof window === 'undefined') return;
  const current = getAuditLogs();
  const newEntry: AuditLogEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    target,
    details,
  };
  const updated = [newEntry, ...current].slice(0, 100);
  localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new CustomEvent('zahir_audit_logged', { detail: newEntry }));
}

/**
 * Enforces rate limit of 20 password views per rolling 60-minute window
 */
export function recordPasswordView(employeeName: string): { allowed: boolean; count: number; max: number } {
  const MAX_VIEWS = 20;
  if (typeof window === 'undefined') return { allowed: true, count: 1, max: MAX_VIEWS };

  const now = Date.now();
  const oneHourAgo = now - 60 * 60 * 1000;

  const raw = localStorage.getItem(PASSWORD_VIEW_KEY);
  let timestamps: number[] = [];
  if (raw) {
    try {
      timestamps = JSON.parse(raw);
    } catch {
      timestamps = [];
    }
  }

  // Filter to rolling 1-hour window
  timestamps = timestamps.filter((t) => t > oneHourAgo);

  if (timestamps.length >= MAX_VIEWS) {
    return { allowed: false, count: timestamps.length, max: MAX_VIEWS };
  }

  timestamps.push(now);
  localStorage.setItem(PASSWORD_VIEW_KEY, JSON.stringify(timestamps));

  logSecurityAction(
    'VIEW_PLAINTEXT_PASSWORD',
    employeeName,
    `Plaintext password decrypted and displayed by Owner. Rolling hourly views: ${timestamps.length}/${MAX_VIEWS}`
  );

  return { allowed: true, count: timestamps.length, max: MAX_VIEWS };
}

export function getRollingPasswordViewCount(): number {
  if (typeof window === 'undefined') return 0;
  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  const raw = localStorage.getItem(PASSWORD_VIEW_KEY);
  if (!raw) return 0;
  try {
    const timestamps: number[] = JSON.parse(raw);
    return timestamps.filter((t) => t > oneHourAgo).length;
  } catch {
    return 0;
  }
}

/**
 * Get stored permissions for an employee ID
 */
export function getSavedPermissionsForEmployee(employeeId: string, fallbackPosition?: string): Record<string, boolean> {
  if (typeof window === 'undefined') return POSITION_PRESETS[fallbackPosition || 'Manager'] || POSITION_PRESETS.Manager;
  const raw = localStorage.getItem(`${EMPLOYEE_PERMS_KEY_PREFIX}${employeeId}`);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // ignore
    }
  }
  return POSITION_PRESETS[fallbackPosition || 'Manager'] || POSITION_PRESETS.Manager;
}

/**
 * Save custom permissions for an employee
 */
export function setSavedPermissionsForEmployee(
  employeeId: string,
  employeeName: string,
  permissions: Record<string, boolean>
) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(`${EMPLOYEE_PERMS_KEY_PREFIX}${employeeId}`, JSON.stringify(permissions));

  logSecurityAction(
    'UPDATE_MODULE_PERMISSIONS',
    employeeName,
    `Custom module access updated. Enabled modules: ${Object.entries(permissions)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(', ')}`
  );

  window.dispatchEvent(
    new CustomEvent('zahir_permissions_updated', {
      detail: { employeeId, permissions },
    })
  );
}

/**
 * Check if the active user can access a specific module key
 */
export function canUserAccessModule(user: UserProfile | null, moduleKey: string): boolean {
  if (!user) return false;
  if (user.role === 'OWNER') return true;

  // If user has specific module permissions stored on their profile
  if (user.modulePermissions && user.modulePermissions[moduleKey] !== undefined) {
    return !!user.modulePermissions[moduleKey];
  }

  // Check custom saved permissions for this user ID
  if (typeof window !== 'undefined') {
    const custom = localStorage.getItem(`${EMPLOYEE_PERMS_KEY_PREFIX}${user.id}`);
    if (custom) {
      try {
        const parsed = JSON.parse(custom);
        if (parsed[moduleKey] !== undefined) {
          return !!parsed[moduleKey];
        }
      } catch {
        // ignore
      }
    }
  }

  // Fallback to position presets
  const position = user.roleTitle || user.role;
  let presetKey = 'Cashier';
  if (position.toLowerCase().includes('manager')) presetKey = 'Manager';
  else if (position.toLowerCase().includes('driver')) presetKey = 'Driver';
  else if (position.toLowerCase().includes('auditor')) presetKey = 'Auditor';
  else if (position.toLowerCase().includes('store') || position.toLowerCase().includes('keeper')) presetKey = 'Store Keeper';
  else if (position.toLowerCase().includes('accountant')) presetKey = 'Accountant';

  const preset = POSITION_PRESETS[presetKey] || POSITION_PRESETS.Cashier;
  return !!preset[moduleKey];
}

/**
 * Map a route path to its required module key
 */
export function getModuleKeyForRoute(pathname: string): string | null {
  if (pathname === '/shop-dashboard' || pathname === '/') return 'dashboard';
  if (pathname === '/sales/new' || pathname === '/pos') return 'sales';
  if (pathname === '/orders' || pathname === '/add-order') return 'orders';
  if (pathname === '/customers') return 'customers';
  if (pathname === '/due-management') return 'due_management';
  if (pathname === '/stock') return 'stock';
  if (pathname === '/add-stock') return 'add_stock';
  if (pathname === '/accounting') return 'finances';
  if (pathname === '/sales') return 'analytics';
  if (pathname === '/settings/team') return 'team_management';
  return null;
}

/**
 * Get the initial landing route for a user based on their role and allowed modules
 */
export function getFirstAllowedRouteForUser(user: UserProfile | null): string {
  if (!user || user.role === 'OWNER') {
    return '/executive';
  }

  const roleTitle = (user.roleTitle || user.role || '').toLowerCase();

  // If Manager -> /shop-dashboard
  if (roleTitle.includes('manager')) {
    return '/shop-dashboard';
  }

  // If Cashier -> /sales/new
  if (roleTitle.includes('cashier')) {
    return '/sales/new';
  }

  // If Driver -> /delivery
  if (roleTitle.includes('driver')) {
    return '/delivery';
  }

  // If Accountant -> /accounting
  if (roleTitle.includes('accountant')) {
    return '/accounting';
  }

  // If Auditor -> /executive
  if (roleTitle.includes('auditor')) {
    return '/executive';
  }

  // If Store Keeper -> /stock
  if (roleTitle.includes('store') || roleTitle.includes('keeper')) {
    return '/stock';
  }

  // Priority fallback check
  const priorityRoutes: { key: string; route: string }[] = [
    { key: 'dashboard', route: '/shop-dashboard' },
    { key: 'sales', route: '/sales/new' },
    { key: 'orders', route: '/orders' },
    { key: 'stock', route: '/stock' },
    { key: 'customers', route: '/customers' },
    { key: 'due_management', route: '/due-management' },
    { key: 'finances', route: '/accounting' },
    { key: 'analytics', route: '/sales' },
  ];

  for (const item of priorityRoutes) {
    if (canUserAccessModule(user, item.key)) {
      return item.route;
    }
  }

  return '/shop-dashboard';
}

const OWNER_REGISTERED_KEY = 'siyam_owner_registered';

/**
 * Check if the master owner account has been registered
 */
export function isOwnerRegistered(): boolean {
  if (typeof window === 'undefined') return true;
  const regFlag = localStorage.getItem(OWNER_REGISTERED_KEY);
  if (regFlag === 'true') return true;
  if (regFlag === 'false') return false;

  // If an active user profile exists in storage, owner is treated as registered
  const existingUser = localStorage.getItem('siyam_user_profile');
  if (existingUser) return true;

  return false;
}

/**
 * Set owner registration status
 */
export function setOwnerRegistered(registered: boolean) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(OWNER_REGISTERED_KEY, registered ? 'true' : 'false');
}

