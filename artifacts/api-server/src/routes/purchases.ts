import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. List Purchase Orders
router.get(
  "/purchases",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  enforceScope("warehouse"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, warehouseId, status, supplierId } = req.query;
      let pos = [...v4Manager.purchaseOrders];

      if (organizationId) {
        pos = pos.filter((p) => p.organizationId === organizationId);
      }
      if (businessId) {
        pos = pos.filter((p) => p.businessId === businessId);
      }
      if (branchId) {
        pos = pos.filter((p) => p.branchId === branchId);
      }
      if (warehouseId) {
        pos = pos.filter((p) => p.warehouseId === warehouseId);
      }
      if (status) {
        pos = pos.filter((p) => p.status === status);
      }
      if (supplierId) {
        pos = pos.filter((p) => p.supplierId === supplierId);
      }

      const enriched = pos.map((p) => ({
        ...p,
        items: v4Manager.purchaseOrderItems.filter((it) => it.purchaseOrderId === p.id),
      }));

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 2. Get Single Purchase Order
router.get(
  "/purchases/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const po = v4Manager.purchaseOrders.find((p) => p.id === req.params.id);
      if (!po) {
        res.status(404).json({ error: `Purchase order ${req.params.id} not found.` });
        return;
      }
      const items = v4Manager.purchaseOrderItems.filter((it) => it.purchaseOrderId === po.id);
      res.json({ ...po, items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 3. Create Purchase Order
router.post(
  "/purchases",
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
        supplierId,
        orderDate,
        expectedDeliveryDate,
        periodId,
        currency,
        notes,
        items,
      } = req.body;

      if (!organizationId || !businessId || !branchId || !warehouseId || !supplierId) {
        res.status(400).json({
          error: "Missing required fields: organizationId, businessId, branchId, warehouseId, and supplierId are mandatory.",
        });
        return;
      }

      const actorId = req.userContext?.id || store.user.id;
      const po = v4Manager.createPurchaseOrder({
        organizationId,
        businessId,
        branchId,
        warehouseId,
        supplierId,
        orderDate,
        expectedDeliveryDate,
        periodId,
        currency,
        notes,
        items,
        createdBy: actorId,
      });

      res.status(201).json(po);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 4. Submit Purchase Order
router.post(
  "/purchases/:id/submit",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const po = v4Manager.submitPurchaseOrder(req.params.id, actorId);
      res.json(po);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 5. Approve Purchase Order
router.post(
  "/purchases/:id/approve",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const approverId = req.userContext?.id || store.user.id;
      const approverName = req.userContext?.displayName || store.user.displayName;
      const po = v4Manager.approvePurchaseOrder(req.params.id, approverId, approverName);
      res.json(po);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 6. Cancel Purchase Order
router.post(
  "/purchases/:id/cancel",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const { reason } = req.body;
      const po = v4Manager.cancelPurchaseOrder(req.params.id, actorId, reason);
      res.json(po);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
