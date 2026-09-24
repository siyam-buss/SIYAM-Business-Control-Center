import { Router, type IRouter } from "express";
import { GetCurrentUserResponse, GetAccessContextResponse } from "@workspace/api-zod";
import { store } from "../data/store";
import { requireAuth, optionalAuth, extractBearerToken } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// Session login endpoint
router.post(["/login", "/auth/login"], (req, res, next) => {
  try {
    const { email, roleName, organizationId, businessId, branchId } = req.body || {};

    const userEmail = email || store.user.email || "siyam@siyamgroup.com";
    const userOrgId = organizationId || store.organizations[0]?.id;
    const org = store.organizations.find((o) => o.id === userOrgId);

    // Find matching role or use requested role name
    const foundRole = store.roles.find((r) =>
      roleName ? r.name.toLowerCase().includes(roleName.toLowerCase()) : false
    );
    const role = foundRole || {
      id: `role-${Buffer.from(roleName || "user").toString("hex").slice(0, 12)}`,
      organizationId: userOrgId,
      name: roleName || (store.roles[0]?.name ?? "Enterprise Super Administrator"),
      isSystemRole: false,
    };

    const permissions: string[] =
      req.body?.permissions ||
      (role.name.includes("Administrator") || role.name.includes("Executive")
        ? ["*"]
        : store.permissions.map((p) => p.code));

    let userId = store.user.id;
    let displayName = store.user.displayName;
    if (userEmail && userEmail !== store.user.email) {
      userId = `user-${Buffer.from(userEmail).toString("hex").slice(0, 16)}`;
      displayName = userEmail.split("@")[0].replace(".", " ").toUpperCase();
    }

    const session = store.createSession({
      userId,
      userEmail,
      userDisplayName: displayName,
      roleId: role.id,
      roleName: role.name,
      organizationId: userOrgId,
      businessId: businessId || null,
      branchId: branchId || null,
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
