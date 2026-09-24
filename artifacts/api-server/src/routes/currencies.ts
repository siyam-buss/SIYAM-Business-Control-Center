import { Router, type IRouter } from "express";
import { currencyManager } from "../data/currencyManager";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// ============================================================================
// CURRENCY DIRECTORY ENDPOINTS
// ============================================================================

/**
 * GET /currencies
 * List all supported currencies in the system
 */
router.get("/currencies", (req, res, next) => {
  try {
    const activeOnly = req.query.activeOnly === "true";
    const currencies = currencyManager.listCurrencies(activeOnly);
    res.json(currencies);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /currencies
 * Add a new currency
 */
router.post(
  "/currencies",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("organization"),
  (req, res, next) => {
    try {
      const {
        code,
        name,
        minorUnit,
        symbol,
        isBase,
        active,
        isoNumericCode,
        exchangeRateRounding,
        displayFormat,
        isOperatingCurrency,
      } = req.body;

      if (!code || !name) {
        res.status(400).json({
          error: "Missing required currency fields: 'code' (3-letter ISO) and 'name'.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const currency = currencyManager.addCurrency({
        code,
        name,
        minorUnit,
        symbol,
        isBase,
        active,
        isoNumericCode,
        exchangeRateRounding,
        displayFormat,
        isOperatingCurrency,
      });

      res.status(201).json(currency);
    } catch (err: any) {
      if (err.message && err.message.includes("already exists")) {
        res.status(409).json({ error: err.message, code: "CONFLICT" });
        return;
      }
      if (
        err.message &&
        (err.message.includes("must be") ||
          err.message.includes("required") ||
          err.message.includes("is not recognized"))
      ) {
        res.status(400).json({ error: err.message, code: "VALIDATION_ERROR" });
        return;
      }
      next(err);
    }
  }
);

// ============================================================================
// EXCHANGE RATE ENDPOINTS (/exchange-rates and /currencies/exchange-rates)
// ============================================================================

const handleListExchangeRates = (req: any, res: any, next: any) => {
  try {
    const { fromCurrency, toCurrency, pair, status, date, organizationId, businessId } = req.query;

    let from = fromCurrency as string | undefined;
    let to = toCurrency as string | undefined;

    if (pair && typeof pair === "string" && pair.includes("/")) {
      const parts = pair.split("/");
      from = parts[0];
      to = parts[1];
    }

    const rates = currencyManager.listExchangeRates({
      fromCurrency: from,
      toCurrency: to,
      status: status as any,
      date: date as string,
      organizationId: organizationId as string,
      businessId: businessId as string,
    });

    res.json({
      items: rates,
      totalCount: rates.length,
    });
  } catch (err) {
    next(err);
  }
};

const handleGetLatestRate = (req: any, res: any, next: any) => {
  try {
    const { from, to, pair, organizationId, businessId } = req.query;

    let fromCur = from as string | undefined;
    let toCur = to as string | undefined;

    if (pair && typeof pair === "string" && pair.includes("/")) {
      const parts = pair.split("/");
      fromCur = parts[0];
      toCur = parts[1];
    }

    if (!fromCur || !toCur) {
      res.status(400).json({
        error: "Missing required query parameters: 'from' and 'to' (or 'pair' e.g. USD/BDT).",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    const latest = currencyManager.getLatestRate(
      fromCur,
      toCur,
      organizationId as string | undefined,
      businessId as string | undefined
    );

    res.json(latest);
  } catch (err: any) {
    if (err.message && err.message.includes("No active exchange rate found")) {
      res.status(404).json({ error: err.message, code: "RATE_NOT_FOUND" });
      return;
    }
    next(err);
  }
};

const handlePostExchangeRate = (req: any, res: any, next: any) => {
  try {
    const {
      organizationId,
      businessId,
      fromCurrency,
      toCurrency,
      pair,
      rate,
      inverseRate,
      source,
      sourceReference,
      effectiveDate,
      expiryDate,
      status,
    } = req.body;

    let from = fromCurrency;
    let to = toCurrency;

    if (pair && typeof pair === "string" && pair.includes("/")) {
      const parts = pair.split("/");
      from = parts[0];
      to = parts[1];
    }

    if (!from || !to || rate === undefined) {
      res.status(400).json({
        error: "Missing required fields: fromCurrency, toCurrency (or pair), and rate.",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    const orgId = organizationId || req.session?.organizationId || "00000000-0000-4000-8000-000000000001";

    const rateItem = currencyManager.addOrUpdateExchangeRate({
      organizationId: orgId,
      businessId,
      fromCurrency: from,
      toCurrency: to,
      rate,
      inverseRate,
      source,
      sourceReference,
      effectiveDate,
      expiryDate,
      status,
      createdBy: req.session?.userId,
    });

    res.status(201).json(rateItem);
  } catch (err: any) {
    if (err.message && err.message.includes("is not recognized")) {
      res.status(400).json({ error: err.message, code: "UNRECOGNIZED_CURRENCY" });
      return;
    }
    next(err);
  }
};

// Mount both canonical /exchange-rates and /currencies/exchange-rates
router.get("/exchange-rates/latest", handleGetLatestRate);
router.get("/currencies/exchange-rates/latest", handleGetLatestRate);

router.get("/exchange-rates", handleListExchangeRates);
router.get("/currencies/exchange-rates", handleListExchangeRates);

router.post(
  "/exchange-rates",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("organization"),
  handlePostExchangeRate
);

router.post(
  "/currencies/exchange-rates",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("organization"),
  handlePostExchangeRate
);

export default router;
