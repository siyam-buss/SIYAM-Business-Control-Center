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

router.get("/currencies", (_req, res) => {
  const data = ListCurrenciesResponse.parse(store.currencies);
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
        lines,
      } = req.body;

      if (!businessId || !periodId || !description || !lines) {
        res.status(400).json({
          error: "Missing required journal posting fields: businessId, periodId, description, lines.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const entry = store.postJournalEntry({
        organizationId: organizationId || req.session!.organizationId,
        businessId,
        branchId,
        entryDate: entryDate ? new Date(entryDate) : new Date(),
        periodId,
        description,
        currency: currency || "BDT",
        lines,
        actorId: req.session!.userId,
        actorName: req.session!.userDisplayName,
      });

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

export default router;
