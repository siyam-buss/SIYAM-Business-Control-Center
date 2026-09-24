import { Router, type IRouter } from "express";
import { currencyManager } from "../data/currencyManager";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// ============================================================================
// 1. CURRENCY CONVERSION (PREVIEW & AUDIT LOGGING)
// ============================================================================

/**
 * POST /forex/convert
 * Preview currency conversion calculation with latest/date-specific exchange rate
 */
router.post("/convert", (req, res, next) => {
  try {
    const { fromCurrency, toCurrency, amount, organizationId, businessId, date } = req.body;

    if (!fromCurrency || !toCurrency || amount === undefined) {
      res.status(400).json({
        error: "Missing required fields: fromCurrency, toCurrency, and amount.",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    const orgId = organizationId || (req as any).session?.organizationId || "00000000-0000-4000-8000-000000000001";

    const result = currencyManager.convertAmount({
      fromCurrency,
      toCurrency,
      amount: Number(amount),
      organizationId: orgId,
      businessId,
      date,
    });

    res.json(result);
  } catch (err: any) {
    if (err.message && err.message.includes("No active exchange rate found")) {
      res.status(404).json({ error: err.message, code: "RATE_NOT_FOUND" });
      return;
    }
    next(err);
  }
});

/**
 * POST /forex/conversions
 * Persistently record an executed currency conversion audit log entry
 */
router.post(
  "/conversions",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("organization"),
  (req, res, next) => {
    try {
      const {
        organizationId,
        businessId,
        branchId,
        sourceEntityType,
        sourceEntityId,
        fromCurrency,
        toCurrency,
        fromAmount,
        exchangeRate,
        convertedAmount,
        rateSource,
        conversionPurpose,
      } = req.body;

      if (!sourceEntityType || !sourceEntityId || !fromCurrency || !toCurrency || fromAmount === undefined) {
        res.status(400).json({
          error:
            "Missing required conversion audit fields: sourceEntityType, sourceEntityId, fromCurrency, toCurrency, fromAmount.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const orgId = organizationId || req.session?.organizationId || "00000000-0000-4000-8000-000000000001";

      const record = currencyManager.recordConversion({
        organizationId: orgId,
        businessId,
        branchId,
        sourceEntityType,
        sourceEntityId,
        fromCurrency,
        toCurrency,
        fromAmount: Number(fromAmount),
        exchangeRate: exchangeRate !== undefined ? Number(exchangeRate) : undefined,
        convertedAmount: convertedAmount !== undefined ? Number(convertedAmount) : undefined,
        rateSource,
        conversionPurpose,
      });

      res.status(201).json(record);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /forex/conversions
 * List historical currency conversions with filters
 */
router.get("/conversions", requireAuth, (req, res, next) => {
  try {
    const { organizationId, businessId, sourceEntityType, sourceEntityId } = req.query;

    const list = currencyManager.listConversions({
      organizationId: organizationId as string,
      businessId: businessId as string,
      sourceEntityType: sourceEntityType as string,
      sourceEntityId: sourceEntityId as string,
    });

    res.json({
      items: list,
      totalCount: list.length,
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 2. PERIOD-END BALANCE SHEET REVALUATION
// ============================================================================

/**
 * POST /forex/revaluation
 * Trigger period-end balance sheet revaluation of open foreign monetary accounts
 */
router.post(
  ["/revaluation", "/revaluations"],
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { organizationId, businessId, periodId, cutoffDate, autoPost, notes } = req.body;

      if (!businessId || !cutoffDate) {
        res.status(400).json({
          error: "Missing required fields for revaluation: businessId and cutoffDate.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const orgId = organizationId || req.session?.organizationId || "00000000-0000-4000-8000-000000000001";

      const revaluation = currencyManager.triggerPeriodEndRevaluation({
        organizationId: orgId,
        businessId,
        periodId,
        cutoffDate,
        autoPost: autoPost !== false,
        revaluedBy: req.session?.userDisplayName || "Finance User",
        actorId: req.session?.userId,
        actorName: req.session?.userDisplayName,
        notes,
      });

      res.status(201).json(revaluation);
    } catch (err: any) {
      if (err.message && err.message.includes("No open accounting period")) {
        res.status(400).json({ error: err.message, code: "NO_OPEN_PERIOD" });
        return;
      }
      next(err);
    }
  }
);

/**
 * GET /forex/revaluation/:id
 * Retrieve details of a specific period-end revaluation run
 */
router.get("/revaluation/:id", requireAuth, (req, res, next) => {
  try {
    const reval = currencyManager.getRevaluation(req.params.id);
    if (!reval) {
      res.status(404).json({
        error: `Currency revaluation run '${req.params.id}' was not found.`,
        code: "NOT_FOUND",
      });
      return;
    }
    res.json(reval);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /forex/revaluations
 * List historical revaluations for a business
 */
router.get(["/revaluations", "/revaluation"], requireAuth, (req, res, next) => {
  try {
    const { businessId, organizationId } = req.query;
    const items = currencyManager.listRevaluations(
      businessId as string | undefined,
      organizationId as string | undefined
    );
    res.json({
      items,
      totalCount: items.length,
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// 3. FOREX GAIN / LOSS REPORTING & SETTLEMENTS
// ============================================================================

/**
 * GET /forex/gain-loss
 * Comprehensive Forex Gain/Loss report broken down by Realized vs Unrealized
 */
router.get(
  ["/gain-loss", "/reports/gain-loss"],
  requireAuth,
  requirePermission("accounting.view"),
  (req, res, next) => {
  try {
    const { organizationId, businessId, startDate, endDate, gainLossType, currency } = req.query;

    const report = currencyManager.getForexGainLossReport({
      organizationId: organizationId as string,
      businessId: businessId as string,
      startDate: startDate as string,
      endDate: endDate as string,
      gainLossType: gainLossType as any,
      currency: currency as string,
    });

    res.json(report);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /forex/settlement-gain-loss
 * Explicitly recognize and post realized forex gain/loss on a settled invoice or bill
 */
router.post(
  ["/settlement-gain-loss", "/settlement"],
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const {
        organizationId,
        businessId,
        branchId,
        invoiceId,
        sourceEntityType,
        partyId,
        partyType,
        foreignCurrency,
        foreignAmount,
        bookingExchangeRate,
        settlementExchangeRate,
        destinationAccountId,
        arAccountId,
        notes,
      } = req.body;

      if (
        !businessId ||
        !invoiceId ||
        !foreignCurrency ||
        foreignAmount === undefined ||
        bookingExchangeRate === undefined ||
        settlementExchangeRate === undefined
      ) {
        res.status(400).json({
          error:
            "Missing required fields: businessId, invoiceId, foreignCurrency, foreignAmount, bookingExchangeRate, settlementExchangeRate.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const orgId = organizationId || req.session?.organizationId || "00000000-0000-4000-8000-000000000001";

      const outcome = currencyManager.recognizeSettlementGainLoss({
        organizationId: orgId,
        businessId,
        branchId,
        invoiceId,
        sourceEntityType,
        partyId,
        partyType,
        foreignCurrency,
        foreignAmount: Number(foreignAmount),
        bookingExchangeRate: Number(bookingExchangeRate),
        settlementExchangeRate: Number(settlementExchangeRate),
        destinationAccountId,
        arAccountId,
        actorId: req.session!.userId,
        actorName: req.session!.userDisplayName,
        notes,
      });

      res.status(201).json(outcome);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
