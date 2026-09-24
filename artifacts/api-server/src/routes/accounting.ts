import { Router, type IRouter } from "express";
import {
  ListAccountingPeriodsResponse,
  ListAccountingPeriodsQueryParams,
  ListAccountsResponse,
  ListAccountsQueryParams,
  ListCurrenciesResponse,
  ListTaxRatesResponse,
  ListTaxRatesQueryParams,
} from "@workspace/api-zod";
import { store } from "../data/store";
import { currencyManager } from "../data/currencyManager";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/accounting-periods", (req, res) => {
  const query = ListAccountingPeriodsQueryParams.parse(req.query);
  const items = store.accountingPeriods.filter((p) => p.businessId === query.businessId);
  const data = ListAccountingPeriodsResponse.parse(items);
  res.json(data);
});

router.get("/accounts", (req, res) => {
  const query = ListAccountsQueryParams.parse(req.query);
  const items = store.accounts.filter((a) => a.businessId === query.businessId);
  const data = ListAccountsResponse.parse(items);
  res.json(data);
});

router.get("/tax-rates", (req, res) => {
  const query = ListTaxRatesQueryParams.parse(req.query);
  const items = store.taxRates.filter((t) => t.businessId === query.businessId);
  const data = ListTaxRatesResponse.parse(items);
  res.json(data);
});

// Double-entry General Ledger & Journal routes
router.get("/journals", requireAuth, (req, res) => {
  const { businessId, periodId } = req.query;
  let items = [...store.journalEntries];
  if (businessId && typeof businessId === "string") {
    items = items.filter((j) => j.businessId === businessId);
  }
  if (periodId && typeof periodId === "string") {
    items = items.filter((j) => j.periodId === periodId);
  }
  res.json({ items, totalCount: items.length });
});

router.post(
  "/journals",
  requireAuth,
  requirePermission("accounting.post"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const {
        organizationId,
        businessId,
        branchId,
        entryDate,
        periodId,
        description,
        currency,
        exchangeRate,
        lines,
      } = req.body;

      if (!businessId || !periodId || !description || !lines) {
        res.status(400).json({
          error: "Missing required journal posting fields: businessId, periodId, description, lines.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const orgId = organizationId || req.session!.organizationId;
      const effectiveCurrency = (currency || "BDT").toUpperCase();

      let entry;
      if (effectiveCurrency !== "BDT" || exchangeRate !== undefined) {
        entry = currencyManager.postMultiCurrencyJournalEntry({
          organizationId: orgId,
          businessId,
          branchId,
          entryDate: entryDate ? new Date(entryDate) : new Date(),
          periodId,
          description,
          currency: effectiveCurrency,
          exchangeRate: exchangeRate !== undefined ? Number(exchangeRate) : undefined,
          lines,
          actorId: req.session!.userId,
          actorName: req.session!.userDisplayName,
        });
      } else {
        entry = store.postJournalEntry({
          organizationId: orgId,
          businessId,
          branchId,
          entryDate: entryDate ? new Date(entryDate) : new Date(),
          periodId,
          description,
          currency: "BDT",
          exchangeRate: 1.0,
          baseCurrency: "BDT",
          lines,
          actorId: req.session!.userId,
          actorName: req.session!.userDisplayName,
        });
      }

      res.status(201).json(entry);
    } catch (err) {
      next(err);
    }
  }
);

// Enforcement of immutability
router.put("/journals/:id", requireAuth, (req, res, next) => {
  try {
    store.updateJournalEntry(req.params.id, req.body);
  } catch (err) {
    next(err);
  }
});

router.delete("/journals/:id", requireAuth, (req, res, next) => {
  try {
    store.deleteJournalEntry(req.params.id);
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// V5 PERIOD CLOSING & REOPENING (MAKER-CHECKER WORKFLOW)
// ============================================================================

/**
 * POST /api/v1/accounting/periods/:id/close
 * Closes an open accounting period, freezes transactions, generates snapshot
 */
router.post(
  "/accounting/periods/:id/close",
  requireAuth,
  requirePermission("accounting.close"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const periodId = req.params.id;
      const { businessId, closingType, notes } = req.body;

      if (!businessId) {
        res.status(400).json({
          error: "Missing required field: businessId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const snapshot = store.v5.closePeriod({
        businessId,
        periodId,
        closingType,
        actorId: req.session!.userId,
        actorName: req.session!.userDisplayName,
        notes,
      });

      res.status(200).json(snapshot);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/accounting/periods/:id/reopen
 * Maker-Checker authorization to reopen a closed period
 */
router.post(
  "/accounting/periods/:id/reopen",
  requireAuth,
  requirePermission("accounting.reopen"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const periodId = req.params.id;
      const { businessId, makerId, reason } = req.body;

      if (!businessId || !makerId || !reason) {
        res.status(400).json({
          error: "Missing required fields: businessId, makerId, reason.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const snapshot = store.v5.reopenPeriod({
        businessId,
        periodId,
        makerId,
        checkerId: req.session!.userId,
        checkerName: req.session!.userDisplayName,
        reason,
      });

      res.status(200).json({ reopened: true, snapshot });
    } catch (err: any) {
      if (
        err.message &&
        (err.message.includes("Segregation of duties violation") ||
          err.message.includes("Maker cannot authorize"))
      ) {
        res.status(400).json({
          error: err.message,
          code: "SEGREGATION_OF_DUTIES_VIOLATION",
        });
        return;
      }
      next(err);
    }
  }
);

export default router;
