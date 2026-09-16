import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. List Purchase Invoices
router.get(
  "/purchase-invoices",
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
        status,
        supplierId,
        goodsReceiptId,
        purchaseOrderId,
      } = req.query;

      let pis = [...v4Manager.purchaseInvoices];

      if (organizationId) pis = pis.filter((p) => p.organizationId === organizationId);
      if (businessId) pis = pis.filter((p) => p.businessId === businessId);
      if (branchId) pis = pis.filter((p) => p.branchId === branchId);
      if (warehouseId) pis = pis.filter((p) => p.warehouseId === warehouseId);
      if (status) pis = pis.filter((p) => p.status === status);
      if (supplierId) pis = pis.filter((p) => p.supplierId === supplierId);
      if (goodsReceiptId) pis = pis.filter((p) => p.goodsReceiptId === goodsReceiptId);
      if (purchaseOrderId) pis = pis.filter((p) => p.purchaseOrderId === purchaseOrderId);

      const enriched = pis.map((p) => ({
        ...p,
        items: v4Manager.purchaseInvoiceItems.filter((it) => it.purchaseInvoiceId === p.id),
      }));

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 2. Get Single Purchase Invoice
router.get(
  "/purchase-invoices/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const pi = v4Manager.purchaseInvoices.find((p) => p.id === req.params.id);
      if (!pi) {
        res.status(404).json({ error: `Purchase invoice ${req.params.id} not found.` });
        return;
      }
      const items = v4Manager.purchaseInvoiceItems.filter((it) => it.purchaseInvoiceId === pi.id);
      res.json({ ...pi, items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 3. Create Purchase Invoice (Vendor Bill)
router.post(
  "/purchase-invoices",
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
        supplierInvoiceNumber,
        purchaseOrderId,
        goodsReceiptId,
        invoiceDate,
        dueDate,
        periodId,
        currency,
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
      const pi = v4Manager.createPurchaseInvoice({
        organizationId,
        businessId,
        branchId,
        warehouseId,
        supplierId,
        supplierInvoiceNumber,
        purchaseOrderId,
        goodsReceiptId,
        invoiceDate,
        dueDate,
        periodId,
        currency,
        notes,
        items,
        autoPost: autoPost === true || autoPost === "true",
        createdBy: actorId,
      });

      res.status(201).json(pi);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 4. Post Purchase Invoice (DR 2120 / DR 1150 / CR 2110)
router.post(
  "/purchase-invoices/:id/post",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;
      const pi = v4Manager.postPurchaseInvoice({
        id: req.params.id,
        actorId,
        actorName,
      });

      res.json(pi);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// 5. Reverse Purchase Invoice
router.post(
  "/purchase-invoices/:id/reverse",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;
      const { reason } = req.body;

      if (!reason) {
        res.status(400).json({ error: "Reason is required to reverse a purchase invoice." });
        return;
      }

      const pi = v4Manager.reversePurchaseInvoice({
        id: req.params.id,
        reason,
        actorId,
        actorName,
      });

      res.json(pi);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
