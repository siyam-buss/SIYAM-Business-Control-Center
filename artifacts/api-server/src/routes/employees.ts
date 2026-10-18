import { Router, type IRouter } from "express";
import { store } from "../data/store";
import { employeeManager } from "../data/employeeManager";
import { requireAuth, requireOwner } from "../middlewares/authMiddleware";

const router: IRouter = Router();

/**
 * 1. POST /employees — Create new employee (Owner only)
 * Body: { full_name, position, email, password, business_id, branch_id }
 */
router.post(["/employees", "/v1/employees"], requireAuth, requireOwner, (req, res, next) => {
  try {
    const { full_name, position, email, password, business_id, branch_id, permissions } = req.body || {};
    const session = req.session!;
    const organizationId = session.organizationId || store.organizations[0]?.id;

    const { employee } = employeeManager.createEmployee({
      fullName: full_name,
      position,
      email,
      password,
      organizationId,
      businessId: business_id || null,
      branchId: branch_id || null,
      permissions,
      ownerId: session.userId,
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });

    res.status(201).json({
      message: "Employee created successfully.",
      employee: {
        id: employee.id,
        fullName: employee.displayName,
        position: employee.position,
        email: employee.email,
        businessId: employee.businessId,
        branchId: employee.branchId,
        permissions: employee.permissions,
        status: employee.status,
        isActive: employee.isActive,
        createdAt: employee.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 2. GET /employees — List all employees (Owner only)
 * Response: [{ id, full_name, position, email, is_active, created_at }]
 */
router.get(["/employees", "/v1/employees"], requireAuth, requireOwner, (req, res, next) => {
  try {
    const session = req.session!;
    const organizationId = session.organizationId || store.organizations[0]?.id;
    const businessId = (req.query.business_id as string) || (req.query.businessId as string) || null;
    const branchId = (req.query.branch_id as string) || (req.query.branchId as string) || null;

    const employees = employeeManager.listEmployees({
      organizationId,
      businessId,
      branchId,
    });

    const items = employees.map((emp) => ({
      id: emp.id,
      full_name: emp.displayName,
      displayName: emp.displayName,
      position: emp.position || emp.roleName || "Employee",
      email: emp.email,
      business_id: emp.businessId,
      branch_id: emp.branchId,
      status: emp.status,
      is_active: emp.isActive,
      isActive: emp.isActive,
      permissions: emp.permissions || {},
      created_at: emp.createdAt,
      createdAt: emp.createdAt,
      updated_at: emp.updatedAt,
    }));

    res.json(items);
  } catch (err) {
    next(err);
  }
});

/**
 * 3. GET /employees/:id — Get employee details (Owner only)
 */
router.get(["/employees/:id", "/v1/employees/:id"], requireAuth, requireOwner, (req, res, next) => {
  try {
    const session = req.session!;
    const organizationId = session.organizationId || store.organizations[0]?.id;

    const employee = employeeManager.getEmployee(req.params.id, organizationId);

    res.json({
      id: employee.id,
      full_name: employee.displayName,
      displayName: employee.displayName,
      position: employee.position || employee.roleName || "Employee",
      email: employee.email,
      business_id: employee.businessId,
      branch_id: employee.branchId,
      permissions: employee.permissions || {},
      status: employee.status,
      is_active: employee.isActive,
      isActive: employee.isActive,
      created_by_owner_id: employee.createdByOwnerId,
      created_at: employee.createdAt,
      updated_at: employee.updatedAt,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 3b. PUT /employees/:id/permissions — Update module permissions (Owner only)
 */
router.put(["/employees/:id/permissions", "/v1/employees/:id/permissions"], requireAuth, requireOwner, (req, res, next) => {
  try {
    const session = req.session!;
    const organizationId = session.organizationId || store.organizations[0]?.id;
    const { permissions } = req.body || {};

    const employee = employeeManager.updatePermissions({
      id: req.params.id,
      organizationId,
      permissions: permissions || {},
      ownerId: session.userId,
    });

    res.json({
      success: true,
      message: "Employee permissions updated successfully.",
      permissions: employee.permissions,
      employee: {
        id: employee.id,
        displayName: employee.displayName,
        position: employee.position,
        permissions: employee.permissions,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 4. PUT /employees/:id — Update employee (Owner only)
 */
router.put(["/employees/:id", "/v1/employees/:id"], requireAuth, requireOwner, (req, res, next) => {
  try {
    const session = req.session!;
    const organizationId = session.organizationId || store.organizations[0]?.id;
    const { full_name, name, position, business_id, branch_id } = req.body || {};

    const employee = employeeManager.updateEmployee({
      id: req.params.id,
      fullName: full_name || name,
      position,
      businessId: business_id !== undefined ? business_id : undefined,
      branchId: branch_id !== undefined ? branch_id : undefined,
      organizationId,
      ownerId: session.userId,
    });

    res.json({
      message: "Employee updated successfully.",
      employee: {
        id: employee.id,
        full_name: employee.displayName,
        displayName: employee.displayName,
        position: employee.position,
        email: employee.email,
        business_id: employee.businessId,
        branch_id: employee.branchId,
        status: employee.status,
        is_active: employee.isActive,
        updated_at: employee.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 5. DELETE /employees/:id — Deactivate employee (Soft delete, Owner only)
 */
router.delete(["/employees/:id", "/v1/employees/:id"], requireAuth, requireOwner, (req, res, next) => {
  try {
    const session = req.session!;
    const organizationId = session.organizationId || store.organizations[0]?.id;

    const employee = employeeManager.deactivateEmployee({
      id: req.params.id,
      organizationId,
      ownerId: session.userId,
    });

    res.json({
      message: "Employee deactivated successfully.",
      employee: {
        id: employee.id,
        full_name: employee.displayName,
        status: employee.status,
        is_active: employee.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * 6. GET /employees/:id/password — VIEW employee password (Owner only)
 * Security: Requires OWNER role
 * Rate Limit: Max 20 views per hour
 * Audit: Logs to audit_logs with action=EMPLOYEE_PASSWORD_VIEWED
 */
router.get(
  ["/employees/:id/password", "/v1/employees/:id/password"],
  requireAuth,
  requireOwner,
  (req, res, next) => {
    try {
      const session = req.session!;
      const organizationId = session.organizationId || store.organizations[0]?.id;

      const result = employeeManager.viewEmployeePassword({
        employeeId: req.params.id,
        organizationId,
        ownerId: session.userId,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      });

      res.json({
        id: result.employee.id,
        fullName: result.employee.displayName,
        position: result.employee.position,
        email: result.employee.email,
        plainPassword: result.plainPassword,
        password: result.plainPassword,
        warning: "This action is logged in the immutable audit trail.",
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * 7. POST /employees/:id/reset-password — Reset employee password (Owner only)
 * Body: { new_password }
 */
router.post(
  ["/employees/:id/reset-password", "/v1/employees/:id/reset-password"],
  requireAuth,
  requireOwner,
  (req, res, next) => {
    try {
      const session = req.session!;
      const organizationId = session.organizationId || store.organizations[0]?.id;
      const { new_password, newPassword } = req.body || {};
      const passwordToSet = new_password || newPassword;

      if (!passwordToSet) {
        res.status(400).json({ error: "New password is required.", code: "PASSWORD_REQUIRED" });
        return;
      }

      employeeManager.resetEmployeePassword({
        employeeId: req.params.id,
        newPassword: passwordToSet,
        organizationId,
        ownerId: session.userId,
      });

      res.json({
        success: true,
        message: "Employee password has been successfully reset.",
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
