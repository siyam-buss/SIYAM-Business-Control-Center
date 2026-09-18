import { Router, type IRouter } from "express";
import crypto from "node:crypto";
import {
  ListWarehousesResponse,
  ListWarehousesQueryParams,
  CreateWarehouseBody,
  CreateWarehouseResponse,
} from "@workspace/api-zod";
import { store, type WarehouseRecord } from "../data/store";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/warehouses", (req, res, next) => {
  try {
    const rawBranchId = typeof req.query.branchId === "string" && req.query.branchId.trim() ? req.query.branchId.trim() : undefined;
    const rawBusinessId = typeof req.query.businessId === "string" && req.query.businessId.trim() ? req.query.businessId.trim() : undefined;

    let items = store.warehouses;
    if (rawBusinessId) {
      items = items.filter((w) => w.businessId === rawBusinessId);
    }
    if (rawBranchId) {
      items = items.filter((w) => w.branchId === rawBranchId);
    }
    const data = ListWarehousesResponse.parse(items);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post(
  "/warehouses",
  requireAuth,
  requirePermission("business.manage"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const body = CreateWarehouseBody.parse(req.body);
      const biz = store.businesses.find((b) => b.id === body.businessId);

      const newWarehouse: WarehouseRecord = {
        id: crypto.randomUUID(),
        businessId: body.businessId,
        branchId: body.branchId,
        code: body.code,
        name: body.name,
        warehouseType: body.warehouseType,
        status: "active",
      };

      store.warehouses.push(newWarehouse);

      store.publishOutboxEvent({
        eventType: "WAREHOUSE_CREATED",
        aggregateType: "WAREHOUSE",
        aggregateId: newWarehouse.id,
        payload: { code: newWarehouse.code, name: newWarehouse.name, businessId: newWarehouse.businessId },
      });

      store.recordAuditLog({
        action: "WAREHOUSE_CREATED",
        entityType: "WAREHOUSE",
        entityId: newWarehouse.id,
        reason: `Storage facility ${newWarehouse.name} (${newWarehouse.code}) created`,
        organizationId: biz?.organizationId,
        businessId: newWarehouse.businessId,
        branchId: newWarehouse.branchId,
      });

      const response = CreateWarehouseResponse.parse(newWarehouse);
      res.status(201).json(response);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
