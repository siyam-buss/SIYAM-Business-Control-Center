import { UserProfile } from './auth-context';

export type ModuleKey =
  | 'dashboard'
  | 'stock'
  | 'add_stock'
  | 'sales'
  | 'orders'
  | 'customers'
  | 'due_management'
  | 'finances'
  | 'analytics'
  | 'team_management';

export interface ModuleConfig {
  key: ModuleKey;
  name: string;
  description: string;
  routes: string[];
}

export const SYSTEM_MODULES: ModuleConfig[] = [
  {
    key: 'dashboard',
    name: 'Dashboard',
    description: 'View main dashboard',
    routes: ['/shop-dashboard', '/branch', '/business', '/executive', '/'],
  },
  {
    key: 'stock',
    name: 'Stock',
    description: 'View stock list',
    routes: ['/stock'],
  },
  {
    key: 'add_stock',
    name: 'Add Stock',
    description: 'Add new inventory',
    routes: ['/add-stock'],
  },
  {
    key: 'sales',
    name: 'Sales Entry (POS)',
    description: 'Create sales',
    routes: ['/sales/new', '/pos'],
  },
  {
    key: 'orders',
    name: 'Orders',
    description: 'View orders',
    routes: ['/orders', '/add-order', '/delivery'],
  },
  {
    key: 'customers',
    name: 'Customers',
    description: 'Manage customers',
    routes: ['/customers'],
  },
  {
    key: 'due_management',
    name: 'Due Management',
    description: 'Collect payments',
    routes: ['/due-management'],
  },
  {
    key: 'finances',
    name: 'Finances',
    description: 'View financial reports',
    routes: ['/accounting', '/forex'],
  },
  {
    key: 'analytics',
    name: 'Analytics',
    description: 'View analytics',
    routes: ['/sales'],
  },
  {
    key: 'team_management',
    name: 'Team Management',
    description: 'Manage other employees',
    routes: ['/settings/team'],
  },
];

export const DEFAULT_PERMISSIONS_BY_POSITION: Record<string, Record<ModuleKey, boolean>> = {
  MANAGER: {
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
  CASHIER: {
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
  DRIVER: {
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
  STORE_KEEPER: {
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
  ACCOUNTANT: {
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
  AUDITOR: {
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

export const OWNER_PERMISSIONS: Record<ModuleKey, boolean> = {
  dashboard: true,
  stock: true,
  add_stock: true,
  sales: true,
  orders: true,
  customers: true,
  due_management: true,
  finances: true,
  analytics: true,
  team_management: true,
};

const PERMISSIONS_STORAGE_PREFIX = 'siyam_emp_permissions_';

export function getStoredEmployeePermissions(employeeId: string, position: string): Record<ModuleKey, boolean> {
  try {
    const raw = localStorage.getItem(`${PERMISSIONS_STORAGE_PREFIX}${employeeId}`);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Failed to read permissions from localStorage', e);
  }
  return getDefaultPermissionsForPosition(position);
}

export function saveStoredEmployeePermissions(employeeId: string, permissions: Record<ModuleKey, boolean>) {
  try {
    localStorage.setItem(`${PERMISSIONS_STORAGE_PREFIX}${employeeId}`, JSON.stringify(permissions));
    window.dispatchEvent(new CustomEvent('siyam_permissions_updated', { detail: { employeeId, permissions } }));
  } catch (e) {
    console.error('Failed to save permissions to localStorage', e);
  }
}

export function getDefaultPermissionsForPosition(position: string): Record<ModuleKey, boolean> {
  const norm = (position || '').toUpperCase().replace(/[\s_-]+/g, '_');
  if (norm.includes('OWNER') || norm.includes('CHAIRMAN')) {
    return { ...OWNER_PERMISSIONS };
  }
  if (norm.includes('MANAGER')) {
    return { ...DEFAULT_PERMISSIONS_BY_POSITION.MANAGER };
  }
  if (norm.includes('CASHIER')) {
    return { ...DEFAULT_PERMISSIONS_BY_POSITION.CASHIER };
  }
  if (norm.includes('DRIVER')) {
    return { ...DEFAULT_PERMISSIONS_BY_POSITION.DRIVER };
  }
  if (norm.includes('STORE') || norm.includes('KEEPER')) {
    return { ...DEFAULT_PERMISSIONS_BY_POSITION.STORE_KEEPER };
  }
  if (norm.includes('ACCOUNTANT')) {
    return { ...DEFAULT_PERMISSIONS_BY_POSITION.ACCOUNTANT };
  }
  if (norm.includes('AUDITOR')) {
    return { ...DEFAULT_PERMISSIONS_BY_POSITION.AUDITOR };
  }
  return { ...DEFAULT_PERMISSIONS_BY_POSITION.MANAGER };
}

/**
 * Check if the active user has permission to access a specific module
 */
export function hasModulePermission(user: UserProfile | null, moduleKey: ModuleKey): boolean {
  if (!user) return false;
  if (user.role === 'OWNER') return true;

  // Check custom module permissions
  if (user.modulePermissions && typeof user.modulePermissions[moduleKey] === 'boolean') {
    return user.modulePermissions[moduleKey];
  }

  // Fallback to role / position defaults
  const defaults = getDefaultPermissionsForPosition(user.roleTitle || user.role);
  return defaults[moduleKey] ?? false;
}

/**
 * Check if user has permission to access a specific URL route path
 */
export function hasRoutePermission(user: UserProfile | null, pathname: string): { allowed: boolean; moduleName?: string } {
  if (!user) return { allowed: false, moduleName: 'Login' };
  if (user.role === 'OWNER') return { allowed: true };

  // Always allowed utility/system routes
  if (pathname === '/login' || pathname === '/access-denied' || pathname === '/settings') {
    return { allowed: true };
  }

  // Find module matching the route
  const matchingModule = SYSTEM_MODULES.find((m) =>
    m.routes.some((r) => r === pathname || (r !== '/' && pathname.startsWith(r)))
  );

  if (!matchingModule) {
    // If not specifically restricted, allow
    return { allowed: true };
  }

  const allowed = hasModulePermission(user, matchingModule.key);
  return {
    allowed,
    moduleName: matchingModule.name,
  };
}
