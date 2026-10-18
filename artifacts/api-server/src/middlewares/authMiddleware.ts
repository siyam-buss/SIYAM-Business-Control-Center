import { Request, Response, NextFunction } from "express";
import { store, SessionRecord } from "../data/store";

declare global {
  namespace Express {
    interface Request {
      session?: SessionRecord;
      userContext?: {
        id: string;
        email: string;
        displayName: string;
        roleId: string;
        roleName: string;
        organizationId: string;
        businessId?: string | null;
        branchId?: string | null;
        permissions: string[];
      };
    }
  }
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers["authorization"] || req.headers["Authorization"];
  if (typeof authHeader === "string") {
    const parts = authHeader.split(" ");
    if (parts.length === 2 && parts[0].toLowerCase() === "bearer") {
      return parts[1].trim();
    }
    return authHeader.trim();
  }
  const customHeader = req.headers["x-session-token"];
  if (typeof customHeader === "string") {
    return customHeader.trim();
  }
  return null;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);

  if (!token) {
    res.status(401).json({
      error: "Authentication required: Missing Authorization Bearer token or x-session-token header.",
      code: "AUTH_REQUIRED",
    });
    return;
  }

  const validation = store.validateSession(token);
  if (!validation.valid || !validation.session) {
    res.status(401).json({
      error: validation.error || "Invalid or expired session token.",
      code: validation.code || "INVALID_SESSION",
    });
    return;
  }

  const sess = validation.session;
  req.session = sess;
  req.userContext = {
    id: sess.userId,
    email: sess.userEmail,
    displayName: sess.userDisplayName,
    roleId: sess.roleId,
    roleName: sess.roleName,
    organizationId: sess.organizationId,
    businessId: sess.businessId,
    branchId: sess.branchId,
    permissions: sess.permissions,
  };

  next();
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const validation = store.validateSession(token);
    if (validation.valid && validation.session) {
      const sess = validation.session;
      req.session = sess;
      req.userContext = {
        id: sess.userId,
        email: sess.userEmail,
        displayName: sess.userDisplayName,
        roleId: sess.roleId,
        roleName: sess.roleName,
        organizationId: sess.organizationId,
        businessId: sess.businessId,
        branchId: sess.branchId,
        permissions: sess.permissions,
      };
    }
  }
  next();
}

export function requirePermission(permissionCode: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session) {
      res.status(401).json({
        error: "Authentication required before permission check.",
        code: "AUTH_REQUIRED",
      });
      return;
    }

    const perms = req.session.permissions || [];
    const isSuperAdmin = req.session.roleName.toLowerCase().includes("super administrator");
    const hasWildcard = perms.includes("*");
    const hasExact = perms.includes(permissionCode);

    if (!isSuperAdmin && !hasWildcard && !hasExact) {
      res.status(403).json({
        error: `Forbidden: Principal lacks required permission '${permissionCode}'.`,
        code: "PERMISSION_DENIED",
        requiredPermission: permissionCode,
      });
      return;
    }

    next();
  };
}

export function requireOwner(req: Request, res: Response, next: NextFunction): void {
  if (!req.session) {
    res.status(401).json({
      error: "Authentication required.",
      code: "AUTH_REQUIRED",
    });
    return;
  }

  const roleName = req.session.roleName.toLowerCase();
  const isOwner =
    roleName.includes("owner") ||
    roleName.includes("super administrator") ||
    roleName.includes("group executive");

  if (!isOwner) {
    res.status(403).json({
      error: "Forbidden: Only the business OWNER or Super Administrator can perform this action.",
      code: "OWNER_ROLE_REQUIRED",
    });
    return;
  }

  next();
}

export function enforceScope(scopeType: "organization" | "business" | "branch" | "warehouse") {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session) {
      res.status(401).json({ error: "Authentication required.", code: "AUTH_REQUIRED" });
      return;
    }

    const session = req.session;
    // Super administrator has global scope across all organizations and businesses
    if (session.roleName.toLowerCase().includes("super administrator")) {
      next();
      return;
    }

    if (scopeType === "organization") {
      const targetOrg = req.body?.organizationId || req.query?.organizationId || req.params?.organizationId;
      if (targetOrg && targetOrg !== session.organizationId) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target organization.",
          code: "ORG_SCOPE_DENIED",
        });
        return;
      }
    }

    if (scopeType === "business") {
      const targetBiz = req.body?.businessId || req.query?.businessId || req.params?.businessId;
      if (session.businessId && targetBiz && targetBiz !== session.businessId) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }
    }

    if (scopeType === "branch") {
      const targetBranch = req.body?.branchId || req.query?.branchId || req.params?.branchId;
      if (session.branchId && targetBranch && targetBranch !== session.branchId) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target branch.",
          code: "BRANCH_SCOPE_DENIED",
        });
        return;
      }
    }

    if (scopeType === "warehouse") {
      const targetWarehouse = req.body?.warehouseId || req.query?.warehouseId || req.params?.warehouseId;
      if (session.warehouseId && targetWarehouse && targetWarehouse !== session.warehouseId) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target warehouse.",
          code: "WAREHOUSE_SCOPE_DENIED",
        });
        return;
      }
    }

    next();
  };
}
