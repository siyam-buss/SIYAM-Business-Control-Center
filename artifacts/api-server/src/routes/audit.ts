import { Router, type IRouter } from "express";
import { ListAuditLogsResponse, ListAuditLogsQueryParams } from "@workspace/api-zod";
import { store } from "../data/store";
import { requireAuth } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/audit-logs", (req, res) => {
  const query = ListAuditLogsQueryParams.parse(req.query);
  let items = [...store.auditLogs];

  if (query.businessId) {
    items = items.filter((l) => l.businessId === query.businessId);
  }
  if (query.branchId) {
    items = items.filter((l) => l.branchId === query.branchId);
  }
  if (query.action) {
    items = items.filter((l) => l.action.toLowerCase().includes(query.action!.toLowerCase()));
  }

  const limit = query.limit || 50;
  const pageItems = items.slice(0, limit);

  const data = ListAuditLogsResponse.parse({
    items: pageItems,
    nextCursor: items.length > limit ? pageItems[pageItems.length - 1].id : null,
  });

  res.json(data);
});

// Append-only audit integrity enforcement
router.put("/audit-logs/:id", requireAuth, (req, res, next) => {
  try {
    store.updateAuditLog(req.params.id);
  } catch (err) {
    next(err);
  }
});

router.delete("/audit-logs/:id", requireAuth, (req, res, next) => {
  try {
    store.deleteAuditLog(req.params.id);
  } catch (err) {
    next(err);
  }
});

export default router;
