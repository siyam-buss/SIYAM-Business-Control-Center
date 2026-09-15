import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import app from "../app";
import { store } from "../data/store";

describe("Phase 3: Sales & POS Foundation Test Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let authToken: string;

  const org = store.organizations[0];
  const biz = store.businesses[0];
  const branch = store.branches[0];
  const warehouse = store.warehouses[0];
  const product1 = store.products[0]; // Samsung S24 Ultra (Standard cost: 110,000, Standard price: 125,000)
  const product2 = store.products[1] || store.products[0];
  const customerCorporate = store.customers.find((c) => c.code === "CUST-0001")!;
  const customerIndividual = store.customers.find((c) => c.code === "CUST-0002")!;

  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        if (address && typeof address === "object") {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });

    // Create Super Admin session token
    const adminRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "siyam@siyamgroup.com",
        roleName: "Super Administrator",
      }),
    });
    const adminData = await adminRes.json();
    authToken = adminData.token;
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  describe("1. Core Sales & POS Engine", () => {
    test("Cash Sale / POS Ticket with instant settlement & perpetual COGS recognition", () => {
      const initialJournalsCount = store.journalEntries.length;

      const posInvoice = store.createSalesInvoice({
        organizationId: org.id,
        businessId: biz.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "POS_TICKET",
        items: [
          {
            productId: product1.id,
            quantity: 2,
            unitPrice: 130000,
            discountPercentage: 5,
          },
        ],
        autoPost: true,
        payment: {
          paymentMethod: "CASH",
          amount: 247000,
          tenderedAmount: 250000,
        },
        actorId: store.user.id,
        actorName: store.user.displayName,
      });

      assert.equal(posInvoice.status, "POSTED", "POS ticket auto-posted");
      assert.equal(posInvoice.isImmutable, true, "POS ticket is immutable once posted");
      assert.equal(posInvoice.subtotalAmount, 260000, "Subtotal: 2 * 130,000 = 260,000");
      assert.equal(posInvoice.discountAmount, 13000, "5% discount on 260,000 = 13,000");
      assert.equal(posInvoice.totalAmount, 247000, "Net total = 247,000");
      assert.equal(posInvoice.paidAmount, 247000, "Paid amount fully settled");
      assert.equal(posInvoice.balanceAmount, 0, "Balance amount zero after full cash settlement");

      // Check receipts
      const receipts = store.salesReceipts.filter((r) => r.salesInvoiceId === posInvoice.id);
      assert.equal(receipts.length, 1, "One sales receipt recorded");
      assert.equal(receipts[0].amount, 247000, "Receipt amount matches");
      assert.equal(receipts[0].changeAmount, 3000, "Change calculated: 250,000 - 247,000 = 3,000");

      // Verify GL Revenue double-entry
      assert.ok(posInvoice.journalEntryId, "Revenue journal entry linked");
      const revJournal = store.journalEntries.find((j) => j.id === posInvoice.journalEntryId);
      assert.ok(revJournal, "Revenue journal entry exists");
      assert.equal(revJournal!.status, "POSTED", "Journal status is POSTED");
      assert.equal(revJournal!.totalDebit, revJournal!.totalCredit, "Double-entry balance: Debit = Credit");
      assert.equal(revJournal!.totalDebit, 247000, "Journal amount matches invoice total");

      // Verify Perpetual COGS double-entry (Debit COGS 5000, Credit Inventory 1300)
      assert.ok(posInvoice.cogsJournalEntryId, "COGS journal entry linked");
      const cogsJournal = store.journalEntries.find((j) => j.id === posInvoice.cogsJournalEntryId);
      assert.ok(cogsJournal, "COGS journal entry exists");
      assert.equal(cogsJournal!.status, "POSTED", "COGS journal status is POSTED");
      assert.equal(cogsJournal!.totalDebit, cogsJournal!.totalCredit, "COGS balance: Debit = Credit");
      assert.equal(cogsJournal!.totalDebit, posInvoice.totalCogsAmount, "COGS amount equals total item cost");

      // Check GL accounts on COGS journal
      const cogsLine = cogsJournal!.lines.find((l) => Number(l.debit) > 0);
      const invLine = cogsJournal!.lines.find((l) => Number(l.credit) > 0);
      assert.ok(cogsLine, "Debit line exists for COGS");
      assert.ok(invLine, "Credit line exists for Inventory");

      assert.equal(store.journalEntries.length, initialJournalsCount + 2, "2 journals posted (Sales + COGS)");
    });

    test("Credit Sale State Machine (Draft -> Submitted -> Approved -> Posted)", () => {
      // Initial Draft
      const invoice = store.createSalesInvoice({
        organizationId: org.id,
        businessId: biz.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "CREDIT_SALE",
        customerId: customerCorporate.id,
        items: [
          {
            productId: product1.id,
            quantity: 1,
            unitPrice: 130000,
            discountPercentage: 0,
          },
        ],
        autoPost: false,
        actorId: store.user.id,
        actorName: store.user.displayName,
      });

      assert.equal(invoice.status, "DRAFT", "Initial status is DRAFT");
      assert.equal(invoice.isImmutable, false, "Draft invoice is mutable");
      assert.equal(invoice.totalAmount, 130000);
      assert.equal(invoice.balanceAmount, 130000);

      // Submit
      const submitted = store.submitSalesInvoice(invoice.id, store.user.id);
      assert.equal(submitted.status, "SUBMITTED", "Status moved to SUBMITTED");

      // Approve
      const approved = store.approveSalesInvoice(invoice.id, store.user.id, store.user.displayName);
      assert.equal(approved.status, "APPROVED", "Status moved to APPROVED");

      // Post
      const posted = store.postSalesInvoice({
        id: invoice.id,
        actorId: store.user.id,
        actorName: store.user.displayName,
      });

      assert.equal(posted.status, "POSTED", "Status moved to POSTED");
      assert.equal(posted.isImmutable, true, "Posted invoice is locked/immutable");
      assert.equal(posted.balanceAmount, 130000, "Full balance is open in AR");

      // Immutability enforcement: Attempting to submit or approve posted invoice must fail
      assert.throws(
        () => store.submitSalesInvoice(invoice.id, store.user.id),
        /DOCUMENT_LOCKED_IMMUTABLE/,
        "Cannot submit posted invoice"
      );
      assert.throws(
        () => store.approveSalesInvoice(invoice.id, store.user.id, store.user.displayName),
        /DOCUMENT_LOCKED_IMMUTABLE/,
        "Cannot approve posted invoice"
      );
      assert.throws(
        () => store.postSalesInvoice({ id: invoice.id, actorId: store.user.id, actorName: store.user.displayName }),
        /DOCUMENT_LOCKED_IMMUTABLE/,
        "Cannot re-post posted invoice"
      );
    });

    test("CREDIT LIMIT ENFORCEMENT (Mandatory block & Maker-Checker override)", () => {
      // Current customer corporate credit limit is ৳500,000.
      // Already posted an invoice of ৳130,000 in previous test.
      const currentOutstanding = store.getCustomerOutstandingBalance(customerCorporate.id);
      assert.equal(currentOutstanding, 130000, "Current outstanding balance is ৳130,000");

      // Attempt 1: Invoice of 3 units @ 130,000 = ৳390,000 (Projected = 130,000 + 390,000 = 520,000 > 500,000 limit)
      // Must be BLOCKED!
      assert.throws(
        () => {
          store.createSalesInvoice({
            organizationId: org.id,
            businessId: biz.id,
            branchId: branch.id,
            warehouseId: warehouse.id,
            invoiceType: "CREDIT_SALE",
            customerId: customerCorporate.id,
            items: [
              {
                productId: product1.id,
                quantity: 3,
                unitPrice: 130000,
              },
            ],
            overrideCreditLimit: false,
            actorId: store.user.id,
            actorName: store.user.displayName,
          });
        },
        /CREDIT_LIMIT_EXCEEDED/,
        "Credit limit check MUST block sale that exceeds limit"
      );

      // Attempt 2: Maker-Checker override (overrideCreditLimit = true)
      // Must succeed when authorized override is provided!
      const overriddenInvoice = store.createSalesInvoice({
        organizationId: org.id,
        businessId: biz.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "CREDIT_SALE",
        customerId: customerCorporate.id,
        items: [
          {
            productId: product1.id,
            quantity: 3,
            unitPrice: 130000,
          },
        ],
        overrideCreditLimit: true,
        overrideReason: "Special Maker-Checker approval granted by Group Managing Director",
        autoPost: true,
        actorId: store.user.id,
        actorName: store.user.displayName,
      });

      assert.ok(overriddenInvoice, "Overridden credit sale was successfully created and posted");
      assert.equal(overriddenInvoice.overrideCreditLimit, true);
      assert.equal(overriddenInvoice.totalAmount, 390000);

      const newOutstanding = store.getCustomerOutstandingBalance(customerCorporate.id);
      assert.equal(newOutstanding, 520000, "New outstanding is ৳520,000");

      // Zero-limit customer (individual customer with limit = 0)
      assert.throws(
        () => {
          store.createSalesInvoice({
            organizationId: org.id,
            businessId: biz.id,
            branchId: branch.id,
            warehouseId: warehouse.id,
            invoiceType: "CREDIT_SALE",
            customerId: customerIndividual.id,
            items: [
              {
                productId: product1.id,
                quantity: 1,
                unitPrice: 5000,
              },
            ],
            overrideCreditLimit: false,
            actorId: store.user.id,
            actorName: store.user.displayName,
          });
        },
        /CREDIT_LIMIT_EXCEEDED/,
        "Zero-limit customer must be blocked from credit sales without override"
      );
    });

    test("Payment & Receipt settlement against Accounts Receivable", () => {
      // Find open invoices for customerCorporate
      const openInvoices = store.salesInvoices.filter(
        (inv) => inv.customerId === customerCorporate.id && inv.status === "POSTED" && inv.balanceAmount > 0
      );
      assert.ok(openInvoices.length > 0, "Has open credit invoices");
      const targetInvoice = openInvoices[0];
      const initialBalance = targetInvoice.balanceAmount;

      // Partial receipt of ৳50,000
      const receipt = store.createSalesReceipt({
        organizationId: org.id,
        businessId: biz.id,
        branchId: branch.id,
        salesInvoiceId: targetInvoice.id,
        paymentMethod: "BANK_TRANSFER",
        destinationAccountId: "00000000-0000-4000-8000-000000001120", // City Bank
        amount: 50000,
        referenceNumber: "EFT-88991122",
        actorId: store.user.id,
        actorName: store.user.displayName,
      });

      assert.equal(receipt.amount, 50000);
      assert.equal(targetInvoice.paidAmount, 50000);
      assert.equal(targetInvoice.balanceAmount, initialBalance - 50000);

      // Verify double-entry on receipt: Debit Bank (1120), Credit AR (1200)
      assert.ok(receipt.journalEntryId);
      const receiptJournal = store.journalEntries.find((j) => j.id === receipt.journalEntryId);
      assert.ok(receiptJournal);
      assert.equal(receiptJournal!.totalDebit, 50000);
      assert.equal(receiptJournal!.totalCredit, 50000);
      assert.equal(receiptJournal!.lines.length, 2);

      // Overpayment check: Attempting to pay more than balance must fail
      assert.throws(
        () => {
          store.createSalesReceipt({
            organizationId: org.id,
            businessId: biz.id,
            branchId: branch.id,
            salesInvoiceId: targetInvoice.id,
            paymentMethod: "CASH",
            destinationAccountId: "00000000-0000-4000-8000-000000001110",
            amount: targetInvoice.balanceAmount + 1000,
            actorId: store.user.id,
            actorName: store.user.displayName,
          });
        },
        /exceeds invoice open balance/,
        "Cannot overpay an invoice balance"
      );
    });

    test("Sales Return & Inventory Restocking with COGS reversal", () => {
      // Create and post a new sale specifically to test return
      const saleForReturn = store.createSalesInvoice({
        organizationId: org.id,
        businessId: biz.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "CASH_SALE",
        items: [
          {
            productId: product1.id,
            quantity: 2,
            unitPrice: 130000,
          },
        ],
        autoPost: true,
        payment: {
          paymentMethod: "CASH",
          amount: 260000,
        },
        actorId: store.user.id,
        actorName: store.user.displayName,
      });

      assert.equal(saleForReturn.status, "POSTED");
      const origCogs = saleForReturn.totalCogsAmount;

      // Process partial return: return 1 unit
      const salesReturn = store.createSalesReturn({
        salesInvoiceId: saleForReturn.id,
        returnType: "FULL_REFUND",
        reason: "Defective item returned by client within 7-day warranty",
        items: [
          {
            productId: product1.id,
            quantity: 1,
            restockInventory: true,
          },
        ],
        actorId: store.user.id,
        actorName: store.user.displayName,
      });

      assert.equal(salesReturn.status, "POSTED");
      assert.equal(salesReturn.totalRefundAmount, 130000, "Refund total is ৳130,000");
      assert.equal(salesReturn.restockedCogsAmount, origCogs / 2, "Restocked COGS is exactly 50%");

      // Verify Revenue Reversal GL Entry (Debit Revenue, Credit Cash)
      assert.ok(salesReturn.journalEntryId);
      const returnJournal = store.journalEntries.find((j) => j.id === salesReturn.journalEntryId);
      assert.ok(returnJournal);
      assert.equal(returnJournal!.totalDebit, returnJournal!.totalCredit);
      assert.equal(returnJournal!.totalDebit, 130000);

      // Verify Restock Inventory GL Entry (Debit Inventory 1300, Credit COGS 5000)
      assert.ok(salesReturn.restockJournalEntryId);
      const restockJournal = store.journalEntries.find((j) => j.id === salesReturn.restockJournalEntryId);
      assert.ok(restockJournal);
      assert.equal(restockJournal!.totalDebit, restockJournal!.totalCredit);
      assert.equal(restockJournal!.totalDebit, salesReturn.restockedCogsAmount);
    });

    test("Sales Reports & Analytics Foundation", () => {
      const reports = store.getSalesReports(biz.id);
      assert.ok(reports.summary, "Summary report generated");
      assert.ok(reports.summary.totalGrossSales > 0, "Total gross sales > 0");
      assert.ok(reports.summary.totalRevenue > 0, "Total revenue > 0");
      assert.ok(reports.summary.totalCogs > 0, "Total COGS > 0");
      assert.ok(reports.summary.grossProfit > 0, "Gross profit > 0");
      assert.ok(reports.summary.invoiceCount > 0, "Invoices processed");

      assert.ok(reports.byProduct.length > 0, "Product breakdown generated");
      const prodStat = reports.byProduct[0];
      assert.ok(prodStat.quantitySold > 0, "Quantity sold calculated");
      assert.ok(prodStat.netRevenue > 0, "Net revenue calculated");
      assert.ok(prodStat.cogs > 0, "Product COGS calculated");
      assert.equal(prodStat.grossProfit, prodStat.netRevenue - prodStat.cogs, "Product gross profit = Revenue - COGS");
    });
  });

  describe("2. REST API Endpoints (/api/v1/sales/*)", () => {
    let createdInvoiceId: string;

    test("POST /api/v1/sales/invoices creates a new draft invoice with credit limit check", async () => {
      const res = await fetch(`${baseUrl}/api/v1/sales/invoices`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          businessId: biz.id,
          branchId: branch.id,
          warehouseId: warehouse.id,
          invoiceType: "CREDIT_SALE",
          customerId: customerCorporate.id,
          items: [
            {
              productId: product1.id,
              quantity: 1,
              unitPrice: 130000,
            },
          ],
          overrideCreditLimit: true,
          overrideReason: "Maker-checker override approved via REST API",
        }),
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.ok(data.data.id);
      assert.equal(data.data.status, "DRAFT");
      assert.equal(data.data.totalAmount, 130000);
      createdInvoiceId = data.data.id;
    });

    test("GET /api/v1/sales/invoices returns invoices list", async () => {
      const res = await fetch(`${baseUrl}/api/v1/sales/invoices?businessId=${biz.id}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(Array.isArray(data.data));
      assert.ok(data.data.length > 0);
    });

    test("POST /api/v1/sales/invoices/:id/submit advances status to SUBMITTED", async () => {
      const res = await fetch(`${baseUrl}/api/v1/sales/invoices/${createdInvoiceId}/submit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.data.status, "SUBMITTED");
    });

    test("POST /api/v1/sales/invoices/:id/approve advances status to APPROVED", async () => {
      const res = await fetch(`${baseUrl}/api/v1/sales/invoices/${createdInvoiceId}/approve`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.data.status, "APPROVED");
    });

    test("POST /api/v1/sales/invoices/:id/post posts invoice to General Ledger and recognizes COGS", async () => {
      const res = await fetch(`${baseUrl}/api/v1/sales/invoices/${createdInvoiceId}/post`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.data.status, "POSTED");
      assert.ok(data.data.journalEntryId);
      assert.ok(data.data.cogsJournalEntryId);
      assert.equal(data.data.isImmutable, true);
    });

    test("POST /api/v1/sales/receipts records payment against posted invoice", async () => {
      const res = await fetch(`${baseUrl}/api/v1/sales/receipts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          salesInvoiceId: createdInvoiceId,
          paymentMethod: "CASH",
          amount: 50000,
          referenceNumber: "REC-REST-01",
        }),
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.data.amount, 50000);
      assert.ok(data.data.journalEntryId);
    });

    test("GET /api/v1/sales/reports/summary returns analytical breakdown", async () => {
      const res = await fetch(`${baseUrl}/api/v1/sales/reports/summary?businessId=${biz.id}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.data.summary.totalGrossSales > 0);
      assert.ok(data.data.summary.totalCogs > 0);
      assert.ok(data.data.summary.grossProfit > 0);
      assert.ok(data.data.byProduct.length > 0);
    });
  });

  describe("3. Database Migrations & Relational Multi-Tenancy (PGlite)", () => {
    test("PGlite database verifies 0004 migration and sales multi-tenant constraints", async () => {
      const db = new PGlite();
      const migrationsDir = path.resolve(__dirname, "../../../../lib/db/migrations");
      const migrationFiles = [
        "0000_rich_blindfold.sql",
        "0001_hard_kronos.sql",
        "0002_flawless_zodiak.sql",
        "0003_rapid_molecule_man.sql",
        "0004_brainy_patriot.sql",
      ];

      for (const file of migrationFiles) {
        const filePath = path.join(migrationsDir, file);
        if (fs.existsSync(filePath)) {
          const sql = fs.readFileSync(filePath, "utf-8");
          await db.exec(sql);
        }
      }

      // Check tables exist
      const tablesRes = await db.query(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';`
      );
      const tableNames = tablesRes.rows.map((r: any) => r.table_name);

      const expectedV3Tables = [
        "sales_invoices",
        "sales_invoice_items",
        "sales_receipts",
        "sales_returns",
        "sales_return_items",
      ];

      for (const t of expectedV3Tables) {
        assert.ok(tableNames.includes(t), `Table '${t}' must exist in database`);
      }

      // Check multi-tenant columns on sales_invoices
      const invCols = await db.query(
        `SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name = 'sales_invoices';`
      );
      const orgCol = invCols.rows.find((c: any) => c.column_name === "organization_id");
      const bizCol = invCols.rows.find((c: any) => c.column_name === "business_id");
      const whCol = invCols.rows.find((c: any) => c.column_name === "warehouse_id");
      const periodCol = invCols.rows.find((c: any) => c.column_name === "period_id");

      assert.ok(orgCol, "sales_invoices has organization_id");
      assert.equal(orgCol.is_nullable, "NO");
      assert.ok(bizCol, "sales_invoices has business_id");
      assert.equal(bizCol.is_nullable, "NO");
      assert.ok(whCol, "sales_invoices has warehouse_id");
      assert.equal(whCol.is_nullable, "NO");
      assert.ok(periodCol, "sales_invoices has period_id");
      assert.equal(periodCol.is_nullable, "NO");
    });
  });
});
