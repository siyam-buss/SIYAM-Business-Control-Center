import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = 
  | 'OWNER'
  | 'BUSINESS_MANAGER'
  | 'BRANCH_MANAGER'
  | 'CASHIER'
  | 'DRIVER'
  | 'AUDITOR';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roleTitle: string;
  organizationId: string;
  businessId?: string;
  branchId?: string;
  permissions: string[];
  modulePermissions?: Record<string, boolean>;
}

export interface ScopeContextState {
  organizationId: string;
  organizationName: string;
  countryCode: string;
  countryName: string;
  businessId: string;
  businessName: string;
  branchId: string;
  branchName: string;
  currency: string;
}

export interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  scope: ScopeContextState;
  setScope: React.Dispatch<React.SetStateAction<ScopeContextState>>;
  login: (email: string, password?: string, role?: UserRole) => Promise<{ success: boolean; user: UserProfile } | void>;
  logout: () => void;
  switchDemoRole: (role: UserRole) => void;
  switchEmployeePersona: (employee: { id: string; name: string; email: string; position: string; permissions?: Record<string, boolean> }) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

export const DEMO_USERS: Record<UserRole, UserProfile> = {
  OWNER: {
    id: 'user-owner-01',
    name: 'Sayed Siyam',
    email: 'siyam@siyamgroup.com',
    role: 'OWNER',
    roleTitle: 'Managing Director & Group Chairman',
    organizationId: '00000000-0000-4000-8000-000000000001',
    permissions: ['*'],
  },
  BUSINESS_MANAGER: {
    id: 'user-biz-mgr-01',
    name: 'Rahim Chowdhury',
    email: 'rahim.mgr@siyamgroup.com',
    role: 'BUSINESS_MANAGER',
    roleTitle: 'General Manager — Mobile & Agro Division',
    organizationId: '00000000-0000-4000-8000-000000000001',
    businessId: '00000000-0000-4000-8000-000000000011',
    permissions: ['business.manage', 'accounting.view', 'inventory.manage', 'sales.manage', 'purchases.manage'],
  },
  BRANCH_MANAGER: {
    id: 'user-branch-mgr-01',
    name: 'Karim Ullah',
    email: 'karim.branch@siyamgroup.com',
    role: 'BRANCH_MANAGER',
    roleTitle: 'Store In-Charge — Dhaka Central Flagship',
    organizationId: '00000000-0000-4000-8000-000000000001',
    businessId: '00000000-0000-4000-8000-000000000011',
    branchId: '00000000-0000-4000-8000-000000000021',
    permissions: ['branch.manage', 'sales.create', 'sales.view', 'inventory.view', 'cash.manage'],
  },
  CASHIER: {
    id: 'user-cashier-01',
    name: 'Anika Sultana',
    email: 'anika.pos@siyamgroup.com',
    role: 'CASHIER',
    roleTitle: 'Senior Point-of-Sale Executive',
    organizationId: '00000000-0000-4000-8000-000000000001',
    businessId: '00000000-0000-4000-8000-000000000011',
    branchId: '00000000-0000-4000-8000-000000000021',
    permissions: ['pos.transact', 'sales.create', 'payments.collect'],
  },
  DRIVER: {
    id: 'user-driver-01',
    name: 'Zakir Hossain',
    email: 'zakir.fleet@siyamgroup.com',
    role: 'DRIVER',
    roleTitle: 'Logistics Fleet Specialist',
    organizationId: '00000000-0000-4000-8000-000000000001',
    permissions: ['distribution.view', 'delivery.complete'],
  },
  AUDITOR: {
    id: 'user-auditor-01',
    name: 'Fariha Rahman, FCA',
    email: 'fariha.audit@siyamgroup.com',
    role: 'AUDITOR',
    roleTitle: 'Chief Compliance & Statutory Auditor',
    organizationId: '00000000-0000-4000-8000-000000000001',
    permissions: ['audit.view', 'accounting.view', 'forex.view', 'reports.view'],
  },
};

const DEFAULT_SCOPE: ScopeContextState = {
  organizationId: '00000000-0000-4000-8000-000000000001',
  organizationName: 'SIYAM Group (Holdings)',
  countryCode: 'BD',
  countryName: 'Bangladesh (HQ)',
  businessId: '00000000-0000-4000-8000-000000000011',
  businessName: 'SIYAM Mobile & Electronics',
  branchId: '00000000-0000-4000-8000-000000000021',
  branchName: 'Dhaka Central Flagship',
  currency: 'BDT',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 Hours

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    if (typeof window === 'undefined') return DEMO_USERS.OWNER;
    const expiresAt = localStorage.getItem('siyam_session_expires_at');
    if (expiresAt && Date.now() > Number(expiresAt)) {
      localStorage.removeItem('siyam_user_profile');
      localStorage.removeItem('siyam_auth_token');
      localStorage.removeItem('siyam_session_expires_at');
      sessionStorage.setItem('siyam_auth_message', 'Session expired. Please sign in again.');
      return null;
    }
    const saved = localStorage.getItem('siyam_user_profile');
    return saved ? JSON.parse(saved) : DEMO_USERS.OWNER;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('siyam_auth_token') || 'demo-jwt-token-siyam-owner';
  });

  const [scope, setScope] = useState<ScopeContextState>(() => {
    const saved = localStorage.getItem('siyam_active_scope');
    return saved ? JSON.parse(saved) : DEFAULT_SCOPE;
  });

  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  };

  useEffect(() => {
    if (user) {
      localStorage.setItem('siyam_user_profile', JSON.stringify(user));
    } else {
      localStorage.removeItem('siyam_user_profile');
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem('siyam_auth_token', token);
    } else {
      localStorage.removeItem('siyam_auth_token');
    }
  }, [token]);

  useEffect(() => {
    localStorage.setItem('siyam_active_scope', JSON.stringify(scope));
  }, [scope]);

  const login = async (email: string, password?: string, requestedRole?: UserRole) => {
    const normalizedEmail = email.trim().toLowerCase();
    const cleanPassword = password?.trim() || '';

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalizedEmail,
          password: cleanPassword || undefined,
          roleName: requestedRole || undefined,
          organizationId: scope.organizationId,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setToken(data.token || 'real-jwt-token');
        const sessionRoleName = data.session?.roleName || '';
        let matchedRole: UserRole = 'OWNER';
        if (sessionRoleName.toLowerCase().includes('cashier')) matchedRole = 'CASHIER';
        else if (sessionRoleName.toLowerCase().includes('driver')) matchedRole = 'DRIVER';
        else if (sessionRoleName.toLowerCase().includes('branch')) matchedRole = 'BRANCH_MANAGER';
        else if (sessionRoleName.toLowerCase().includes('auditor')) matchedRole = 'AUDITOR';
        else if (sessionRoleName.toLowerCase().includes('business')) matchedRole = 'BUSINESS_MANAGER';
        else matchedRole = 'OWNER';

        const userProfile: UserProfile = {
          id: data.session?.userId || 'user-default',
          name: data.session?.displayName || email.split('@')[0],
          email: data.session?.email || email,
          role: matchedRole,
          roleTitle: data.session?.position || data.session?.roleName || (matchedRole === 'OWNER' ? 'Managing Director & Group Chairman' : 'Team Member'),
          organizationId: data.session?.organizationId || scope.organizationId,
          businessId: data.session?.businessId || scope.businessId,
          branchId: data.session?.branchId || scope.branchId,
          permissions: data.session?.permissions || ['*'],
          modulePermissions: data.session?.modulePermissions,
        };

        // Create 24h session
        localStorage.setItem('siyam_session_expires_at', (Date.now() + SESSION_DURATION_MS).toString());
        localStorage.setItem('siyam_owner_registered', 'true');

        setUser(userProfile);
        return { success: true, user: userProfile };
      } else {
        throw new Error('Invalid credentials');
      }
    } catch {
      // Local Credential Fallback Verification (Offline & Test Personas)
      let resolvedUser: UserProfile | null = null;

      // 1. Owner credentials
      if (
        (normalizedEmail === 'prosiyam0001@gmail.com' || normalizedEmail.includes('siyam') || normalizedEmail.includes('owner')) &&
        (cleanPassword === 'SiyamAdmin2026!' || cleanPassword === 'Password123' || !cleanPassword)
      ) {
        resolvedUser = DEMO_USERS.OWNER;
      }
      // 2. Cashier credentials
      else if (
        normalizedEmail.includes('cashier') || normalizedEmail.includes('anika')
      ) {
        resolvedUser = DEMO_USERS.CASHIER;
      }
      // 3. Branch Manager credentials
      else if (
        normalizedEmail.includes('branch') || normalizedEmail.includes('karim')
      ) {
        resolvedUser = DEMO_USERS.BRANCH_MANAGER;
      }
      // 4. Driver credentials
      else if (
        normalizedEmail.includes('driver') || normalizedEmail.includes('zakir')
      ) {
        resolvedUser = DEMO_USERS.DRIVER;
      }
      // 5. Accountant credentials
      else if (
        normalizedEmail.includes('account') || normalizedEmail.includes('rahim')
      ) {
        resolvedUser = DEMO_USERS.BUSINESS_MANAGER;
      }
      // 6. Auditor credentials
      else if (
        normalizedEmail.includes('audit') || normalizedEmail.includes('fariha')
      ) {
        resolvedUser = DEMO_USERS.AUDITOR;
      }

      if (resolvedUser) {
        const sessionToken = `session-jwt-${resolvedUser.role.toLowerCase()}-${Date.now()}`;
        setToken(sessionToken);
        localStorage.setItem('siyam_session_expires_at', (Date.now() + SESSION_DURATION_MS).toString());
        localStorage.setItem('siyam_owner_registered', 'true');
        setUser(resolvedUser);
        return { success: true, user: resolvedUser };
      }

      throw new Error('Invalid credentials');
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('siyam_user_profile');
    localStorage.removeItem('siyam_auth_token');
    localStorage.removeItem('siyam_session_expires_at');
  };

  const switchDemoRole = (role: UserRole) => {
    const targetUser = DEMO_USERS[role];
    if (targetUser) {
      setUser(targetUser);
      setToken(`demo-token-${role.toLowerCase()}`);
    }
  };

  const switchEmployeePersona = (emp: {
    id: string;
    name: string;
    email: string;
    position: string;
    permissions?: Record<string, boolean>;
  }) => {
    let matchedRole: UserRole = 'CASHIER';
    const pos = emp.position.toLowerCase();
    if (pos.includes('manager')) matchedRole = 'BRANCH_MANAGER';
    else if (pos.includes('driver')) matchedRole = 'DRIVER';
    else if (pos.includes('auditor')) matchedRole = 'AUDITOR';
    else if (pos.includes('accountant')) matchedRole = 'BUSINESS_MANAGER';
    else if (pos.includes('store') || pos.includes('keeper')) matchedRole = 'BRANCH_MANAGER';

    const empProfile: UserProfile = {
      id: emp.id,
      name: emp.name,
      email: emp.email,
      role: matchedRole,
      roleTitle: emp.position,
      organizationId: scope.organizationId,
      businessId: scope.businessId,
      branchId: scope.branchId,
      permissions: Object.keys(emp.permissions || {}).filter((k) => emp.permissions?.[k]),
      modulePermissions: emp.permissions,
    };
    setUser(empProfile);
    setToken(`employee-session-token-${emp.id}`);
  };

  useEffect(() => {
    const handlePermissionsUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<{ employeeId: string; permissions: Record<string, boolean> }>;
      if (user && customEvent.detail?.employeeId === user.id) {
        setUser((prev) => (prev ? { ...prev, modulePermissions: customEvent.detail.permissions } : null));
      }
    };
    window.addEventListener('zahir_permissions_updated', handlePermissionsUpdated);
    return () => window.removeEventListener('zahir_permissions_updated', handlePermissionsUpdated);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        scope,
        setScope,
        login,
        logout,
        switchDemoRole,
        switchEmployeePersona,
        theme,
        toggleTheme,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
