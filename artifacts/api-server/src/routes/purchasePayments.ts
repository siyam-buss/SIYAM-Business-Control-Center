import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. List Purchase Payments
router.get(
  "/purchase-payments",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, purchaseInvoiceId, supplierId } = req.query;
      let payments = [...v4Manager.purchasePayments];

      if (organizationId) payments = payments.filter((p) => p.organizationId === organizationId);
      if (businessId) payments = payments.filter((p) => p.businessId === businessId);
      if (branchId) payments = payments.filter((p) => p.branchId === branchId);
      if (purchaseInvoiceId) payments = payments.filter((p) => p.purchaseInvoiceId === purchaseInvoiceId);
      if (supplierId) payments = payments.filter((p) => p.supplierId === supplierId);

      res.json(payments);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 2. Record Purchase Payment
router.post(
  "/purchase-payments",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const {
        organizationId,
        businessId,
        branchId,
        purchaseInvoiceId,
        paymentMethod,
        sourceAccountId,
        amount,
        referenceNumber,
        paymentDate,
        notes,
      } = req.body;

      if (!purchaseInvoiceId || !amount) {
        res.status(400).json({
          error: "purchaseInvoiceId and amount are mandatory.",
        });
        return;
      }

      const pi = v4Manager.purchaseInvoices.find((p) => p.id === purchaseInvoiceId);
      if (!pi) {
        res.status(404).json({ error: `Purchase invoice ${purchaseInvoiceId} not found.` });
        return;
      }

      const actorId = req.userContext?.id || store.user.id;
      const payment = v4Manager.createPurchasePayment({
        organizationId: organizationId || pi.organizationId,
        businessId: businessId || pi.businessId,
        branchId: branchId || pi.branchId,
        purchaseInvoiceId,
        paymentMethod: paymentMethod || "BANK_TRANSFER",
        sourceAccountId,
        amount: Number(amount),
        referenceNumber,
        paymentDate,
        notes,
        createdBy: actorId,
      });

      res.status(201).json(payment);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
