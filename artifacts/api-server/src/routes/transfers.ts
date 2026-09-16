import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. List Stock Transfers
router.get(
  "/transfers",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, sourceWarehouseId, destinationWarehouseId, status } = req.query;
      let transfers = [...v4Manager.stockTransfers];

      if (organizationId) transfers = transfers.filter((t) => t.organizationId === organizationId);
      if (businessId) transfers = transfers.filter((t) => t.businessId === businessId);
      if (sourceWarehouseId) transfers = transfers.filter((t) => t.sourceWarehouseId === sourceWarehouseId);
      if (destinationWarehouseId) transfers = transfers.filter((t) => t.destinationWarehouseId === destinationWarehouseId);
      if (status) transfers = transfers.filter((t) => t.status === status);

      const enriched = transfers.map((t) => ({
        ...t,
        items: v4Manager.stockTransferItems.filter((it) => it.stockTransferId === t.id),
      }));

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 2. Get Single Stock Transfer
router.get(
  "/transfers/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const transfer = v4Manager.stockTransfers.find((t) => t.id === req.params.id);
      if (!transfer) {
        res.status(404).json({ error: `Stock transfer ${req.params.id} not found.` });
        return;
      }
      const items = v4Manager.stockTransferItems.filter((it) => it.stockTransferId === transfer.id);
      res.json({ ...transfer, items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 3. Create Stock Transfer
router.post(
  "/transfers",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const {
        organizationId,
        businessId,
        sourceBranchId,
        sourceWarehouseId,
        destinationBranchId,
        destinationWarehouseId,
        transferDate,
        periodId,
        notes,
        items,
      } = req.body;

      if (!organizationId || !businessId || !sourceWarehouseId || !destinationWarehouseId) {
        res.status(400).json({
          error: "organizationId, businessId, sourceWarehouseId, and destinationWarehouseId are mandatory.",
        });
        return;
      }

      const actorId = req.userContext?.id || store.user.id;
      const transfer = v4Manager.createStockTransfer({
        organizationId,
        businessId,
        sourceBranchId: sourceBranchId || "00000000-0000-4000-8000-000000000021",
        sourceWarehouseId,
        destinationBranchId: destinationBranchId || "00000000-0000-4000-8000-000000000021",
        destinationWarehouseId,
        transferDate,
        periodId,
        notes,
        items,
        createdBy: actorId,
      });

      res.status(201).json(transfer);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 4. Submit Transfer for Approval
router.post(
  "/transfers/:id/submit",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const transfer = v4Manager.submitStockTransfer(req.params.id, actorId);
      res.json(transfer);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 5. Approve Transfer (Maker-Checker enforced)
router.post(
  "/transfers/:id/approve",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const approverId = req.userContext?.id || store.user.id;
      const approverName = req.userContext?.displayName || store.user.displayName;
      const transfer = v4Manager.approveStockTransfer(req.params.id, approverId, approverName);
      res.json(transfer);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 6. Dispatch Transfer (DR 1350 Goods in Transit / CR 1300 Source Inventory)
router.post(
  "/transfers/:id/dispatch",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;
      const transfer = v4Manager.dispatchStockTransfer({
        id: req.params.id,
        actorId,
        actorName,
      });
      res.json(transfer);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 7. Receive Transfer (DR 1300 Destination Inventory / CR 1350 Goods in Transit)
router.post(
  "/transfers/:id/receive",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;
      const transfer = v4Manager.receiveStockTransfer({
        id: req.params.id,
        actorId,
        actorName,
      });
      res.json(transfer);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
