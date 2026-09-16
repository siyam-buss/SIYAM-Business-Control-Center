import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. List Goods Receipts
router.get(
  "/goods-receipts",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  enforceScope("warehouse"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, warehouseId, status, supplierId, purchaseOrderId } = req.query;
      let grns = [...v4Manager.goodsReceipts];

      if (organizationId) grns = grns.filter((g) => g.organizationId === organizationId);
      if (businessId) grns = grns.filter((g) => g.businessId === businessId);
      if (branchId) grns = grns.filter((g) => g.branchId === branchId);
      if (warehouseId) grns = grns.filter((g) => g.warehouseId === warehouseId);
      if (status) grns = grns.filter((g) => g.status === status);
      if (supplierId) grns = grns.filter((g) => g.supplierId === supplierId);
      if (purchaseOrderId) grns = grns.filter((g) => g.purchaseOrderId === purchaseOrderId);

      const enriched = grns.map((g) => ({
        ...g,
        items: v4Manager.goodsReceiptItems.filter((it) => it.goodsReceiptId === g.id),
      }));

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 2. Get Single Goods Receipt
router.get(
  "/goods-receipts/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const grn = v4Manager.goodsReceipts.find((g) => g.id === req.params.id);
      if (!grn) {
        res.status(404).json({ error: `Goods receipt ${req.params.id} not found.` });
        return;
      }
      const items = v4Manager.goodsReceiptItems.filter((it) => it.goodsReceiptId === grn.id);
      res.json({ ...grn, items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 3. Create Goods Receipt (GRN)
router.post(
  "/goods-receipts",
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
        purchaseOrderId,
        supplierId,
        receiptDate,
        periodId,
        notes,
        items,
        autoPost,
      } = req.body;

      if (!organizationId || !businessId || !branchId || !warehouseId || !supplierId) {
        res.status(400).json({
          error: "Missing required fields: organizationId, businessId, branchId, warehouseId, and supplierId are mandatory.",
        });
        return;
      }

      const actorId = req.userContext?.id || store.user.id;
      const grn = v4Manager.createGoodsReceipt({
        organizationId,
        businessId,
        branchId,
        warehouseId,
        purchaseOrderId,
        supplierId,
        receiptDate,
        periodId,
        notes,
        items,
        receivedBy: actorId,
        autoPost: autoPost === true || autoPost === "true",
      });

      res.status(201).json(grn);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 4. Post Goods Receipt (WAC recalculation + GL Double-Entry DR 1300 / CR 2120)
router.post(
  "/goods-receipts/:id/post",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;
      const grn = v4Manager.postGoodsReceipt({
        id: req.params.id,
        actorId,
        actorName,
      });

      res.json(grn);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
