import { Router, type IRouter } from "express";
import crypto from "node:crypto";
import {
  ListBranchesResponse,
  ListBranchesQueryParams,
  CreateBranchBody,
  CreateBranchResponse,
} from "@workspace/api-zod";
import { store, type BranchRecord } from "../data/store";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/branches", (req, res, next) => {
  try {
    const query = ListBranchesQueryParams.parse(req.query);
    const items = store.branches.filter((b) => b.businessId === query.businessId);
    const data = ListBranchesResponse.parse(items);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post(
  "/branches",
  requireAuth,
  requirePermission("business.manage"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const body = CreateBranchBody.parse(req.body);
      const biz = store.businesses.find((b) => b.id === body.businessId);

      const newBranch: BranchRecord = {
        id: crypto.randomUUID(),
        businessId: body.businessId,
        code: body.code,
        name: body.name,
        timezone: body.timezone,
        address: body.address || null,
        status: "active",
      };

      store.branches.push(newBranch);

      store.publishOutboxEvent({
        eventType: "BRANCH_CREATED",
        aggregateType: "BRANCH",
        aggregateId: newBranch.id,
        payload: { code: newBranch.code, name: newBranch.name, businessId: newBranch.businessId },
      });

      store.recordAuditLog({
        action: "BRANCH_CREATED",
        entityType: "BRANCH",
        entityId: newBranch.id,
        reason: `Operating branch ${newBranch.name} (${newBranch.code}) created`,
        organizationId: biz?.organizationId,
        businessId: newBranch.businessId,
        branchId: newBranch.id,
      });

      const response = CreateBranchResponse.parse(newBranch);
      res.status(201).json(response);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
