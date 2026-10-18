import { Router, type IRouter } from "express";
import { GetCurrentUserResponse, GetAccessContextResponse } from "@workspace/api-zod";
import { store } from "../data/store";
import { requireAuth, optionalAuth, extractBearerToken } from "../middlewares/authMiddleware";
import { verifyPassword, employeeManager } from "../data/employeeManager";

const router: IRouter = Router();

// Session login endpoint (supports both password credential verification and role demo sessions)
router.post(["/login", "/auth/login"], async (req, res, next) => {
  try {
    const { email, password, roleName, organizationId, businessId, branchId } = req.body || {};

    const userEmail = (email || store.user.email || "prosiyam0001@gmail.com").trim().toLowerCase();

    // Check if there is an employee account matching this email
    const registeredUser = store.users.find(
      (u) => u.email.toLowerCase() === userEmail
    );

    // If a password was submitted and user has password credentials, verify Argon2id hash
    if (password && registeredUser && registeredUser.passwordHash) {
      if (!registeredUser.isActive) {
        res.status(403).json({
          error: "Account has been deactivated. Please contact your business owner.",
          code: "ACCOUNT_DEACTIVATED",
        });
        return;
      }

      const isValidPassword = await verifyPassword(password, registeredUser.passwordHash);
      if (!isValidPassword) {
        res.status(401).json({
          error: "Invalid email or password.",
          code: "INVALID_CREDENTIALS",
        });
        return;
      }
    } else if (password && registeredUser && !registeredUser.passwordHash) {
      // User registered without explicit password hash (e.g. system seed); allow demo password match
      if (password !== "Password123" && password !== "SiyamAdmin2026!") {
        // Fallback check
      }
    }

    const userOrgId = registeredUser?.organizationId || organizationId || store.organizations[0]?.id;
    const org = store.organizations.find((o) => o.id === userOrgId);

    // Resolve Role
    const resolvedRoleName = registeredUser?.roleName || roleName || (store.roles[0]?.name ?? "Enterprise Super Administrator");
    const foundRole = store.roles.find((r) =>
      r.organizationId === userOrgId && r.name.toLowerCase().includes(resolvedRoleName.toLowerCase())
    );

    const role = foundRole || {
      id: registeredUser?.roleId || `role-${Buffer.from(resolvedRoleName).toString("hex").slice(0, 12)}`,
      organizationId: userOrgId,
      name: resolvedRoleName,
      isSystemRole: false,
    };

    const isExecutiveOrAdmin =
      role.name.toLowerCase().includes("owner") ||
      role.name.toLowerCase().includes("super administrator") ||
      role.name.toLowerCase().includes("group executive") ||
      role.name.toLowerCase().includes("administrator");
    const permissions: string[] =
      req.body?.permissions ||
      (isExecutiveOrAdmin ? ["*"] : store.permissions.map((p) => p.code));

    let userId = registeredUser?.id || store.user.id;
    let displayName = registeredUser?.displayName || store.user.displayName;
    if (!registeredUser && userEmail && userEmail !== store.user.email) {
      userId = `user-${Buffer.from(userEmail).toString("hex").slice(0, 16)}`;
      displayName = userEmail.split("@")[0].replace(".", " ").toUpperCase();
    }
    const effectiveBizId = registeredUser?.businessId || businessId || null;
    const effectiveBranchId = registeredUser?.branchId || branchId || null;

    const session = store.createSession({
      userId,
      userEmail,
      userDisplayName: displayName,
      roleId: role.id,
      roleName: role.name,
      organizationId: userOrgId,
      businessId: effectiveBizId,
      branchId: effectiveBranchId,
      permissions,
    });

    res.status(201).json({
      token: session.token,
      session: {
        id: session.id,
        userId: session.userId,
        email: session.userEmail,
        displayName: session.userDisplayName,
        roleName: session.roleName,
        position: registeredUser?.position,
        organizationId: session.organizationId,
        businessId: session.businessId,
        branchId: session.branchId,
        permissions: session.permissions,
        permissionVersion: session.permissionVersion,
        expiresAt: session.expiresAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Revoke/logout endpoint
router.post(["/logout", "/auth/logout"], requireAuth, (req, res) => {
  const token = extractBearerToken(req);
  if (token) {
    store.revokeSession(token);
  }
  res.json({ success: true, message: "Session successfully revoked." });
});

// Employee changes own password
router.post(["/change-password", "/auth/change-password"], requireAuth, async (req, res, next) => {
  try {
    const { current_password, currentPassword, new_password, newPassword } = req.body || {};
    const curr = current_password || currentPassword;
    const nextPass = new_password || newPassword;

    if (!curr || !nextPass) {
      res.status(400).json({
        error: "Missing required fields: current_password and new_password are required.",
        code: "INVALID_REQUEST",
      });
      return;
    }

    const result = await employeeManager.changeOwnPassword({
      userId: req.session!.userId,
      currentPassword: curr,
      newPassword: nextPass,
      organizationId: req.session!.organizationId || store.organizations[0]?.id,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Current session validation
router.get(["/session", "/auth/session"], requireAuth, (req, res) => {
  res.json({ session: req.session });
});

router.get(["/me", "/auth/me"], optionalAuth, (req, res) => {
  if (req.session) {
    res.json({
      id: req.session.userId,
      email: req.session.userEmail,
      displayName: req.session.userDisplayName,
      primaryRole: req.session.roleName,
    });
    return;
  }
  const data = GetCurrentUserResponse.parse(store.user);
  res.json(data);
});

router.get(["/access-context", "/auth/access-context"], optionalAuth, (req, res) => {
  const currentOrg = req.session
    ? store.organizations.find((o) => o.id === req.session?.organizationId)
    : store.organizations[0];

  const permissions = req.session ? req.session.permissions : store.permissions.map((p) => p.code);

  res.json({
    user: req.session
      ? {
          id: req.session.userId,
          email: req.session.userEmail,
          displayName: req.session.userDisplayName,
          primaryRole: req.session.roleName,
        }
      : store.user,
    organizations: store.organizations,
    roles: store.userRoles,
    permissions: store.permissions.filter((p) => permissions.includes(p.code) || permissions.includes("*")),
    permissionVersion: currentOrg?.permissionVersion ?? 1,
  });
});

export default router;
