import { Router, type IRouter } from "express";
import crypto from "node:crypto";
import {
  ListBusinessesResponse,
  ListBusinessesQueryParams,
  CreateBusinessBody,
  CreateBusinessResponse,
} from "@workspace/api-zod";
import { store, type BusinessRecord } from "../data/store";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/businesses", (req, res, next) => {
  try {
    const query = ListBusinessesQueryParams.parse(req.query);
    const items = store.businesses.filter((b) => b.organizationId === query.organizationId);
    const data = ListBusinessesResponse.parse(items);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post(
  "/businesses",
  requireAuth,
  requirePermission("business.manage"),
  enforceScope("organization"),
  (req, res, next) => {
    try {
      const body = CreateBusinessBody.parse(req.body);
      const newBiz: BusinessRecord = {
        id: crypto.randomUUID(),
        organizationId: body.organizationId,
        name: body.name,
        businessType: body.businessType,
        baseCurrencyCode: body.baseCurrencyCode,
        fiscalYearStart: body.fiscalYearStart,
        status: "active",
      };

      store.businesses.push(newBiz);

      store.publishOutboxEvent({
        eventType: "BUSINESS_CREATED",
        aggregateType: "BUSINESS",
        aggregateId: newBiz.id,
        payload: { name: newBiz.name, businessType: newBiz.businessType, organizationId: newBiz.organizationId },
      });

      store.recordAuditLog({
        action: "BUSINESS_CREATED",
        entityType: "BUSINESS",
        entityId: newBiz.id,
        reason: `Business unit ${newBiz.name} (${newBiz.businessType}) established`,
        organizationId: newBiz.organizationId,
        businessId: newBiz.id,
      });

      const response = CreateBusinessResponse.parse(newBiz);
      res.status(201).json(response);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
