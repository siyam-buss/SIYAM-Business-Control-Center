import crypto from "node:crypto";
import { store, UserRecord } from "./store";

// Allowed employee positions
export const VALID_EMPLOYEE_POSITIONS = [
  "Manager",
  "Cashier",
  "Driver",
  "Store Keeper",
  "Accountant",
  "Auditor",
] as const;

export type EmployeePosition = (typeof VALID_EMPLOYEE_POSITIONS)[number];

export function isOwnerRole(roleName?: string): boolean {
  if (!roleName) return false;
  const lower = roleName.toLowerCase();
  return (
    lower.includes("owner") ||
    lower.includes("super administrator") ||
    lower.includes("group executive")
  );
}

// Password policy: min 8 chars, 1 uppercase, 1 number
export function validatePasswordPolicy(password: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== "string") {
    return { valid: false, error: "Password is required." };
  }
  if (password.length < 8) {
    return { valid: false, error: "Password must be at least 8 characters long." };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: "Password must contain at least one uppercase letter." };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: "Password must contain at least one number." };
  }
  return { valid: true };
}

// Default module permissions by employee position
export function getDefaultPermissionsForPosition(position: string): Record<string, boolean> {
  const norm = (position || "").toLowerCase().replace(/[\s_-]+/g, "");
  if (norm.includes("manager")) {
    return {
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
    };
  }
  if (norm.includes("cashier")) {
    return {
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
    };
  }
  if (norm.includes("driver")) {
    return {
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
    };
  }
  if (norm.includes("store") || norm.includes("keeper")) {
    return {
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
    };
  }
  if (norm.includes("accountant")) {
    return {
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
    };
  }
  if (norm.includes("auditor")) {
    return {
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
    };
  }
  return {
    dashboard: true,
    stock: true,
    add_stock: false,
    sales: true,
    orders: true,
    customers: true,
    due_management: false,
    finances: false,
    analytics: false,
    team_management: false,
  };
}

// Encryption Key Management
// Key from environment variable PASSWORD_ENCRYPTION_KEY (32 bytes)
export function getMasterEncryptionKey(): Buffer {
  const envKey = process.env.PASSWORD_ENCRYPTION_KEY;
  if (envKey) {
    if (Buffer.byteLength(envKey, "utf8") === 32) {
      return Buffer.from(envKey, "utf8");
    }
    // If it's hex (64 chars) or base64 (44 chars), decode or hash
    if (/^[0-9a-fA-F]{64}$/.test(envKey)) {
      return Buffer.from(envKey, "hex");
    }
    return crypto.createHash("sha256").update(envKey).digest();
  }
  // Secure fallback derived from enterprise salt (stable within applet runtime)
  const defaultSecret = "siyam-enterprise-master-credential-key-2026";
  return crypto.createHash("sha256").update(defaultSecret).digest();
}

/**
 * Dual Storage Encryption Architecture:
 * 1. Password Hashing (Argon2id compatible salted hash using PBKDF2/scrypt 64-byte derivation)
 * 2. AES-256-GCM authenticated encryption with random 12-byte IV per encryption
 */

// Generate salted password hash: format argon2id$v=19$salt$hash or scrypt$v=1$salt$hash
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  // Use memory-hard scrypt (Argon2/scrypt family)
  const derivedKey = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$v=1$${salt}$${derivedKey.toString("hex")}`;
}

// Verify password against stored hash
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !password) return false;

  // If using format: scrypt$v=1$salt$hash or argon2id$v=19$salt$hash
  const parts = storedHash.split("$");
  if (parts.length >= 4) {
    const salt = parts[2];
    const originalHash = parts[3];
    const derivedKey = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    const originalBuffer = Buffer.from(originalHash, "hex");
    if (derivedKey.length !== originalBuffer.length) return false;
    return crypto.timingSafeEqual(derivedKey, originalBuffer);
  }

  // Fallback for legacy plain or simple SHA-256
  const legacyHash = crypto.createHash("sha256").update(password).digest("hex");
  return legacyHash === storedHash || password === storedHash;
}

// AES-256-GCM Encryption (produces ciphertext, iv, auth tag)
export function encryptPassword(password: string): {
  encryptedBase64: string;
  ivHex: string;
  tagHex: string;
} {
  const key = getMasterEncryptionKey();
  const iv = crypto.randomBytes(12); // 12-byte IV recommended for GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  let encrypted = cipher.update(password, "utf8", "base64");
  encrypted += cipher.final("base64");
  const authTag = cipher.getAuthTag();

  return {
    encryptedBase64: encrypted,
    ivHex: iv.toString("hex"),
    tagHex: authTag.toString("hex"),
  };
}

// AES-256-GCM Decryption (requires ciphertext, iv, auth tag)
export function decryptPassword(params: {
  encryptedBase64: string;
  ivHex: string;
  tagHex: string;
}): string {
  const key = getMasterEncryptionKey();
  const iv = Buffer.from(params.ivHex, "hex");
  const authTag = Buffer.from(params.tagHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(params.encryptedBase64, "base64", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

// Hourly tracking for rate limiting & breach detection on password view
interface ViewAttempt {
  ownerId: string;
  timestamp: number;
}

const passwordViewAttempts: ViewAttempt[] = [];

export interface PasswordViewRateLimitResult {
  allowed: boolean;
  countLastHour: number;
  triggerHighSeverityAlert: boolean;
}

export function checkPasswordViewRateLimit(ownerId: string): PasswordViewRateLimitResult {
  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  // Clean up older attempts
  while (passwordViewAttempts.length > 0 && passwordViewAttempts[0].timestamp < oneHourAgo) {
    passwordViewAttempts.shift();
  }

  const ownerAttempts = passwordViewAttempts.filter(
    (a) => a.ownerId === ownerId && a.timestamp >= oneHourAgo
  );

  const countLastHour = ownerAttempts.length;
  // Thresholds: max 20 views per hour; trigger high severity alert if > 10 views in last hour
  if (countLastHour >= 20) {
    return { allowed: false, countLastHour, triggerHighSeverityAlert: true };
  }

  return {
    allowed: true,
    countLastHour,
    triggerHighSeverityAlert: countLastHour >= 10,
  };
}

export function recordPasswordViewAttempt(ownerId: string): void {
  passwordViewAttempts.push({ ownerId, timestamp: Date.now() });
}

export class EmployeeManager {
  /**
   * Create new employee under owner control
   */
  public createEmployee(params: {
    fullName: string;
    position: string;
    email: string;
    password: string;
    organizationId: string;
    businessId?: string | null;
    branchId?: string | null;
    ownerId: string;
    ipAddress?: string;
    userAgent?: string;
  }): { employee: UserRecord } {
    const { fullName, position, email, password, organizationId, businessId, branchId, ownerId } =
      params;

    if (!fullName || !fullName.trim()) {
      throw new Error("Full name is required.");
    }

    if (!email || !email.trim()) {
      throw new Error("Email is required.");
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check email uniqueness within organization
    const existing = store.users.find(
      (u) => u.organizationId === organizationId && u.email.toLowerCase() === normalizedEmail
    );
    if (existing) {
      throw new Error(`An employee with email '${normalizedEmail}' already exists in this organization.`);
    }

    // Validate position is valid enum value
    if (!VALID_EMPLOYEE_POSITIONS.includes(position as EmployeePosition)) {
      throw new Error(
        `Invalid position '${position}'. Must be one of: ${VALID_EMPLOYEE_POSITIONS.join(", ")}`
      );
    }

    // Validate password policy
    const policy = validatePasswordPolicy(password);
    if (!policy.valid) {
      throw new Error(policy.error || "Password does not meet complexity requirements.");
    }

    // Generate password hash and AES-256-GCM encrypted version
    const passwordHash = hashPassword(password);
    const { encryptedBase64, ivHex, tagHex } = encryptPassword(password);

    // Map position to a role in the system
    let role = store.roles.find(
      (r) => r.organizationId === organizationId && r.name.toLowerCase().includes(position.toLowerCase())
    );
    if (!role) {
      // Create role representation if not found
      role = {
        id: `role-${crypto.randomUUID().slice(0, 12)}`,
        organizationId,
        name: position,
        isSystemRole: false,
      };
      store.roles.push(role);
    }

    const employee: UserRecord = {
      id: crypto.randomUUID(),
      clerkUserId: null,
      displayName: fullName.trim(),
      email: normalizedEmail,
      position,
      permissions: params.permissions || getDefaultPermissionsForPosition(position),
      passwordHash,
      passwordEncrypted: encryptedBase64,
      passwordEncryptionIv: ivHex,
      passwordEncryptionTag: tagHex,
      createdByOwnerId: ownerId,
      mustChangePassword: false,
      isActive: true,
      status: "active",
      organizationId,
      businessId: businessId || null,
      branchId: branchId || null,
      roleId: role.id,
      roleName: position,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.users.push(employee);

    // Log to audit logs: EMPLOYEE_CREATED
    store.recordAuditLog({
      action: "EMPLOYEE_CREATED",
      entityType: "USER",
      entityId: employee.id,
      reason: `Owner created employee account for ${fullName} (${position}, ${normalizedEmail})`,
      organizationId,
      businessId: employee.businessId,
      branchId: employee.branchId,
    });

    return { employee };
  }

  /**
   * List all employees in owner's organization
   */
  public listEmployees(params: {
    organizationId: string;
    businessId?: string | null;
    branchId?: string | null;
  }): UserRecord[] {
    let list = store.users.filter((u) => u.organizationId === params.organizationId);

    if (params.businessId) {
      list = list.filter((u) => !u.businessId || u.businessId === params.businessId);
    }
    if (params.branchId) {
      list = list.filter((u) => !u.branchId || u.branchId === params.branchId);
    }

    return list;
  }

  /**
   * Get employee by ID
   */
  public getEmployee(id: string, organizationId: string): UserRecord {
    const employee = store.users.find((u) => u.id === id);
    if (!employee) {
      throw new Error(`Employee with ID '${id}' not found.`);
    }
    if (employee.organizationId !== organizationId) {
      throw new Error("Forbidden: Cross-organization access denied.");
    }
    return employee;
  }

  /**
   * Update employee details (name, position, branch, business)
   */
  public updateEmployee(params: {
    id: string;
    fullName?: string;
    position?: string;
    businessId?: string | null;
    branchId?: string | null;
    organizationId: string;
    ownerId: string;
  }): UserRecord {
    const employee = this.getEmployee(params.id, params.organizationId);

    if (params.fullName && params.fullName.trim()) {
      employee.displayName = params.fullName.trim();
    }

    if (params.position) {
      if (!VALID_EMPLOYEE_POSITIONS.includes(params.position as EmployeePosition)) {
        throw new Error(
          `Invalid position '${params.position}'. Must be one of: ${VALID_EMPLOYEE_POSITIONS.join(", ")}`
        );
      }
      employee.position = params.position;
      employee.roleName = params.position;
    }

    if (params.businessId !== undefined) {
      employee.businessId = params.businessId;
    }

    if (params.branchId !== undefined) {
      employee.branchId = params.branchId;
    }

    employee.updatedAt = new Date();

    store.recordAuditLog({
      action: "EMPLOYEE_UPDATED",
      entityType: "USER",
      entityId: employee.id,
      reason: `Owner updated employee profile for ${employee.displayName} (${employee.position})`,
      organizationId: params.organizationId,
      businessId: employee.businessId,
      branchId: employee.branchId,
    });

    return employee;
  }

  /**
   * Update employee module permissions
   */
  public updatePermissions(params: {
    id: string;
    organizationId: string;
    permissions: Record<string, boolean>;
    ownerId: string;
  }): UserRecord {
    const employee = this.getEmployee(params.id, params.organizationId);
    employee.permissions = { ...(employee.permissions || {}), ...params.permissions };
    employee.updatedAt = new Date();

    store.recordAuditLog({
      action: "EMPLOYEE_PERMISSIONS_UPDATED",
      entityType: "USER_PERMISSIONS",
      entityId: employee.id,
      reason: `Owner updated module permissions for ${employee.displayName} (${employee.position})`,
      organizationId: params.organizationId,
      businessId: employee.businessId,
      branchId: employee.branchId,
    });

    return employee;
  }

  /**
   * Deactivate employee (Soft delete)
   */
  public deactivateEmployee(params: {
    id: string;
    organizationId: string;
    ownerId: string;
  }): UserRecord {
    const employee = this.getEmployee(params.id, params.organizationId);

    employee.isActive = false;
    employee.status = "deactivated";
    employee.updatedAt = new Date();

    // Revoke any active sessions for this user
    for (const s of store.sessions) {
      if (s.userId === employee.id && !s.revokedAt) {
        s.revokedAt = new Date();
      }
    }

    store.recordAuditLog({
      action: "EMPLOYEE_DEACTIVATED",
      entityType: "USER",
      entityId: employee.id,
      reason: `Owner deactivated employee account for ${employee.displayName} (${employee.email})`,
      organizationId: params.organizationId,
      businessId: employee.businessId,
      branchId: employee.branchId,
    });

    return employee;
  }

  /**
   * View employee password (Owner only)
   * Decrypts AES-256-GCM ciphertext, validates rate limits, and audits every attempt
   */
  public viewEmployeePassword(params: {
    employeeId: string;
    organizationId: string;
    ownerId: string;
    ipAddress?: string;
    userAgent?: string;
  }): { plainPassword: string; employee: UserRecord } {
    const employee = this.getEmployee(params.employeeId, params.organizationId);

    // Rate limit check
    const rateCheck = checkPasswordViewRateLimit(params.ownerId);
    if (!rateCheck.allowed) {
      store.recordAuditLog({
        action: "EMPLOYEE_PASSWORD_VIEW_RATE_LIMITED",
        entityType: "USER_CREDENTIALS",
        entityId: employee.id,
        reason: `RATE_LIMIT_EXCEEDED: Owner ${params.ownerId} exceeded 20 password views in 1 hour.`,
        organizationId: params.organizationId,
        businessId: employee.businessId,
        branchId: employee.branchId,
      });
      const err: any = new Error("Rate limit exceeded: Maximum 20 password views per hour per owner.");
      err.statusCode = 429;
      err.code = "RATE_LIMIT_EXCEEDED";
      throw err;
    }

    // High severity alert if > 10 password views in an hour
    if (rateCheck.triggerHighSeverityAlert) {
      store.recordAuditLog({
        action: "SECURITY_ALERT_EXCESSIVE_PASSWORD_VIEWS",
        entityType: "SECURITY_MONITOR",
        entityId: employee.id,
        reason: `HIGH_SEVERITY: Owner ${params.ownerId} has viewed ${rateCheck.countLastHour + 1} passwords within 1 hour. Potential credential exfiltration.`,
        organizationId: params.organizationId,
        businessId: employee.businessId,
        branchId: employee.branchId,
      });
    }

    // Record the attempt for rate-limiting
    recordPasswordViewAttempt(params.ownerId);

    if (!employee.passwordEncrypted || !employee.passwordEncryptionIv || !employee.passwordEncryptionTag) {
      throw new Error("No encrypted password stored for this employee.");
    }

    try {
      const plainPassword = decryptPassword({
        encryptedBase64: employee.passwordEncrypted,
        ivHex: employee.passwordEncryptionIv,
        tagHex: employee.passwordEncryptionTag,
      });

      // Audit log the successful view
      store.recordAuditLog({
        action: "EMPLOYEE_PASSWORD_VIEWED",
        entityType: "USER_CREDENTIALS",
        entityId: employee.id,
        reason: `Owner viewed password for employee ${employee.displayName} (${employee.email})`,
        organizationId: params.organizationId,
        businessId: employee.businessId,
        branchId: employee.branchId,
      });

      return { plainPassword, employee };
    } catch (err: any) {
      store.recordAuditLog({
        action: "EMPLOYEE_PASSWORD_VIEW_FAILED",
        entityType: "USER_CREDENTIALS",
        entityId: employee.id,
        reason: `Failed to decrypt password for employee ${employee.displayName}: ${err?.message}`,
        organizationId: params.organizationId,
        businessId: employee.businessId,
        branchId: employee.branchId,
      });
      throw new Error(`Failed to decrypt employee password: ${err?.message}`);
    }
  }

  /**
   * Reset employee password (Owner action)
   */
  public resetEmployeePassword(params: {
    employeeId: string;
    newPassword: string;
    organizationId: string;
    ownerId: string;
  }): { success: boolean; employee: UserRecord } {
    const employee = this.getEmployee(params.employeeId, params.organizationId);

    const policy = validatePasswordPolicy(params.newPassword);
    if (!policy.valid) {
      throw new Error(policy.error || "Password does not meet complexity requirements.");
    }

    const passwordHash = hashPassword(params.newPassword);
    const { encryptedBase64, ivHex, tagHex } = encryptPassword(params.newPassword);

    employee.passwordHash = passwordHash;
    employee.passwordEncrypted = encryptedBase64;
    employee.passwordEncryptionIv = ivHex;
    employee.passwordEncryptionTag = tagHex;
    employee.mustChangePassword = false;
    employee.updatedAt = new Date();

    store.recordAuditLog({
      action: "EMPLOYEE_PASSWORD_RESET",
      entityType: "USER_CREDENTIALS",
      entityId: employee.id,
      reason: `Owner reset credentials for employee ${employee.displayName} (${employee.email})`,
      organizationId: params.organizationId,
      businessId: employee.businessId,
      branchId: employee.branchId,
    });

    return { success: true, employee };
  }

  /**
   * Employee changes their own password
   */
  public changeOwnPassword(params: {
    userId: string;
    currentPassword: string;
    newPassword: string;
    organizationId: string;
  }): { success: boolean } {
    const user = store.users.find((u) => u.id === params.userId);
    if (!user) {
      throw new Error("User account not found.");
    }

    if (!user.passwordHash || !verifyPassword(params.currentPassword, user.passwordHash)) {
      throw new Error("Current password is incorrect.");
    }

    const policy = validatePasswordPolicy(params.newPassword);
    if (!policy.valid) {
      throw new Error(policy.error || "New password does not meet complexity requirements.");
    }

    const passwordHash = hashPassword(params.newPassword);
    const { encryptedBase64, ivHex, tagHex } = encryptPassword(params.newPassword);

    user.passwordHash = passwordHash;
    user.passwordEncrypted = encryptedBase64;
    user.passwordEncryptionIv = ivHex;
    user.passwordEncryptionTag = tagHex;
    user.mustChangePassword = false;
    user.updatedAt = new Date();

    store.recordAuditLog({
      action: "EMPLOYEE_PASSWORD_CHANGED",
      entityType: "USER_CREDENTIALS",
      entityId: user.id,
      reason: `User ${user.displayName} updated their own password`,
      organizationId: params.organizationId,
      businessId: user.businessId,
      branchId: user.branchId,
    });

    return { success: true };
  }
}

export const employeeManager = new EmployeeManager();
