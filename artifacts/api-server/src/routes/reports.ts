import { Router, type IRouter } from "express";
import { store } from "../data/store";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

/**
 * GET /api/v1/reports/ledger
 * General Ledger with pagination, running balance, date range filtering
 */
router.get(
  "/reports/ledger",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { businessId, accountId, periodId, fromDate, toDate, page, limit } = req.query;

      if (!businessId || typeof businessId !== "string") {
        res.status(400).json({
          error: "Missing required query parameter: businessId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const report = store.v5.getGeneralLedger({
        businessId,
        accountId: typeof accountId === "string" ? accountId : undefined,
        periodId: typeof periodId === "string" ? periodId : undefined,
        fromDate: typeof fromDate === "string" ? new Date(fromDate) : undefined,
        toDate: typeof toDate === "string" ? new Date(toDate) : undefined,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 20,
      });

      res.json(report);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/reports/trial-balance
 * Trial Balance report showing debits, credits, and balance status (Debit == Credit)
 */
router.get(
  "/reports/trial-balance",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { businessId, periodId, asOfDate, includeZeroBalances } = req.query;

      if (!businessId || typeof businessId !== "string") {
        res.status(400).json({
          error: "Missing required query parameter: businessId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const report = store.v5.getTrialBalance({
        businessId,
        periodId: typeof periodId === "string" ? periodId : undefined,
        asOfDate: typeof asOfDate === "string" ? new Date(asOfDate) : undefined,
        includeZeroBalances: includeZeroBalances === "true",
      });

      res.json(report);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/reports/profit-loss
 * Profit & Loss Statement (Income Statement): Revenue - COGS - Expenses = Net Profit
 */
router.get(
  "/reports/profit-loss",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { businessId, periodId, fromDate, toDate } = req.query;

      if (!businessId || typeof businessId !== "string") {
        res.status(400).json({
          error: "Missing required query parameter: businessId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const report = store.v5.getProfitAndLoss({
        businessId,
        periodId: typeof periodId === "string" ? periodId : undefined,
        fromDate: typeof fromDate === "string" ? new Date(fromDate) : undefined,
        toDate: typeof toDate === "string" ? new Date(toDate) : undefined,
      });

      res.json(report);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/reports/balance-sheet
 * Balance Sheet: Assets = Liabilities + Equity (Must balance)
 */
router.get(
  "/reports/balance-sheet",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { businessId, asOfDate } = req.query;

      if (!businessId || typeof businessId !== "string") {
        res.status(400).json({
          error: "Missing required query parameter: businessId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const report = store.v5.getBalanceSheet({
        businessId,
        asOfDate: typeof asOfDate === "string" ? new Date(asOfDate) : undefined,
      });

      res.json(report);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/v1/reports/cash-flow
 * Cash Flow Statement (Direct + Indirect methods: Operating, Investing, Financing)
 */
router.get(
  "/reports/cash-flow",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { businessId, method, fromDate, toDate } = req.query;

      if (!businessId || typeof businessId !== "string") {
        res.status(400).json({
          error: "Missing required query parameter: businessId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const report = store.v5.getCashFlowStatement({
        businessId,
        method: method === "INDIRECT" ? "INDIRECT" : "DIRECT",
        fromDate: typeof fromDate === "string" ? new Date(fromDate) : undefined,
        toDate: typeof toDate === "string" ? new Date(toDate) : undefined,
      });

      res.json(report);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/reports/year-end-closing
 * Year-End Closing: Zero out temporary accounts, transfer net profit/loss to Retained Earnings
 */
router.post(
  "/reports/year-end-closing",
  requireAuth,
  requirePermission("accounting.close"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { businessId, fiscalYear, periodId, notes } = req.body;

      if (!businessId || !fiscalYear || !periodId) {
        res.status(400).json({
          error: "Missing required fields: businessId, fiscalYear, periodId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const result = store.v5.performYearEndClose({
        businessId,
        fiscalYear,
        periodId,
        actorId: req.session!.userId,
        actorName: req.session!.userDisplayName,
        notes,
      });

      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET & POST /api/v1/reports/bank-reconciliation
 * Bank reconciliation report & execution: Match statement lines to journal lines
 */
router.get(
  "/reports/bank-reconciliation",
  requireAuth,
  requirePermission("accounting.view"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { businessId, bankAccountId } = req.query;

      if (!businessId || typeof businessId !== "string") {
        res.status(400).json({
          error: "Missing required query parameter: businessId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      let reconciliations = store.v5.bankReconciliations.filter((r) => r.businessId === businessId);
      if (bankAccountId && typeof bankAccountId === "string") {
        reconciliations = reconciliations.filter((r) => r.bankAccountId === bankAccountId);
      }

      let statements = store.v5.bankStatements.filter((s) => s.businessId === businessId);
      if (bankAccountId && typeof bankAccountId === "string") {
        statements = statements.filter((s) => s.bankAccountId === bankAccountId);
      }

      res.json({
        reconciliations,
        statements,
        statementLines: store.v5.bankStatementLines,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  "/reports/bank-reconciliation",
  requireAuth,
  requirePermission("accounting.reconcile"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const {
        businessId,
        bankAccountId,
        statementId,
        statementDate,
        statementEndingBalance,
        glEndingBalance,
        reconciledBalance,
        notes,
      } = req.body;

      if (!businessId || !bankAccountId || statementEndingBalance === undefined || reconciledBalance === undefined) {
        res.status(400).json({
          error: "Missing required fields: businessId, bankAccountId, statementEndingBalance, reconciledBalance.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const rec = store.v5.createBankReconciliation({
        businessId,
        bankAccountId,
        statementId,
        statementDate: statementDate ? new Date(statementDate) : new Date(),
        statementEndingBalance: Number(statementEndingBalance),
        glEndingBalance: Number(glEndingBalance) || 0,
        reconciledBalance: Number(reconciledBalance),
        notes,
        actorId: req.session!.userId,
        actorName: req.session!.userDisplayName,
      });

      res.status(201).json(rec);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/reports/bank-reconciliation/match
 * Match individual statement line to journal line
 */
router.post(
  "/reports/bank-reconciliation/match",
  requireAuth,
  requirePermission("accounting.reconcile"),
  (req, res, next) => {
    try {
      const { statementLineId, journalLineId } = req.body;

      if (!statementLineId || !journalLineId) {
        res.status(400).json({
          error: "Missing required fields: statementLineId, journalLineId.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const matchedLine = store.v5.matchBankStatementLine({
        statementLineId,
        journalLineId,
        actorId: req.session!.userId,
      });

      res.status(200).json(matchedLine);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/reports/bank-reconciliation/statements
 * Import bank statement with statement lines
 */
router.post(
  "/reports/bank-reconciliation/statements",
  requireAuth,
  requirePermission("accounting.reconcile"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const {
        organizationId,
        businessId,
        bankAccountId,
        statementNumber,
        startDate,
        endDate,
        openingBalance,
        closingBalance,
        lines,
      } = req.body;

      if (!businessId || !bankAccountId || !statementNumber || !lines) {
        res.status(400).json({
          error: "Missing required statement fields: businessId, bankAccountId, statementNumber, lines.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const stmt = store.v5.createBankStatement({
        organizationId,
        businessId,
        bankAccountId,
        statementNumber,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : new Date(),
        openingBalance: Number(openingBalance) || 0,
        closingBalance: Number(closingBalance) || 0,
        lines: lines || [],
        createdBy: req.session!.userId,
      });

      res.status(201).json(stmt);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
