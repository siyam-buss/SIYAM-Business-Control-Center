import { Router, type IRouter } from "express";
import {
  ListApprovalRequestsResponse,
  ListApprovalRequestsQueryParams,
} from "@workspace/api-zod";
import { store } from "../data/store";
import { requireAuth, requirePermission } from "../middlewares/authMiddleware";

const router: IRouter = Router();

router.get("/approvals", (req, res) => {
  const query = ListApprovalRequestsQueryParams.parse(req.query);
  let items = [...store.approvalRequests];

  if (query.status) {
    items = items.filter((a) => a.status === query.status);
  }

  const data = ListApprovalRequestsResponse.parse(items);
  res.json(data);
});

router.post("/approvals/:id/approve", requireAuth, requirePermission("approvals.decide"), (req, res, next) => {
  try {
    const approverId = req.session!.userId;
    const approverName = req.session!.userDisplayName;
    const updated = store.approveApprovalRequest(req.params.id, approverId, approverName);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.post("/approvals/:id/reject", requireAuth, requirePermission("approvals.decide"), (req, res, next) => {
  try {
    const approverId = req.session!.userId;
    const approverName = req.session!.userDisplayName;
    const { reason } = req.body || {};
    const updated = store.rejectApprovalRequest(req.params.id, approverId, approverName, reason);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

export default router;
