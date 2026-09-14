import { Router, type IRouter } from "express";
import crypto from "node:crypto";
import {
  ListOrganizationsResponse,
  CreateOrganizationBody,
  CreateOrganizationResponse,
} from "@workspace/api-zod";
import { store, type OrganizationRecord } from "../data/store";
import { requireAuth, requirePermission } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/organizations", (_req, res) => {
  const data = ListOrganizationsResponse.parse(store.organizations);
  res.json(data);
});

router.post("/organizations", requireAuth, requirePermission("organization.manage"), (req, res, next) => {
  try {
    const body = CreateOrganizationBody.parse(req.body);
    const newOrg: OrganizationRecord = {
      id: crypto.randomUUID(),
      name: body.name,
      slug: body.slug,
      baseCurrencyCode: body.baseCurrencyCode,
      timezone: body.timezone,
      status: "active",
      permissionVersion: 1,
    };

    store.organizations.push(newOrg);

    store.publishOutboxEvent({
      eventType: "ORGANIZATION_CREATED",
      aggregateType: "ORGANIZATION",
      aggregateId: newOrg.id,
      payload: { name: newOrg.name, slug: newOrg.slug },
    });

    store.recordAuditLog({
      action: "ORGANIZATION_CREATED",
      entityType: "ORGANIZATION",
      entityId: newOrg.id,
      reason: `Enterprise organization ${newOrg.name} registered`,
      organizationId: newOrg.id,
    });

    const response = CreateOrganizationResponse.parse(newOrg);
    res.status(201).json(response);
  } catch (err) {
    next(err);
  }
});

export default router;
