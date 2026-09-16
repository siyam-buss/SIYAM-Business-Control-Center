import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";

describe("V4 Purchases & Inventory Comprehensive Test Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let adminToken: string;
  let checkerToken: string;
  let biz2UserToken: string;

  const org = store.organizations[0];
  const biz1 = store.businesses[0]; // Business 1 (e.g. Siyam Agro)
  const biz2 = store.businesses[1]; // Business 2 (e.g. Siyam Auto Rice & Flour Mill)
  const branch1 = store.branches[0];
  const wh1 = store.warehouses[0]; // Warehouse 1
  const wh2 = store.warehouses[1]; // Warehouse 2
  const product1 = store.products[0]; // Primary test product
  const product2 = store.products[1]; // Secondary test product
  const supplier = store.suppliers[0]; // Default supplier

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

    // 1. Super Admin Token (Maker)
    const adminRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "siyam@siyamgroup.com",
        roleName: "Super Administrator",
      }),
    });
    const adminData = await adminRes.json();
    adminToken = adminData.token;

    // 2. Checker Token (Finance Controller / Manager for Maker-Checker)
    const checkerRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "controller@siyamgroup.com",
        roleName: "Financial Controller",
      }),
    });
    const checkerData = await checkerRes.json();
    checkerToken = checkerData.token;

    // 3. Business 2 Scoped User Token (for Multi-Tenant Isolation testing)
    const biz2Res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "manager.biz2@siyamgroup.com",
        roleName: "Branch General Manager",
        businessId: biz2.id,
      }),
    });
    const biz2Data = await biz2Res.json();
    biz2UserToken = biz2Data.token;
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  // =========================================================================
  // 1. PURCHASE FLOW TEST
  // =========================================================================
  test("1. PURCHASE FLOW: Purchase Order -> Goods Receipt -> Purchase Invoice -> Payment", async () => {
    // 1.1 Create Purchase Order
    const poRes = await fetch(`${baseUrl}/api/v1/purchases`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        supplierId: supplier.id,
        currency: "BDT",
        items: [
          {
            productId: product1.id,
            quantity: 100,
            unitPrice: 500,
            taxRate: 5,
          },
        ],
      }),
    });
    assert.equal(poRes.status, 201, "Purchase order creation should succeed with 201");
    const po = await poRes.json();
    assert.equal(po.status, "DRAFT");
    assert.equal(po.items.length, 1);
    assert.equal(po.totalAmount, 52500); // 50,000 + 5% tax

    // 1.2 Submit and Approve Purchase Order
    const submitPoRes = await fetch(`${baseUrl}/api/v1/purchases/${po.id}/submit`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(submitPoRes.status, 200);

    const approvePoRes = await fetch(`${baseUrl}/api/v1/purchases/${po.id}/approve`, {
      method: "POST",
      headers: { Authorization: `Bearer ${checkerToken}` },
    });
    assert.equal(approvePoRes.status, 200);
    const approvedPo = await approvePoRes.json();
    assert.equal(approvedPo.status, "APPROVED");

    // 1.3 Create Goods Receipt (GRN)
    const grnRes = await fetch(`${baseUrl}/api/v1/goods-receipts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        purchaseOrderId: po.id,
        supplierId: supplier.id,
        items: [
          {
            purchaseOrderItemId: po.items[0].id,
            productId: product1.id,
            receivedQuantity: 100,
            unitCost: 500,
          },
        ],
        autoPost: true,
      }),
    });
    assert.equal(grnRes.status, 201, "GRN creation and posting should return 201");
    const grn = await grnRes.json();
    assert.equal(grn.status, "POSTED");
    assert.ok(grn.journalEntryId, "GRN should have an associated journal entry");

    // Verify Stock Balance and WAC after GRN
    const balRes = await fetch(`${baseUrl}/api/v1/stock/balance/${wh1.id}/${product1.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(balRes.status, 200);
    const bal = await balRes.json();
    assert.equal(bal.quantityOnHand, 100, "Quantity on hand should be 100");
    assert.equal(bal.movingAverageCost, 500, "Moving average cost should be 500");

    // Verify GRN double-entry GL entry: DR 1300 Merchandise Inventory / CR 2120 GRN Clearing
    const grnJournal = store.journalEntries.find((j) => j.id === grn.journalEntryId);
    assert.ok(grnJournal, "GRN journal entry must exist");
    const debitLine = grnJournal.lines.find((l) => l.debit === 50000);
    const creditLine = grnJournal.lines.find((l) => l.credit === 50000);
    assert.ok(debitLine, "Must have DR 1300 for 50,000");
    assert.ok(creditLine, "Must have CR 2120 for 50,000");

    // 1.4 Create Purchase Invoice (Vendor Bill)
    const piRes = await fetch(`${baseUrl}/api/v1/purchase-invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        supplierId: supplier.id,
        purchaseOrderId: po.id,
        goodsReceiptId: grn.id,
        supplierInvoiceNumber: `SUPP-INV-${Date.now()}`,
        items: [
          {
            goodsReceiptItemId: grn.items[0].id,
            productId: product1.id,
            quantity: 100,
            unitPrice: 500,
            taxRate: 5,
          },
        ],
        autoPost: true,
      }),
    });
    assert.equal(piRes.status, 201);
    const pi = await piRes.json();
    assert.equal(pi.status, "POSTED");
    assert.equal(pi.totalAmount, 52500);
    assert.equal(pi.balanceAmount, 52500);

    // Verify Purchase Invoice GL entry: DR 2120 GRN Clearing 50000, DR 1150 Input VAT 2500, CR 2110 AP 52500
    const piJournal = store.journalEntries.find((j) => j.id === pi.journalEntryId);
    assert.ok(piJournal, "PI journal entry must exist");
    const totalDebits = piJournal.lines.reduce((s, l) => s + l.debit, 0);
    const totalCredits = piJournal.lines.reduce((s, l) => s + l.credit, 0);
    assert.equal(totalDebits, totalCredits, "Debit must equal Credit on PI journal");
    assert.equal(totalDebits, 52500);

    // 1.5 Record Purchase Payment
    const payRes = await fetch(`${baseUrl}/api/v1/purchase-payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        purchaseInvoiceId: pi.id,
        paymentMethod: "BANK_TRANSFER",
        amount: 52500,
        referenceNumber: `TXN-${Date.now()}`,
      }),
    });
    assert.equal(payRes.status, 201);
    const pay = await payRes.json();
    assert.equal(pay.amount, 52500);

    // Verify invoice balance is now 0 and status is PAID
    const updatedPi = v4Manager.purchaseInvoices.find((p) => p.id === pi.id);
    assert.equal(updatedPi?.balanceAmount, 0, "Invoice balance must be fully paid");
    assert.equal(updatedPi?.status, "PAID", "Invoice status must be PAID");
  });

  // =========================================================================
  // 2. CRITICAL: COGS DUPLICATION PREVENTION TEST
  // =========================================================================
  test("2. COGS DUPLICATION PREVENTION: Sale after purchase must calculate COGS EXACTLY ONCE", async () => {
    // Current stock of product1 is 100 units with WAC = 500
    const initialJournalCount = store.journalEntries.length;

    // Create a Sales Invoice via V3 Sales API for 10 units of product1
    const saleRes = await fetch(`${baseUrl}/api/v1/sales/invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        customerId: store.customers[0].id,
        invoiceType: "TAX_INVOICE",
        items: [
          {
            productId: product1.id,
            quantity: 10,
            unitPrice: 800,
            discountPercent: 0,
            taxRate: 0,
          },
        ],
        autoPost: true,
      }),
    });
    assert.equal(saleRes.status, 201, "Sales invoice creation must succeed");
    const saleBody = await saleRes.json();
    const saleInvoice = saleBody.invoice || saleBody;

    // Verify sale invoice was posted and has a cogsJournalEntryId
    assert.equal(saleInvoice.status, "POSTED");
    assert.ok(saleInvoice.cogsJournalEntryId, "Sale must have an associated cogsJournalEntryId");
    assert.equal(saleInvoice.totalCogsAmount, 5000, "COGS must be 10 * 500 = 5000 BDT");

    // Check all journal entries related to this sales invoice
    const allCogsJournalsForInvoice = store.journalEntries.filter((j) =>
      j.description.includes(saleInvoice.invoiceNumber) && j.description.includes("COGS")
    );
    assert.equal(
      allCogsJournalsForInvoice.length,
      1,
      `CRITICAL: Exactly ONE COGS journal entry must exist for invoice ${saleInvoice.invoiceNumber}. Found ${allCogsJournalsForInvoice.length}`
    );

    // Verify the COGS journal entry details: DR 5000 COGS (5000) / CR 1300 Inventory (5000)
    const cogsJournal = allCogsJournalsForInvoice[0];
    const drCogs = cogsJournal.lines.find((l) => l.debit === 5000);
    const crInv = cogsJournal.lines.find((l) => l.credit === 5000);
    assert.ok(drCogs, "COGS journal must have DR 5000 for 5,000 BDT");
    assert.ok(crInv, "COGS journal must have CR 1300 for 5,000 BDT");

    // Verify stock balance in V4 Stock Ledger decreased from 100 to 90
    const stockBal = v4Manager.getStockBalance(wh1.id, product1.id);
    assert.equal(stockBal.quantityOnHand, 90, "Stock balance must be exactly 90");
    assert.equal(stockBal.movingAverageCost, 500, "Moving average cost remains 500");

    // Verify immutable Stock Movement ledger has exactly one SALES_DISPATCH for this invoice
    const dispatchMovements = v4Manager.stockMovements.filter(
      (m) => m.sourceDocumentId === saleInvoice.id && m.movementType === "SALES_DISPATCH"
    );
    assert.equal(dispatchMovements.length, 1, "Exactly ONE stock movement must be recorded for this sale");
    assert.equal(dispatchMovements[0].quantity, 10);
    assert.equal(dispatchMovements[0].direction, "OUT");
    assert.equal(dispatchMovements[0].unitCost, 500);
  });

  // =========================================================================
  // 3. NEGATIVE STOCK PREVENTION
  // =========================================================================
  test("3. NEGATIVE STOCK PREVENTION: Selling more than available stock is strictly prevented", async () => {
    // Current stock is 90 units. Try to sell 150 units.
    const excessiveSaleRes = await fetch(`${baseUrl}/api/v1/sales/invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        customerId: store.customers[0].id,
        invoiceType: "TAX_INVOICE",
        items: [
          {
            productId: product1.id,
            quantity: 150, // Available is only 90!
            unitPrice: 800,
          },
        ],
      }),
    });

    // Must be rejected
    assert.equal(excessiveSaleRes.status, 400, "Sale exceeding stock on hand must return 400 Bad Request");
    const errorBody = await excessiveSaleRes.json();
    assert.ok(
      errorBody.error.toLowerCase().includes("insufficient") || errorBody.error.toLowerCase().includes("stock"),
      "Error message must specify insufficient stock"
    );

    // Verify stock was NOT modified
    const bal = v4Manager.getStockBalance(wh1.id, product1.id);
    assert.equal(bal.quantityOnHand, 90, "Stock balance must remain strictly at 90");

    // Direct DB / Ledger level check: v4Manager.deductStock must throw if quantity > available
    assert.throws(
      () => {
        v4Manager.deductStock({
          organizationId: org.id,
          businessId: biz1.id,
          branchId: branch1.id,
          warehouseId: wh1.id,
          productId: product1.id,
          quantity: 200,
          movementType: "SALES_DISPATCH",
          sourceDocumentType: "TEST",
          sourceDocumentId: "test-doc",
          sourceDocumentNumber: "TEST-001",
          createdBy: "test",
        });
      },
      (err: any) => /insufficient/i.test(err?.message || ""),
      "Ledger must reject negative stock on deductStock"
    );
  });

  // =========================================================================
  // 4. PURCHASE RETURN TEST
  // =========================================================================
  test("4. PURCHASE RETURN: Returns stock to vendor and reverses AP", async () => {
    // Setup a new purchase to return against
    const stockBefore = v4Manager.getStockBalance(wh1.id, product1.id).quantityOnHand;

    // Create a Purchase Invoice for 20 units
    const pi = v4Manager.createPurchaseInvoice({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      warehouseId: wh1.id,
      supplierId: supplier.id,
      supplierInvoiceNumber: `SUPP-RET-${Date.now()}`,
      items: [
        {
          productId: product1.id,
          quantity: 20,
          unitPrice: 500,
          taxRate: 0,
        },
      ],
      autoPost: true,
      createdBy: store.user.id,
    });

    // Create Purchase Return (Debit Note) for 5 units
    const prRes = await fetch(`${baseUrl}/api/v1/purchase-returns`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        supplierId: supplier.id,
        purchaseInvoiceId: pi.id,
        reason: "Defective packaging on arrival",
        items: [
          {
            productId: product1.id,
            quantity: 5,
            unitCost: 500,
            taxRate: 0,
          },
        ],
      }),
    });
    assert.equal(prRes.status, 201);
    const pr = await prRes.json();
    assert.equal(pr.status, "DRAFT");

    // Post Purchase Return
    const postPrRes = await fetch(`${baseUrl}/api/v1/purchase-returns/${pr.id}/post`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(postPrRes.status, 200);
    const postedPr = await postPrRes.json();
    assert.equal(postedPr.status, "POSTED");
    assert.ok(postedPr.journalEntryId);

    // Verify stock was reduced by 5 units
    const currentStock = v4Manager.getStockBalance(wh1.id, product1.id).quantityOnHand;
    assert.equal(currentStock, stockBefore - 5, "Stock must decrease by returned quantity (5 units)");

    // Verify Debit Note accounting entry: DR 2110 Trade AP (2500) / CR 1300 Inventory (2500)
    const prJournal = store.journalEntries.find((j) => j.id === postedPr.journalEntryId);
    assert.ok(prJournal, "Return journal entry must exist");
    const drAp = prJournal.lines.find((l) => l.debit === 2500);
    const crInv = prJournal.lines.find((l) => l.credit === 2500);
    assert.ok(drAp, "Must have DR 2110 (AP decrease) for 2,500");
    assert.ok(crInv, "Must have CR 1300 (Inventory decrease) for 2,500");
  });

  // =========================================================================
  // 5. OPENING STOCK TEST
  // =========================================================================
  test("5. OPENING STOCK: Records initial inventory with DR Inventory / CR Equity", async () => {
    // Record opening stock of 500 units at BDT 100 for product2
    const openingRes = await fetch(`${baseUrl}/api/v1/opening-stock`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        productId: product2.id,
        quantity: 500,
        unitCost: 100,
        notes: "Audited opening balance migration FY2026",
      }),
    });
    assert.equal(openingRes.status, 201, "Opening stock should return 201 Created");
    const openingData = await openingRes.json();

    assert.equal(openingData.stockBalance.quantityOnHand, 500);
    assert.equal(openingData.stockBalance.movingAverageCost, 100);
    assert.equal(openingData.stockMovement.movementType, "OPENING_STOCK");
    assert.equal(openingData.stockMovement.direction, "IN");

    // Verify Accounting Entry: DR 1300 Inventory (50,000) / CR 3200 Retained Earnings (50,000)
    const journal = store.journalEntries.find((j) => j.id === openingData.journalEntry.id);
    assert.ok(journal, "Opening stock journal entry must exist");
    const drInventory = journal.lines.find((l) => l.debit === 50000);
    const crEquity = journal.lines.find((l) => l.credit === 50000);
    assert.ok(drInventory, "Journal must debit Merchandise Inventory for 50,000");
    assert.ok(crEquity, "Journal must credit Retained Earnings / Equity for 50,000");
  });

  // =========================================================================
  // 6. WAREHOUSE TRANSFER TEST
  // =========================================================================
  test("6. WAREHOUSE TRANSFER: Maker-Checker approval and in-transit accounting", async () => {
    // 6.1 Auto-approved transfer under threshold (<= 50,000 BDT)
    // Transfer 10 units of product2 (value 10 * 100 = 1,000 BDT)
    const smallTransferRes = await fetch(`${baseUrl}/api/v1/transfers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        sourceWarehouseId: wh1.id,
        destinationWarehouseId: wh2.id,
        items: [
          {
            productId: product2.id,
            quantity: 10,
          },
        ],
      }),
    });
    assert.equal(smallTransferRes.status, 201);
    const smallTransfer = await smallTransferRes.json();
    assert.equal(smallTransfer.status, "APPROVED", "Transfer under 50k should be AUTO-APPROVED");

    // 6.2 Large transfer over threshold (> 50,000 BDT) requiring Maker-Checker
    // Transfer 600 units of product2 (value 600 * 100 = 60,000 BDT)
    const largeTransferRes = await fetch(`${baseUrl}/api/v1/transfers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        sourceWarehouseId: wh1.id,
        destinationWarehouseId: wh2.id,
        items: [
          {
            productId: product2.id,
            quantity: 60, // 60 * 1000 or value > 50,000
            unitCost: 1000,
          },
        ],
      }),
    });
    const largeTransfer = await largeTransferRes.json();
    assert.equal(largeTransfer.status, "SUBMITTED", "Large transfer must require Maker-Checker approval");

    // Maker tries to approve own transfer -> FAILS
    const selfApproveRes = await fetch(`${baseUrl}/api/v1/transfers/${largeTransfer.id}/approve`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(selfApproveRes.status, 400, "Maker must NOT be allowed to approve own transfer");
    const selfApproveError = await selfApproveRes.json();
    assert.ok(selfApproveError.error.includes("Maker-checker violation"));

    // Different user (Checker) approves -> SUCCEEDS
    const checkerApproveRes = await fetch(`${baseUrl}/api/v1/transfers/${largeTransfer.id}/approve`, {
      method: "POST",
      headers: { Authorization: `Bearer ${checkerToken}` },
    });
    assert.equal(checkerApproveRes.status, 200);
    const approvedLargeTransfer = await checkerApproveRes.json();
    assert.equal(approvedLargeTransfer.status, "APPROVED");

    // 6.3 Dispatch transfer -> Verify In-Transit accounting
    const dispatchRes = await fetch(`${baseUrl}/api/v1/transfers/${smallTransfer.id}/dispatch`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dispatchRes.status, 200);
    const dispatched = await dispatchRes.json();
    assert.equal(dispatched.status, "IN_TRANSIT");
    assert.ok(dispatched.dispatchJournalEntryId);

    // Verify Dispatch GL: DR 1350 Goods in Transit (1000) / CR 1300 Source Inventory (1000)
    const dispatchJournal = store.journalEntries.find((j) => j.id === dispatched.dispatchJournalEntryId);
    assert.ok(dispatchJournal);
    const drGit = dispatchJournal.lines.find((l) => l.debit === 1000);
    const crSourceInv = dispatchJournal.lines.find((l) => l.credit === 1000);
    assert.ok(drGit, "Must debit Goods in Transit");
    assert.ok(crSourceInv, "Must credit Source Inventory");

    // 6.4 Receive transfer at destination warehouse
    const receiveRes = await fetch(`${baseUrl}/api/v1/transfers/${smallTransfer.id}/receive`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(receiveRes.status, 200);
    const received = await receiveRes.json();
    assert.equal(received.status, "COMPLETED");

    // Verify destination warehouse stock has increased
    const wh2Bal = v4Manager.getStockBalance(wh2.id, product2.id);
    assert.equal(wh2Bal.quantityOnHand, 10, "Destination warehouse must have received 10 units");
    assert.equal(wh2Bal.movingAverageCost, 100, "WAC at destination warehouse must be 100");
  });

  // =========================================================================
  // 7. STOCK ADJUSTMENT TEST
  // =========================================================================
  test("7. STOCK ADJUSTMENT: Maker-Checker approval and shrinkage loss posting", async () => {
    // Current stock of product2 in wh1 is 500 - 10 = 490 units.
    // Physical count finds 450 units (-40 units variance = 4,000 BDT shrinkage loss)
    const adjRes = await fetch(`${baseUrl}/api/v1/adjustments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        reasonCode: "PHYSICAL_COUNT_VARIANCE",
        notes: "Annual physical inventory stocktaking count",
        items: [
          {
            productId: product2.id,
            systemQuantity: 490,
            countedQuantity: 450,
          },
        ],
        autoSubmit: true,
      }),
    });
    assert.equal(adjRes.status, 201);
    const adj = await adjRes.json();
    assert.equal(adj.status, "SUBMITTED");
    assert.equal(adj.totalVarianceQuantity, -40);
    assert.equal(adj.totalVarianceValue, -4000);

    // Maker attempts to approve own adjustment -> FAILS
    const makerApproveRes = await fetch(`${baseUrl}/api/v1/adjustments/${adj.id}/approve`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(makerApproveRes.status, 400, "Maker cannot approve own adjustment");

    // Checker approves -> SUCCEEDS
    const checkerApproveRes = await fetch(`${baseUrl}/api/v1/adjustments/${adj.id}/approve`, {
      method: "POST",
      headers: { Authorization: `Bearer ${checkerToken}` },
    });
    assert.equal(checkerApproveRes.status, 200);

    // Post Adjustment
    const postAdjRes = await fetch(`${baseUrl}/api/v1/adjustments/${adj.id}/post`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(postAdjRes.status, 200);
    const postedAdj = await postAdjRes.json();
    assert.equal(postedAdj.status, "POSTED");
    assert.ok(postedAdj.journalEntryId);

    // Verify stock balance in wh1 updated to exactly 450
    const newBal = v4Manager.getStockBalance(wh1.id, product2.id);
    assert.equal(newBal.quantityOnHand, 450, "Stock balance must be updated to counted 450 units");

    // Verify Shrinkage Loss GL: DR 5110 Loss (4000) / CR 1300 Inventory (4000)
    const lossJournal = store.journalEntries.find((j) => j.id === postedAdj.journalEntryId);
    assert.ok(lossJournal);
    const drLoss = lossJournal.lines.find((l) => l.debit === 4000);
    const crInv = lossJournal.lines.find((l) => l.credit === 4000);
    assert.ok(drLoss, "Must debit Inventory Shrinkage & Spoilage Loss");
    assert.ok(crInv, "Must credit Merchandise Inventory");
  });

  // =========================================================================
  // 8. IDEMPOTENCY TEST
  // =========================================================================
  test("8. IDEMPOTENCY: Re-sending identical Goods Receipt request does NOT duplicate stock", async () => {
    const idempotencyKey = `idem-grn-${Date.now()}`;
    const initialQty = v4Manager.getStockBalance(wh1.id, product1.id).quantityOnHand;

    // Send first request with idempotency key
    const res1 = await fetch(`${baseUrl}/api/v1/goods-receipts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        supplierId: supplier.id,
        items: [
          {
            productId: product1.id,
            receivedQuantity: 15,
            unitCost: 500,
          },
        ],
        autoPost: true,
      }),
    });
    assert.equal(res1.status, 201);
    const grn1 = await res1.json();

    const qtyAfterFirst = v4Manager.getStockBalance(wh1.id, product1.id).quantityOnHand;
    assert.equal(qtyAfterFirst, initialQty + 15, "Stock must increase by 15 on first request");

    // Send second request with identical idempotency key
    const res2 = await fetch(`${baseUrl}/api/v1/goods-receipts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: wh1.id,
        supplierId: supplier.id,
        items: [
          {
            productId: product1.id,
            receivedQuantity: 15,
            unitCost: 500,
          },
        ],
        autoPost: true,
      }),
    });

    // Idempotency middleware returns the cached response
    assert.equal(res2.status, 201);
    const grn2 = await res2.json();
    assert.equal(grn1.id, grn2.id, "Second request must return identical resource ID");

    // CRITICAL: Stock must NOT have increased twice
    const qtyAfterSecond = v4Manager.getStockBalance(wh1.id, product1.id).quantityOnHand;
    assert.equal(qtyAfterSecond, initialQty + 15, "CRITICAL: Stock must NOT increase twice when idempotent");
  });

  // =========================================================================
  // 9. MULTI-TENANT ISOLATION TEST
  // =========================================================================
  test("9. MULTI-TENANT ISOLATION: Scoped user cannot access or mutate another business's stock", async () => {
    // biz2UserToken is strictly scoped to Business 2 (Mill).
    // Attempt to create a purchase order in Business 1 (Agro)
    const crossBizRes = await fetch(`${baseUrl}/api/v1/purchases`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${biz2UserToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id, // Trying to access biz1!
        branchId: branch1.id,
        warehouseId: wh1.id,
        supplierId: supplier.id,
        items: [
          {
            productId: product1.id,
            quantity: 50,
            unitPrice: 500,
          },
        ],
      }),
    });

    assert.equal(crossBizRes.status, 403, "Cross-business operation must return 403 Forbidden");
    const crossBizError = await crossBizRes.json();
    assert.ok(
      crossBizError.error.toLowerCase().includes("forbidden") || crossBizError.error.toLowerCase().includes("scope"),
      "Must indicate scope / forbidden violation"
    );
  });

  // =========================================================================
  // 10. WEIGHTED AVERAGE COST (WAC) FORMULA ACCURACY TEST
  // =========================================================================
  test("10. WEIGHTED AVERAGE COST: Mathematical verification of moving average cost", async () => {
    // Create a fresh test product for isolated WAC testing
    const testProduct = {
      id: "prod-wac-test-001",
      organizationId: org.id,
      businessId: biz1.id,
      sku: "WAC-TEST",
      name: "WAC Formula Verification Product",
      categoryId: store.productCategories[0]?.id || "cat-1",
      primaryUnitId: store.productUnits[0]?.id || "unit-1",
      standardCost: 100,
      standardPrice: 150,
      productType: "GOODS" as const,
      status: "active" as const,
      minStockLevel: 5,
    };
    store.products.push(testProduct);

    // Initial batch: 10 units at BDT 100 (Total = 1,000 BDT, WAC = 100)
    v4Manager.receiveStock({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      warehouseId: wh1.id,
      productId: testProduct.id,
      quantity: 10,
      unitCost: 100,
      movementType: "PURCHASE_RECEIPT",
      sourceDocumentType: "TEST",
      sourceDocumentId: "test-wac-1",
      sourceDocumentNumber: "WAC-01",
      createdBy: "test",
    });

    let bal = v4Manager.getStockBalance(wh1.id, testProduct.id);
    assert.equal(bal.quantityOnHand, 10);
    assert.equal(bal.movingAverageCost, 100);

    // Second batch: 20 units at BDT 160 (New Value = 3,200 BDT)
    // Formula: (10 * 100 + 20 * 160) / (10 + 20) = (1,000 + 3,200) / 30 = 4,200 / 30 = 140 BDT
    v4Manager.receiveStock({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      warehouseId: wh1.id,
      productId: testProduct.id,
      quantity: 20,
      unitCost: 160,
      movementType: "PURCHASE_RECEIPT",
      sourceDocumentType: "TEST",
      sourceDocumentId: "test-wac-2",
      sourceDocumentNumber: "WAC-02",
      createdBy: "test",
    });

    bal = v4Manager.getStockBalance(wh1.id, testProduct.id);
    assert.equal(bal.quantityOnHand, 30, "Total quantity must be 30");
    assert.equal(bal.movingAverageCost, 140, "WAC must be EXACTLY 140 BDT");

    // Sell 15 units at standard markup -> WAC must remain 140 BDT
    v4Manager.deductStock({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      warehouseId: wh1.id,
      productId: testProduct.id,
      quantity: 15,
      movementType: "SALES_DISPATCH",
      sourceDocumentType: "TEST",
      sourceDocumentId: "test-wac-3",
      sourceDocumentNumber: "WAC-03",
      createdBy: "test",
    });

    bal = v4Manager.getStockBalance(wh1.id, testProduct.id);
    assert.equal(bal.quantityOnHand, 15, "Quantity on hand after sale must be 15");
    assert.equal(bal.movingAverageCost, 140, "WAC must NOT change upon sales deduction");
  });
});
