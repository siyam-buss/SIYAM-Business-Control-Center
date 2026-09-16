import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. List Purchase Returns
router.get(
  "/purchase-returns",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  enforceScope("warehouse"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, warehouseId, status, supplierId } = req.query;
      let prs = [...v4Manager.purchaseReturns];

      if (organizationId) prs = prs.filter((p) => p.organizationId === organizationId);
      if (businessId) prs = prs.filter((p) => p.businessId === businessId);
      if (branchId) prs = prs.filter((p) => p.branchId === branchId);
      if (warehouseId) prs = prs.filter((p) => p.warehouseId === warehouseId);
      if (status) prs = prs.filter((p) => p.status === status);
      if (supplierId) prs = prs.filter((p) => p.supplierId === supplierId);

      const enriched = prs.map((p) => ({
        ...p,
        items: v4Manager.purchaseReturnItems.filter((it) => it.purchaseReturnId === p.id),
      }));

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 2. Get Single Purchase Return
router.get(
  "/purchase-returns/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const pr = v4Manager.purchaseReturns.find((p) => p.id === req.params.id);
      if (!pr) {
        res.status(404).json({ error: `Purchase return ${req.params.id} not found.` });
        return;
      }
      const items = v4Manager.purchaseReturnItems.filter((it) => it.purchaseReturnId === pr.id);
      res.json({ ...pr, items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 3. Create Purchase Return (Debit Note)
router.post(
  "/purchase-returns",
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
        purchaseInvoiceId,
        goodsReceiptId,
        returnDate,
        periodId,
        reason,
        items,
      } = req.body;

      if (!organizationId || !businessId || !branchId || !warehouseId || !supplierId || !reason) {
        res.status(400).json({
          error: "organizationId, businessId, branchId, warehouseId, supplierId, and reason are mandatory.",
        });
        return;
      }

      const actorId = req.userContext?.id || store.user.id;
      const pr = v4Manager.createPurchaseReturn({
        organizationId,
        businessId,
        branchId,
        warehouseId,
        supplierId,
        purchaseInvoiceId,
        goodsReceiptId,
        returnDate,
        periodId,
        reason,
        items,
        createdBy: actorId,
      });

      res.status(201).json(pr);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 4. Submit Purchase Return
router.post(
  "/purchase-returns/:id/submit",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const pr = v4Manager.submitPurchaseReturn(req.params.id, actorId);
      res.json(pr);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 5. Post Purchase Return (Reverses stock & AP)
router.post(
  "/purchase-returns/:id/post",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;
      const pr = v4Manager.postPurchaseReturn({
        id: req.params.id,
        actorId,
        actorName,
      });

      res.json(pr);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
