import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. List Stock Adjustments
router.get(
  "/adjustments",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  enforceScope("warehouse"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, warehouseId, status, reasonCode } = req.query;
      let adjustments = [...v4Manager.stockAdjustments];

      if (organizationId) adjustments = adjustments.filter((a) => a.organizationId === organizationId);
      if (businessId) adjustments = adjustments.filter((a) => a.businessId === businessId);
      if (branchId) adjustments = adjustments.filter((a) => a.branchId === branchId);
      if (warehouseId) adjustments = adjustments.filter((a) => a.warehouseId === warehouseId);
      if (status) adjustments = adjustments.filter((a) => a.status === status);
      if (reasonCode) adjustments = adjustments.filter((a) => a.reasonCode === reasonCode);

      const enriched = adjustments.map((a) => ({
        ...a,
        items: v4Manager.stockAdjustmentItems.filter((it) => it.stockAdjustmentId === a.id),
      }));

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 2. Get Single Stock Adjustment
router.get(
  "/adjustments/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const adjustment = v4Manager.stockAdjustments.find((a) => a.id === req.params.id);
      if (!adjustment) {
        res.status(404).json({ error: `Stock adjustment ${req.params.id} not found.` });
        return;
      }
      const items = v4Manager.stockAdjustmentItems.filter((it) => it.stockAdjustmentId === adjustment.id);
      res.json({ ...adjustment, items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 3. Create Stock Adjustment
router.post(
  "/adjustments",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  enforceScope("warehouse"),
  (req: Request, res: Response): void => {
    try {
      const {
        organizationId,
        businessId,
        branchId,
        warehouseId,
        adjustmentDate,
        reasonCode,
        periodId,
        notes,
        items,
        autoSubmit,
      } = req.body;

      if (!organizationId || !businessId || !branchId || !warehouseId || !reasonCode) {
        res.status(400).json({
          error: "organizationId, businessId, branchId, warehouseId, and reasonCode are mandatory.",
        });
        return;
      }

      const actorId = req.userContext?.id || store.user.id;
      const adjustment = v4Manager.createStockAdjustment({
        organizationId,
        businessId,
        branchId,
        warehouseId,
        adjustmentDate,
        reasonCode,
        periodId,
        notes,
        items,
        createdBy: actorId,
        autoSubmit: autoSubmit === true || autoSubmit === "true",
      });

      res.status(201).json(adjustment);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 4. Submit Adjustment for Approval
router.post(
  "/adjustments/:id/submit",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const adjustment = v4Manager.submitStockAdjustment(req.params.id, actorId);
      res.json(adjustment);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 5. Approve Adjustment (Maker-Checker Enforced: Maker cannot approve their own adjustment)
router.post(
  "/adjustments/:id/approve",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const approverId = req.userContext?.id || store.user.id;
      const approverName = req.userContext?.displayName || store.user.displayName;
      const adjustment = v4Manager.approveStockAdjustment(req.params.id, approverId, approverName);
      res.json(adjustment);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 6. Post Adjustment (Applies stock variances + posts GL gain/loss)
router.post(
  "/adjustments/:id/post",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;
      const adjustment = v4Manager.postStockAdjustment({
        id: req.params.id,
        actorId,
        actorName,
      });
      res.json(adjustment);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
