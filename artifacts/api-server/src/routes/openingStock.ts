import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// Record Opening Stock Balance (Initial entry + Double-entry DR 1300 Inventory / CR 3200 Retained Earnings)
router.post(
  "/opening-stock",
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
        productId,
        variantId,
        quantity,
        unitCost,
        entryDate,
        periodId,
        notes,
      } = req.body;

      if (!organizationId || !businessId || !branchId || !warehouseId || !productId || quantity === undefined || unitCost === undefined) {
        res.status(400).json({
          error: "organizationId, businessId, branchId, warehouseId, productId, quantity, and unitCost are mandatory.",
        });
        return;
      }

      const actorId = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;

      const result = v4Manager.recordOpeningStock({
        organizationId,
        businessId,
        branchId,
        warehouseId,
        productId,
        variantId,
        quantity: Number(quantity),
        unitCost: Number(unitCost),
        entryDate: entryDate ? new Date(entryDate) : new Date(),
        periodId,
        notes,
        createdBy: actorId,
        createdByName: actorName,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
