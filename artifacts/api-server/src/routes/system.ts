import { Router, type IRouter } from "express";
import { GetSystemSummaryResponse } from "@workspace/api-zod";
import { store } from "../data/store";

const router: IRouter = Router();

router.get("/system/summary", (_req, res) => {
  const data = GetSystemSummaryResponse.parse({
    organizationCount: store.organizations.length,
    businessCount: store.businesses.length,
    branchCount: store.branches.length,
    warehouseCount: store.warehouses.length,
    auditEventCount: store.auditLogs.length,
    modules: [
      {
        name: "Enterprise Multi-Tenant Structure",
        status: "available",
        note: "Organizations, businesses, branches, and warehouses hierarchy active",
      },
      {
        name: "Scoped Role-Based Access Control (RBAC)",
        status: "available",
        note: "Security roles and granular module permissions enforced",
      },
      {
        name: "Chart of Accounts & Ledger Core",
        status: "available",
        note: "1000-7000 series accounts, normal balances, and currencies active",
      },
      {
        name: "Accounting Period Lock Control",
        status: "available",
        note: "Fiscal period status and cut-off enforcement available",
      },
      {
        name: "Cryptographic Tamper-Evident Audit Ledger",
        status: "available",
        note: "SHA-256 payload hashing and immutable event trail operational",
      },
      {
        name: "Maker-Checker Approvals Queue",
        status: "available",
        note: "Threshold authorization and segregation-of-duties queue active",
      },
      {
        name: "Idempotency & Transactional Outbox",
        status: "foundation",
        note: "Table definitions and idempotency keys ready for transaction dispatch",
      },
      {
        name: "Operational ERP (Sales, Inventory, Mill, Agri)",
        status: "not_available",
        note: "Scheduled for Phase 2 implementation following master roadmap",
      },
    ],
  });

  res.json(data);
});

export default router;
