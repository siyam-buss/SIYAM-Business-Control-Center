import { Router, type IRouter, Request, Response, NextFunction } from "express";
import { countryManager } from "../data/countryManager";
import { store } from "../data/store";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";
import { SubdivisionType, TransactionTaxType } from "../data/countryTypes";

const router: IRouter = Router();

// Helper to check if requester is Owner / Super Admin / Admin
function isOwnerOrAdmin(req: Request): boolean {
  if (!req.session) return false;
  const role = req.session.roleName.toLowerCase();
  const perms = req.session.permissions || [];
  return (
    role.includes("owner") ||
    role.includes("super administrator") ||
    role.includes("admin") ||
    perms.includes("*") ||
    perms.includes("organization.manage") ||
    perms.includes("accounting.manage")
  );
}

// ============================================================================
// 1. JURISDICTIONS (COUNTRIES) ENDPOINTS
// ============================================================================

/**
 * GET /countries or /api/v1/countries
 * List all supported / operating jurisdictions
 */
router.get(["/countries", "/api/v1/countries"], (req: Request, res: Response, next: NextFunction) => {
  try {
    const operatingOnly = req.query.operatingOnly === "true";
    const list = countryManager.listCountries(operatingOnly);
    res.json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /countries/:code or /api/v1/countries/:code
 * Get comprehensive country details (localization, accounting standard, tax framework, subdivision count)
 */
router.get(["/countries/:code", "/api/v1/countries/:code"], (req: Request, res: Response, next: NextFunction) => {
  try {
    const code = req.params.code;
    const details = countryManager.getCountryDetails(code);

    if (!details) {
      res.status(404).json({
        error: `Country with code '${code}' not found in registry.`,
        code: "COUNTRY_NOT_FOUND",
      });
      return;
    }

    res.json({
      success: true,
      data: details,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /countries or /api/v1/countries
 * Register or update a jurisdiction (Admin/Owner only)
 */
router.post(
  ["/countries", "/api/v1/countries"],
  requireAuth,
  (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!isOwnerOrAdmin(req)) {
        res.status(403).json({
          error: "Forbidden: Only Owner or Administrator can register jurisdictions.",
          code: "INSUFFICIENT_PERMISSIONS",
        });
        return;
      }

      const { code, name, defaultCurrencyCode, defaultTimezone, defaultLanguageCode, alpha3Code, isOperatingCountry } = req.body;
      if (!code || !name) {
        res.status(400).json({
          error: "Missing required fields: 'code' (2-letter ISO) and 'name'.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const created = countryManager.addOrUpdateCountry({
        code,
        name,
        defaultCurrencyCode,
        defaultTimezone,
        defaultLanguageCode,
        alpha3Code,
        isOperatingCountry,
      });

      res.status(201).json({
        success: true,
        data: created,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// 2. COUNTRY SUBDIVISIONS ENDPOINTS
// ============================================================================

/**
 * GET /countries/:code/subdivisions or /api/v1/countries/:code/subdivisions
 * List administrative subdivisions (Divisions, Districts, Emirates, States, Provinces)
 */
router.get(
  ["/countries/:code/subdivisions", "/api/v1/countries/:code/subdivisions"],
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = req.params.code;
      const country = countryManager.getCountry(code);
      if (!country) {
        res.status(404).json({
          error: `Country with code '${code}' not found.`,
          code: "COUNTRY_NOT_FOUND",
        });
        return;
      }

      const type = req.query.type as SubdivisionType | undefined;
      const parentId = req.query.parentId as string | undefined;

      const subdivisions = countryManager.getSubdivisions(code, type, parentId);

      res.json({
        success: true,
        countryCode: country.code,
        count: subdivisions.length,
        data: subdivisions,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// 3. COUNTRY TAX FRAMEWORK & CALCULATION ENDPOINTS
// ============================================================================

/**
 * GET /countries/:code/tax-framework or /api/v1/countries/:code/tax-framework
 * Get country statutory tax framework
 */
router.get(
  ["/countries/:code/tax-framework", "/api/v1/countries/:code/tax-framework"],
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = req.params.code;
      const framework = countryManager.getTaxFramework(code);

      if (!framework) {
        res.status(404).json({
          error: `Tax framework for country '${code}' not found.`,
          code: "TAX_FRAMEWORK_NOT_FOUND",
        });
        return;
      }

      res.json({
        success: true,
        data: framework,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /countries/:code/calculate-tax or /api/v1/countries/:code/calculate-tax
 * Automatically resolve and calculate statutory country tax
 */
router.post(
  ["/countries/:code/calculate-tax", "/api/v1/countries/:code/calculate-tax"],
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = req.params.code;
      const country = countryManager.getCountry(code);
      if (!country) {
        res.status(404).json({
          error: `Country with code '${code}' not found.`,
          code: "COUNTRY_NOT_FOUND",
        });
        return;
      }

      const {
        amount,
        transactionType,
        customTaxRate,
        isExport,
        isTaxExempt,
        applyWithholding,
        withholdingRate,
        partyTaxIdentifier,
      } = req.body;

      if (amount === undefined || isNaN(Number(amount))) {
        res.status(400).json({
          error: "Field 'amount' must be a valid number.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const calc = countryManager.calculateTax({
        countryCode: code,
        amount: Number(amount),
        transactionType: transactionType as TransactionTaxType,
        customTaxRate: customTaxRate !== undefined ? Number(customTaxRate) : undefined,
        isExport: Boolean(isExport),
        isTaxExempt: Boolean(isTaxExempt),
        applyWithholding: Boolean(applyWithholding),
        withholdingRate: withholdingRate !== undefined ? Number(withholdingRate) : undefined,
        partyTaxIdentifier,
      });

      res.json({
        success: true,
        data: calc,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// 4. LOCALIZATION & DATE RESOLUTION HELPERS
// ============================================================================

/**
 * POST /countries/:code/format-number or /api/v1/countries/:code/format-number
 * Format a number using country-specific numbering system (e.g. Lakh/Crore vs Million/Billion)
 */
router.post(
  ["/countries/:code/format-number", "/api/v1/countries/:code/format-number"],
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = req.params.code;
      const { value, decimals, currencySymbol } = req.body;

      if (value === undefined || isNaN(Number(value))) {
        res.status(400).json({
          error: "Field 'value' must be a valid number.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const formatted = countryManager.formatNumber(Number(value), code, {
        decimals: decimals !== undefined ? Number(decimals) : undefined,
        currencySymbol,
      });

      const rule = countryManager.getLocalizationRule(code);

      res.json({
        success: true,
        countryCode: code.toUpperCase(),
        numberSystem: rule?.numberSystem || "MILLION_BILLION",
        rawValue: Number(value),
        formatted,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /countries/:code/resolve-date or /api/v1/countries/:code/resolve-date
 * Resolve weekend status and statutory fiscal year for a given date
 */
router.post(
  ["/countries/:code/resolve-date", "/api/v1/countries/:code/resolve-date"],
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const code = req.params.code;
      const dateStr = req.body.date || new Date().toISOString();

      const weekendInfo = countryManager.resolveDateAndWeekend(dateStr, code);
      const fiscalInfo = countryManager.resolveFiscalYear(dateStr, code);

      res.json({
        success: true,
        countryCode: code.toUpperCase(),
        ...weekendInfo,
        fiscalYearDetails: fiscalInfo,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// 5. ORGANIZATION COUNTRY SETTINGS ENDPOINTS (MULTI-TENANT & RBAC)
// ============================================================================

/**
 * GET /organizations/:id/country-settings or /api/v1/organizations/:id/country-settings
 * Retrieve country settings for an organization (Multi-tenant scope enforced)
 */
router.get(
  ["/organizations/:id/country-settings", "/api/v1/organizations/:id/country-settings"],
  requireAuth,
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const orgId = req.params.id;
      const userOrg = req.session?.organizationId;
      const isSuperAdmin = req.session?.roleName.toLowerCase().includes("super administrator");

      // Scope enforcement: Caller must belong to the organization unless Super Admin
      if (!isSuperAdmin && userOrg !== orgId) {
        res.status(403).json({
          error: "Forbidden: Cross-tenant access denied. Cannot access another organization's settings.",
          code: "FORBIDDEN_SCOPE",
        });
        return;
      }

      const settings = countryManager.getOrganizationCountrySettings(orgId);
      const primaryCountryCode = countryManager.getPrimaryCountryForOrg(orgId);

      res.json({
        success: true,
        organizationId: orgId,
        primaryCountryCode,
        count: settings.length,
        data: settings,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /organizations/:id/country-settings or /api/v1/organizations/:id/country-settings
 * Configure country settings for an organization (RBAC: Owner/Admin only, Scope enforced)
 */
router.put(
  ["/organizations/:id/country-settings", "/api/v1/organizations/:id/country-settings"],
  requireAuth,
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const orgId = req.params.id;
      const userOrg = req.session?.organizationId;
      const isSuperAdmin = req.session?.roleName.toLowerCase().includes("super administrator");

      // 1. Multi-tenant Scope Enforcement
      if (!isSuperAdmin && userOrg !== orgId) {
        res.status(403).json({
          error: "Forbidden: Cross-tenant access denied. Cannot modify another organization's settings.",
          code: "FORBIDDEN_SCOPE",
        });
        return;
      }

      // 2. RBAC Enforcement: Owner or Admin only
      if (!isOwnerOrAdmin(req)) {
        res.status(403).json({
          error: "Forbidden: Only Organization Owner or Super Administrator can update country settings.",
          code: "OWNER_OR_ADMIN_REQUIRED",
        });
        return;
      }

      const {
        countryCode,
        isPrimaryCountry,
        localRegistrationNumber,
        localTaxIdentifier,
        customFiscalYearStartMonth,
        customAccountingStandard,
      } = req.body;

      if (!countryCode) {
        res.status(400).json({
          error: "Missing required field: 'countryCode'.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const country = countryManager.getCountry(countryCode);
      if (!country) {
        res.status(404).json({
          error: `Country code '${countryCode}' is not a recognized operating country.`,
          code: "COUNTRY_NOT_FOUND",
        });
        return;
      }

      const updated = countryManager.setOrganizationCountrySetting(orgId, {
        countryCode,
        isPrimaryCountry: Boolean(isPrimaryCountry),
        localRegistrationNumber,
        localTaxIdentifier,
        customFiscalYearStartMonth: customFiscalYearStartMonth ? Number(customFiscalYearStartMonth) : undefined,
        customAccountingStandard,
      });

      // Audit log entry
      store.recordAuditLog({
        action: "ORGANIZATION_COUNTRY_SETTINGS_UPDATED",
        entityType: "ORGANIZATION",
        entityId: orgId,
        actorId: req.session?.userId,
        reason: `Updated country settings for jurisdiction ${countryCode} (Primary: ${Boolean(isPrimaryCountry)})`,
        organizationId: orgId,
      });

      res.json({
        success: true,
        message: `Country settings for ${countryCode} successfully configured.`,
        data: updated,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
