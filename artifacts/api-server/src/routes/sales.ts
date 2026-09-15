import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { optionalAuth } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. Customer Credit & Limit Check Endpoint
router.get("/sales/customer-credit-check/:customerId", (req: Request, res: Response): void => {
  try {
    const customer = store.customers.find((c) => c.id === req.params.customerId);
    if (!customer) {
      res.status(404).json({ error: `Customer ${req.params.customerId} not found` });
      return;
    }

    const currentOutstanding = store.getCustomerOutstandingBalance(customer.id);
    const availableCredit = Math.max(0, customer.creditLimit - currentOutstanding);
    const overdueStatus = store.getCustomerOverdueStatus(customer.id);

    res.json({
      customerId: customer.id,
      customerName: customer.name,
      customerCode: customer.code,
      creditLimit: customer.creditLimit,
      creditDays: customer.creditDays,
      currentOutstanding: Number(currentOutstanding.toFixed(4)),
      availableCredit: Number(availableCredit.toFixed(4)),
      isOverLimit: currentOutstanding > customer.creditLimit,
      overdueStatus,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. List Sales Invoices
router.get("/sales/invoices", (req: Request, res: Response): void => {
  try {
    const { businessId, status, invoiceType, customerId } = req.query;
    let invoices = [...store.salesInvoices];

    if (businessId) {
      invoices = invoices.filter((inv) => inv.businessId === businessId);
    }
    if (status) {
      invoices = invoices.filter((inv) => inv.status === status);
    }
    if (invoiceType) {
      invoices = invoices.filter((inv) => inv.invoiceType === invoiceType);
    }
    if (customerId) {
      invoices = invoices.filter((inv) => inv.customerId === customerId);
    }

    // Attach items
    const enriched = invoices.map((inv) => ({
      ...inv,
      items: store.salesInvoiceItems.filter((it) => it.salesInvoiceId === inv.id),
      receipts: store.salesReceipts.filter((r) => r.salesInvoiceId === inv.id),
    }));

    res.json({ data: enriched, invoices: enriched, total: enriched.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Get Single Sales Invoice
router.get("/sales/invoices/:id", optionalAuth, (req: Request, res: Response): void => {
  try {
    const invoice = store.salesInvoices.find((inv) => inv.id === req.params.id);
    if (!invoice) {
      res.status(404).json({ error: `Sales invoice ${req.params.id} not found` });
      return;
    }

    if (req.session && !req.session.roleName.toLowerCase().includes("super administrator")) {
      if (req.session.businessId && invoice.businessId !== req.session.businessId) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit sales records.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }
    }

    const items = store.salesInvoiceItems.filter((it) => it.salesInvoiceId === invoice.id);
    const receipts = store.salesReceipts.filter((r) => r.salesInvoiceId === invoice.id);
    const returns = store.salesReturns.filter((ret) => ret.salesInvoiceId === invoice.id);
    const journalEntry = invoice.journalEntryId
      ? store.journalEntries.find((j) => j.id === invoice.journalEntryId)
      : null;
    const cogsJournalEntry = invoice.cogsJournalEntryId
      ? store.journalEntries.find((j) => j.id === invoice.cogsJournalEntryId)
      : null;

    res.json({
      data: invoice,
      invoice,
      items,
      receipts,
      returns,
      journalEntry,
      cogsJournalEntry,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update Sales Invoice (Blocked if POSTED)
router.put("/sales/invoices/:id", (req: Request, res: Response): void => {
  try {
    const invoice = store.updateSalesInvoice(req.params.id, req.body);
    res.json({ data: invoice, invoice });
  } catch (error: any) {
    const isLocked = error.message.includes("DOCUMENT_LOCKED_IMMUTABLE");
    res.status(400).json({ error: error.message, code: isLocked ? "DOCUMENT_LOCKED" : "ERROR" });
  }
});

// Reverse Posted Sales Invoice
router.post("/sales/invoices/:id/reverse", (req: Request, res: Response): void => {
  try {
    const { reason, actorId, actorName } = req.body;
    if (!reason) {
      res.status(400).json({ error: "Reversal reason is required." });
      return;
    }
    const invoice = store.reverseSalesInvoice({
      id: req.params.id,
      reason,
      actorId: actorId || store.user.id,
      actorName: actorName || store.user.displayName,
    });
    res.json({
      data: invoice,
      invoice,
      message: "Sales invoice successfully reversed with counter-entries in General Ledger.",
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 4. Create Sales Invoice / POS Ticket
router.post("/sales/invoices", (req: Request, res: Response): void => {
  try {
    const {
      organizationId,
      businessId,
      branchId,
      warehouseId,
      invoiceType,
      customerId,
      invoiceDate,
      dueDate,
      periodId,
      currency,
      notes,
      overrideCreditLimit,
      overrideReason,
      items,
      autoPost,
      payment,
    } = req.body;

    const resolvedOrgId = organizationId || store.organizations[0].id;
    if (!businessId || !branchId || !warehouseId || !invoiceType || !items) {
      res.status(400).json({
        error: "Missing required fields: businessId, branchId, warehouseId, invoiceType, items",
      });
      return;
    }

    const actorId = store.user.id;
    const actorName = store.user.displayName;

    const invoice = store.createSalesInvoice({
      organizationId: resolvedOrgId,
      businessId,
      branchId,
      warehouseId,
      invoiceType,
      customerId,
      invoiceDate: invoiceDate ? new Date(invoiceDate) : new Date(),
      dueDate: dueDate ? new Date(dueDate) : null,
      periodId,
      currency,
      notes,
      overrideCreditLimit: Boolean(overrideCreditLimit),
      overrideReason,
      items,
      autoPost: Boolean(autoPost),
      payment,
      actorId,
      actorName,
    });

    res.status(201).json({ data: invoice, invoice });
  } catch (error: any) {
    const statusCode = error.message.includes("CREDIT_LIMIT_EXCEEDED") || error.message.includes("CREDIT_DAYS_OVERDUE")
      ? 403
      : 400;
    res.status(statusCode).json({ error: error.message });
  }
});

// 5. Submit Sales Invoice
router.post("/sales/invoices/:id/submit", (req: Request, res: Response): void => {
  try {
    const invoice = store.submitSalesInvoice(req.params.id, store.user.id);
    res.json({ data: invoice, invoice, message: "Invoice submitted successfully" });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 6. Approve Sales Invoice
router.post("/sales/invoices/:id/approve", (req: Request, res: Response): void => {
  try {
    const invoice = store.approveSalesInvoice(req.params.id, store.user.id, store.user.displayName);
    res.json({ data: invoice, invoice, message: "Invoice approved successfully" });
  } catch (error: any) {
    const statusCode = error.message.includes("CREDIT_LIMIT_EXCEEDED") ? 403 : 400;
    res.status(statusCode).json({ error: error.message });
  }
});

// 7. Post Sales Invoice (Double-Entry & Perpetual COGS)
router.post("/sales/invoices/:id/post", (req: Request, res: Response): void => {
  try {
    const { payment } = req.body || {};
    const invoice = store.postSalesInvoice({
      id: req.params.id,
      actorId: store.user.id,
      actorName: store.user.displayName,
      payment,
    });
    res.json({
      data: invoice,
      invoice,
      message: `Invoice ${invoice.invoiceNumber} posted. GL and Perpetual COGS journals created.`,
    });
  } catch (error: any) {
    const statusCode = error.message.includes("CREDIT_LIMIT_EXCEEDED") ? 403 : 400;
    res.status(statusCode).json({ error: error.message });
  }
});

// 8. Create Sales Receipt
router.post("/sales/receipts", (req: Request, res: Response): void => {
  try {
    const {
      organizationId,
      businessId,
      branchId,
      salesInvoiceId,
      paymentMethod,
      destinationAccountId,
      amount,
      tenderedAmount,
      referenceNumber,
    } = req.body;

    if (!salesInvoiceId || !paymentMethod || !amount) {
      res.status(400).json({
        error: "Missing required fields: salesInvoiceId, paymentMethod, amount",
      });
      return;
    }

    const defaultCashAccount = store.accounts.find((a) => a.code === "1110")?.id || "";
    const receipt = store.createSalesReceipt({
      organizationId: organizationId || store.organizations[0].id,
      businessId: businessId || store.businesses[0].id,
      branchId: branchId || store.branches[0].id,
      salesInvoiceId,
      paymentMethod,
      destinationAccountId: destinationAccountId || defaultCashAccount,
      amount: Number(amount),
      tenderedAmount: tenderedAmount ? Number(tenderedAmount) : undefined,
      referenceNumber,
      actorId: store.user.id,
      actorName: store.user.displayName,
    });

    res.status(201).json({ data: receipt, receipt });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 9. List Sales Receipts
router.get("/sales/receipts", (req: Request, res: Response): void => {
  try {
    const { businessId, salesInvoiceId, customerId } = req.query;
    let receipts = [...store.salesReceipts];

    if (businessId) {
      receipts = receipts.filter((r) => r.businessId === businessId);
    }
    if (salesInvoiceId) {
      receipts = receipts.filter((r) => r.salesInvoiceId === salesInvoiceId);
    }
    if (customerId) {
      receipts = receipts.filter((r) => r.customerId === customerId);
    }

    res.json({ data: receipts, receipts, total: receipts.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 10. Create Sales Return / Refund
router.post("/sales/returns", (req: Request, res: Response): void => {
  try {
    const { salesInvoiceId, returnType, reason, items } = req.body;
    if (!salesInvoiceId || !returnType || !reason) {
      res.status(400).json({
        error: "Missing required fields: salesInvoiceId, returnType, reason",
      });
      return;
    }

    const salesReturn = store.createSalesReturn({
      salesInvoiceId,
      returnType,
      reason,
      items,
      actorId: store.user.id,
      actorName: store.user.displayName,
    });

    res.status(201).json({ data: salesReturn, salesReturn });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 11. List Sales Returns
router.get("/sales/returns", (req: Request, res: Response): void => {
  try {
    const { businessId, salesInvoiceId } = req.query;
    let returns = [...store.salesReturns];

    if (businessId) {
      returns = returns.filter((r) => r.businessId === businessId);
    }
    if (salesInvoiceId) {
      returns = returns.filter((r) => r.salesInvoiceId === salesInvoiceId);
    }

    res.json({ data: returns, returns, total: returns.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 12. Sales Reports
router.get("/sales/reports/summary", (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || store.businesses[0].id;
    const reports = store.getSalesReports(businessId);
    res.json({ data: reports, summary: reports.summary });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/sales/reports/by-product", (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || store.businesses[0].id;
    const reports = store.getSalesReports(businessId);
    res.json({ data: reports, byProduct: reports.byProduct });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
