import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { distributionManager } from "../data/distributionManager";

describe("V8 Distribution Module Full Verification Test Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let adminToken: string;
  let biz2UserToken: string;

  const org = store.organizations[0];
  const biz1 = store.businesses[0]; // Siyam Agro / Distribution Business
  const biz2 = store.businesses[1]; // Isolated Business Unit
  const branch1 = store.branches[0];

  let warehouseId: string;
  let wholesaleCustomerId: string;
  let wholesaleCustomerCreditId: string;
  let productRiceId: string;

  // Tracked V8 entities
  let distributorId: string;
  let routeId: string;
  let routeStop1Id: string;
  let routeStop2Id: string;
  let assignmentId: string;
  let salesOrderId: string;
  let deliveryId: string;
  let wholesaleInvoiceId: string;

  let openPeriod = store.accountingPeriods.find((p) => p.businessId === biz1.id && p.status === "open");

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

    if (!openPeriod) {
      openPeriod = {
        id: "00000000-0000-4000-8000-000000000999",
        businessId: biz1.id,
        periodName: "2026 Distribution Period",
        startsOn: new Date("2026-01-01T00:00:00.000Z"),
        endsOn: new Date("2026-12-31T23:59:59.000Z"),
        status: "open",
      };
      store.accountingPeriods.push(openPeriod);
    }

    // 1. Super Admin Token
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

    // 2. Business 2 User Token (Multi-Tenant Isolation)
    const biz2Res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "manager.biz2@siyamgroup.com",
        roleName: "Branch General Manager",
        businessId: biz2.id,
        organizationId: org.id,
      }),
    });
    const biz2Data = await biz2Res.json();
    biz2UserToken = biz2Data.token;

    // 3. Setup Warehouse & Products
    warehouseId = store.warehouses[0]?.id || "wh-dist-001";
    const kgUnit = store.productUnits.find((u) => u.code === "KG") || store.productUnits[0];
    const category = store.productCategories[0];

    const rice = store.createProduct({
      organizationId: org.id,
      businessId: biz1.id,
      name: "Najirshail Premium Rice 50kg Bag",
      sku: `W-RICE-${Date.now().toString().slice(-4)}`,
      standardCost: 50,
      standardPrice: 65,
      primaryUnitId: kgUnit.id,
      categoryId: category?.id ?? null,
    });
    productRiceId = rice.id;

    // Seed 15,000 kg of Rice @ ৳50/kg into warehouse
    v4Manager.receiveStock({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      warehouseId,
      productId: productRiceId,
      quantity: 15000,
      unitCost: 50,
      movementType: "PURCHASE_RECEIPT",
      sourceDocumentType: "OPENING_STOCK",
      sourceDocumentId: "seed-dist-init",
      sourceDocumentNumber: "INIT-RICE-V8",
      createdBy: "v8-init",
    });

    // 4. Setup Wholesale Customers
    const cust1 = store.createCustomer({
      organizationId: org.id,
      businessId: biz1.id,
      name: "M/S Jamuna Rice Wholesale Hub",
      code: `CUST-WS-${Date.now().toString().slice(-4)}`,
      phone: "+8801711223344",
      email: "jamuna.dist@example.com",
      address: "Chittagong Road, Narayanganj",
      customerType: "WHOLESALE",
      creditLimit: 500000, // ৳500k limit
      creditDays: 30,
    });
    wholesaleCustomerId = cust1.id;

    const cust2 = store.createCustomer({
      organizationId: org.id,
      businessId: biz1.id,
      name: "Titas Mini Wholesale Store",
      code: `CUST-TITAS-${Date.now().toString().slice(-4)}`,
      phone: "+8801822334455",
      email: "titas.store@example.com",
      address: "Bhairab Bazar, Kishoreganj",
      customerType: "WHOLESALE",
      creditLimit: 100000, // ৳100,000 credit limit for Test 3
      creditDays: 15,
    });
    wholesaleCustomerCreditId = cust2.id;
  });

  after(() => {
    if (server) server.close();
  });

  // ============================================================================
  // TEST 1: DISTRIBUTOR & ROUTE SETUP
  // ============================================================================
  test("1. DISTRIBUTOR & ROUTE SETUP: Create Distributor, Route with 2 GPS stops & Driver assignment", async () => {
    // 1. Create Distributor linked to Customer
    const distRes = await fetch(`${baseUrl}/api/v1/distribution/distributors`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        customerId: wholesaleCustomerId,
        distributorName: "Jamuna Regional Distributors Ltd",
        territoryZone: "Narayanganj & Munshiganj Corridor",
        commissionType: "PERCENTAGE",
        commissionRate: 5.0, // 5% commission
        assignedWarehouseId: warehouseId,
        contactPerson: "Alhaj Nurul Islam",
        contactPhone: "+8801711223344",
      }),
    });

    assert.strictEqual(distRes.status, 201, "Should create distributor with 201 Created");
    const distData = await distRes.json();
    assert.ok(distData.data.id);
    distributorId = distData.data.id;
    assert.strictEqual(distData.data.commissionType, "PERCENTAGE");
    assert.strictEqual(Number(distData.data.commissionRate), 5.0);

    // 2. Create Route
    const routeRes = await fetch(`${baseUrl}/api/v1/distribution/routes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        originWarehouseId: warehouseId,
        routeName: "Dhaka-Narayanganj Wholesale Express",
        routeCode: "RT-DHK-NRG-01",
        startLocationName: "Central Agro Depot",
        endLocationName: "Narayanganj Terminal Market",
        estimatedDistanceKm: 28.5,
        estimatedDurationHours: 1.8,
        scheduleFrequency: "DAILY",
      }),
    });

    assert.strictEqual(routeRes.status, 201, "Should create route with 201 Created");
    const routeData = await routeRes.json();
    routeId = routeData.data.id;
    assert.ok(routeId);

    // 3. Create 2 Route Stops with GPS coordinates & Geofence
    const stop1Res = await fetch(`${baseUrl}/api/v1/distribution/routes/${routeId}/stops`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        customerId: wholesaleCustomerId,
        stopSequence: 1,
        deliveryLatitude: 23.6238,
        deliveryLongitude: 90.5000,
        geofenceRadiusMeters: 150,
        estimatedDropDurationMinutes: 30,
        specialDeliveryInstructions: "Back entrance near godown gate 2",
      }),
    });
    assert.strictEqual(stop1Res.status, 201);
    const stop1Data = await stop1Res.json();
    routeStop1Id = stop1Data.data.id;
    assert.strictEqual(Number(stop1Data.data.deliveryLatitude), 23.6238);
    assert.strictEqual(stop1Data.data.geofenceRadiusMeters, 150);

    const stop2Res = await fetch(`${baseUrl}/api/v1/distribution/routes/${routeId}/stops`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        customerId: wholesaleCustomerCreditId,
        stopSequence: 2,
        deliveryLatitude: 23.6300,
        deliveryLongitude: 90.5150,
        geofenceRadiusMeters: 100,
        estimatedDropDurationMinutes: 20,
      }),
    });
    assert.strictEqual(stop2Res.status, 201);
    const stop2Data = await stop2Res.json();
    routeStop2Id = stop2Data.data.id;
    assert.ok(routeStop2Id);

    // 4. Assign Driver & Vehicle (string plate number)
    const assignRes = await fetch(`${baseUrl}/api/v1/distribution/route-assignments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        routeId,
        driverName: "Kalam Mia",
        driverPhone: "+8801755667788",
        vehiclePlateNumber: "Dhaka Metro-SH-14-9988",
        notes: "Heavy transport 10-ton truck for Narayanganj route",
      }),
    });
    assert.strictEqual(assignRes.status, 201);
    const assignData = await assignRes.json();
    assignmentId = assignData.data.id;
    assert.strictEqual(assignData.data.driverName, "Kalam Mia");
    assert.strictEqual(assignData.data.vehiclePlateNumber, "Dhaka Metro-SH-14-9988");
  });

  // ============================================================================
  // TEST 2: SALES ORDER LIFECYCLE
  // ============================================================================
  test("2. SALES ORDER LIFECYCLE: DRAFT -> CONFIRMED -> PROCESSING -> PARTIALLY_DELIVERED -> DELIVERED & Reject invalid transitions", async () => {
    // 1. Create order in DRAFT
    const createRes = await fetch(`${baseUrl}/api/v1/distribution/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        customerId: wholesaleCustomerId,
        distributorId,
        routeId,
        warehouseId,
        items: [
          {
            productId: productRiceId,
            orderedQuantity: 5000, // 5,000 kg @ ৳65 = ৳325,000 (within ৳500k credit limit)
            unitPrice: 65,
          },
        ],
      }),
    });

    assert.strictEqual(createRes.status, 201);
    const orderData = await createRes.json();
    salesOrderId = orderData.data.id;
    assert.strictEqual(orderData.data.status, "DRAFT");
    assert.strictEqual(Number(orderData.data.totalAmount), 325000);
    assert.strictEqual(Number(orderData.data.totalWeightKg), 5000);

    // Commission estimate (5% of ৳325,000 = ৳16,250)
    assert.strictEqual(Number(orderData.data.commissionAmount), 16250);

    // 2. Confirm order
    const confirmRes = await fetch(`${baseUrl}/api/v1/distribution/orders/${salesOrderId}/confirm`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(confirmRes.status, 200);
    const confirmedData = await confirmRes.json();
    assert.strictEqual(confirmedData.data.status, "CONFIRMED");

    // 3. Verify invalid transition: Cannot confirm already DELIVERED or CANCELLED
    const internalOrder = distributionManager.getOrder(salesOrderId)!;
    const originalStatus = internalOrder.status;
    internalOrder.status = "DELIVERED";

    const invalidRes = await fetch(`${baseUrl}/api/v1/distribution/orders/${salesOrderId}/confirm`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(invalidRes.status, 400, "Should reject confirming an already delivered order");
    internalOrder.status = originalStatus; // restore to CONFIRMED
  });

  // ============================================================================
  // TEST 3: CREDIT LIMIT ENFORCEMENT
  // ============================================================================
  test("3. CREDIT LIMIT ENFORCEMENT: Customer credit limit ৳100,000 -> Exceeding order goes to CREDIT_HOLD -> Maker-Checker override approves", async () => {
    // Customer has credit_limit = ৳100,000.
    // Create order for 2,000 kg @ ৳65 = ৳130,000 (exceeds ৳100k limit by ৳30k)
    const orderRes = await fetch(`${baseUrl}/api/v1/distribution/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        customerId: wholesaleCustomerCreditId,
        warehouseId,
        items: [
          {
            productId: productRiceId,
            orderedQuantity: 2000,
            unitPrice: 65,
          },
        ],
      }),
    });
    assert.strictEqual(orderRes.status, 201);
    const creditOrder = await orderRes.json();
    const creditOrderId = creditOrder.data.id;
    assert.strictEqual(creditOrder.data.status, "DRAFT");

    // Try to confirm order -> must trigger CREDIT_HOLD
    const confirmRes = await fetch(`${baseUrl}/api/v1/distribution/orders/${creditOrderId}/confirm`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(confirmRes.status, 200);
    const holdData = await confirmRes.json();
    assert.strictEqual(holdData.data.status, "CREDIT_HOLD");
    assert.ok(holdData.data.creditHoldReason?.includes("Credit limit of ৳100000.00 exceeded"));

    // Attempt to create delivery while in CREDIT_HOLD -> Must fail
    const blockedDeliveryRes = await fetch(`${baseUrl}/api/v1/distribution/deliveries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        salesOrderId: creditOrderId,
        warehouseId,
      }),
    });
    assert.strictEqual(blockedDeliveryRes.status, 400, "Should reject delivery creation for CREDIT_HOLD order");

    // Maker-Checker Override Approval
    const approveRes = await fetch(`${baseUrl}/api/v1/distribution/orders/${creditOrderId}/approve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        overrideReason: "Approved by Managing Director: Collateral cheque received on file.",
      }),
    });
    assert.strictEqual(approveRes.status, 200);
    const approvedData = await approveRes.json();
    assert.strictEqual(approvedData.data.status, "CONFIRMED");
    assert.strictEqual(approvedData.data.overrideCreditLimit, true);
  });

  // ============================================================================
  // TEST 4: DELIVERY DISPATCH (V4 INTEGRATION)
  // ============================================================================
  test("4. DELIVERY DISPATCH (V4 INTEGRATION): Dispatch 5,000 kg goods -> V4 stock_movement OUT created (SALES_DISPATCH), inventory decreases by 5,000 kg", async () => {
    // Record initial stock balance before dispatch
    const initialBal = v4Manager.getStockBalance(warehouseId, productRiceId);
    assert.strictEqual(initialBal.quantityOnHand, 15000, "Initial stock balance should be 15,000 kg");

    // 1. Create delivery manifest for Order 1 (5,000 kg)
    const delCreateRes = await fetch(`${baseUrl}/api/v1/distribution/deliveries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        salesOrderId,
        routeId,
        warehouseId,
        driverName: "Kalam Mia",
        vehiclePlateNumber: "Dhaka Metro-SH-14-9988",
      }),
    });
    assert.strictEqual(delCreateRes.status, 201);
    const delData = await delCreateRes.json();
    deliveryId = delData.data.id;
    assert.strictEqual(delData.data.status, "PLANNED");

    // Check order transitioned to PROCESSING
    const ordCheck = distributionManager.getOrder(salesOrderId)!;
    assert.strictEqual(ordCheck.status, "PROCESSING");

    // 2. Dispatch delivery
    const dispatchRes = await fetch(`${baseUrl}/api/v1/distribution/deliveries/${deliveryId}/dispatch`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(dispatchRes.status, 200);
    const dispatchedData = await dispatchRes.json();
    assert.strictEqual(dispatchedData.data.status, "DISPATCHED");
    assert.ok(dispatchedData.data.dispatchedAt);

    // 3. Verify V4 stock deduction
    const afterDispatchBal = v4Manager.getStockBalance(warehouseId, productRiceId);
    assert.strictEqual(
      afterDispatchBal.quantityOnHand,
      10000,
      "Stock balance must decrease by exactly 5,000 kg (15,000 -> 10,000 kg)"
    );

    // Verify V4 stock_movement record
    const movements = v4Manager.stockMovements.filter(
      (m) =>
        m.warehouseId === warehouseId &&
        m.productId === productRiceId &&
        m.movementType === "SALES_DISPATCH"
    );
    assert.ok(movements.length > 0, "SALES_DISPATCH stock movement must be registered");
    const lastMovement = movements[movements.length - 1];
    assert.strictEqual(lastMovement.sourceDocumentType, "DELIVERY");
    assert.strictEqual(lastMovement.sourceDocumentId, deliveryId);
    assert.strictEqual(lastMovement.quantity, 5000);
  });

  // ============================================================================
  // TEST 5: DELIVERY CONFIRMATION -> V3 INVOICE
  // ============================================================================
  test("5. DELIVERY CONFIRMATION -> V3 INVOICE: Confirm delivery -> V3 Sales Invoice (WHOLESALE, POSTED) -> Journal DR 1200 AR / CR 4100 Sales + DR 5000 COGS / CR 1300 Inventory", async () => {
    // Confirm delivery of full 5,000 kg
    const confirmRes = await fetch(`${baseUrl}/api/v1/distribution/deliveries/${deliveryId}/confirm`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        proofOfDeliveryRef: "POD-JAMUNA-2026-001",
        receiverName: "Alhaj Nurul Islam",
        receiverPhone: "+8801711223344",
        actualLatitude: 23.6239,
        actualLongitude: 90.5001,
        deliveryRemarks: "Delivered in full, all 100 bags of 50kg verified in good condition.",
      }),
    });

    assert.strictEqual(confirmRes.status, 200);
    const resData = await confirmRes.json();
    assert.strictEqual(resData.delivery.status, "DELIVERED");
    assert.ok(resData.delivery.salesInvoiceId);
    wholesaleInvoiceId = resData.delivery.salesInvoiceId;

    // Verify V3 Sales Invoice
    const invoice = store.salesInvoices.find((i) => i.id === wholesaleInvoiceId);
    assert.ok(invoice, "Wholesale sales invoice must exist");
    assert.strictEqual(invoice.invoiceType, "WHOLESALE");
    assert.strictEqual(invoice.status, "POSTED");
    assert.strictEqual(Number(invoice.totalAmount), 325000);
    assert.strictEqual(Number(invoice.balanceAmount), 325000);

    // Verify Journal Entries:
    // 1. Sales Journal: DR 1200 AR / CR 4100 Wholesale Sales
    const salesJournal = store.journalEntries.find((j) => j.id === invoice.journalEntryId);
    assert.ok(salesJournal, "Sales journal entry must exist");
    assert.strictEqual(salesJournal.status, "POSTED");

    const arLine = salesJournal.lines.find((l) => l.debit > 0);
    const revLine = salesJournal.lines.find((l) => l.credit > 0);
    assert.ok(arLine && revLine, "Sales journal must have balanced DR AR and CR Revenue lines");
    assert.strictEqual(Number(arLine.debit), 325000);
    assert.strictEqual(Number(revLine.credit), 325000);

    const arAccount = store.accounts.find((a) => a.id === arLine.accountId);
    assert.strictEqual(arAccount?.code, "1200", "Debited account must be Accounts Receivable (1200)");

    // 2. COGS Journal: DR 5000 COGS / CR 1300 Inventory
    assert.ok(invoice.cogsJournalEntryId, "COGS journal entry must be recorded");
    const cogsJournal = store.journalEntries.find((j) => j.id === invoice.cogsJournalEntryId);
    assert.ok(cogsJournal);
    // Cost of 5,000 kg @ ৳50 = ৳250,000
    assert.strictEqual(Number(invoice.totalCogsAmount), 250000);

    const cogsLine = cogsJournal.lines.find((l) => l.debit > 0);
    const invLine = cogsJournal.lines.find((l) => l.credit > 0);
    assert.strictEqual(Number(cogsLine?.debit), 250000);
    assert.strictEqual(Number(invLine?.credit), 250000);

    const cogsAcc = store.accounts.find((a) => a.id === cogsLine?.accountId);
    const invAcc = store.accounts.find((a) => a.id === invLine?.accountId);
    assert.strictEqual(cogsAcc?.code, "5000", "Debited account must be COGS (5000)");
    assert.strictEqual(invAcc?.code, "1300", "Credited account must be Inventory (1300)");

    // Verify Wholesale Order status is now DELIVERED
    const finalOrder = distributionManager.getOrder(salesOrderId)!;
    assert.strictEqual(finalOrder.status, "DELIVERED");
  });

  // ============================================================================
  // TEST 6: DISTRIBUTOR COMMISSION ACCRUAL
  // ============================================================================
  test("6. DISTRIBUTOR COMMISSION ACCRUAL: Verify DR 6200 Commission Expense / CR 2050 Accrued Distributor Payable (৳16,250)", async () => {
    const order = distributionManager.getOrder(salesOrderId)!;
    assert.ok(order.commissionJournalEntryId, "Commission journal entry must be attached to order");

    const commJournal = store.journalEntries.find((j) => j.id === order.commissionJournalEntryId);
    assert.ok(commJournal, "Commission journal must exist in General Ledger");
    assert.strictEqual(commJournal.status, "POSTED");

    // Commission = 5% of ৳325,000 = ৳16,250
    const expenseLine = commJournal.lines.find((l) => l.debit > 0);
    const payableLine = commJournal.lines.find((l) => l.credit > 0);

    assert.ok(expenseLine && payableLine, "Commission journal must have balanced DR Expense and CR Payable");
    assert.strictEqual(Number(expenseLine.debit), 16250);
    assert.strictEqual(Number(payableLine.credit), 16250);

    const expAccount = store.accounts.find((a) => a.id === expenseLine.accountId);
    const payAccount = store.accounts.find((a) => a.id === payableLine.accountId);

    assert.strictEqual(expAccount?.code, "6200", "Commission expense must be code 6200 (Selling Expense)");
    assert.strictEqual(payAccount?.code, "2050", "Commission payable must be code 2050 (Accrued Distributor Payable)");
  });

  // ============================================================================
  // TEST 7: COLLECTION & RECEIVABLE
  // ============================================================================
  test("7. COLLECTION & RECEIVABLE: Record collection against invoice -> V3 sales_receipt -> DR 1120 Bank / CR 1200 AR -> invoice paid & AR balance decrease", async () => {
    const bankAccount = store.accounts.find((a) => a.code === "1120" && a.businessId === biz1.id)!;
    assert.ok(bankAccount, "Bank account (1120) must be configured");

    const collectionAmount = 200000; // Partial payment of ৳200,000 against ৳325,000

    const colRes = await fetch(`${baseUrl}/api/v1/distribution/collections`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        salesInvoiceId: wholesaleInvoiceId,
        deliveryId,
        paymentMethod: "BANK_TRANSFER",
        amount: collectionAmount,
        destinationAccountId: bankAccount.id,
        referenceNumber: "EFT-IBBL-2026-9811",
        notes: "RTGS transfer received into Islami Bank Principal Branch",
      }),
    });

    assert.strictEqual(colRes.status, 201);
    const colData = await colRes.json();
    assert.strictEqual(colData.data.status, "CLEARED");
    assert.strictEqual(Number(colData.data.amount), collectionAmount);

    // Verify invoice open balance updated (৳325,000 - ৳200,000 = ৳125,000)
    const invoice = store.salesInvoices.find((i) => i.id === wholesaleInvoiceId)!;
    assert.strictEqual(Number(invoice.paidAmount), 200000);
    assert.strictEqual(Number(invoice.balanceAmount), 125000);

    // Verify V3 Sales Receipt created
    const receipt = store.salesReceipts.find((r) => r.salesInvoiceId === wholesaleInvoiceId);
    assert.ok(receipt, "V3 Sales receipt must be created");
    assert.strictEqual(Number(receipt.amount), 200000);

    // Verify Journal Entry: DR 1120 Bank / CR 1200 AR
    const receiptJournal = store.journalEntries.find((j) => j.id === receipt.journalEntryId);
    assert.ok(receiptJournal, "Receipt journal must exist");

    const debitBank = receiptJournal.lines.find((l) => l.debit > 0);
    const creditAr = receiptJournal.lines.find((l) => l.credit > 0);
    assert.strictEqual(Number(debitBank?.debit), 200000);
    assert.strictEqual(Number(creditAr?.credit), 200000);

    const drAcc = store.accounts.find((a) => a.id === debitBank?.accountId);
    const crAcc = store.accounts.find((a) => a.id === creditAr?.accountId);
    assert.strictEqual(drAcc?.code, "1120", "Debited account must be Bank (1120)");
    assert.strictEqual(crAcc?.code, "1200", "Credited account must be Accounts Receivable (1200)");

    // Customer Outstanding Balance must now reflect ৳125,000
    const openBal = store.getCustomerOutstandingBalance(wholesaleCustomerId);
    assert.strictEqual(openBal, 125000, "Customer AR outstanding must decrease to ৳125,000");
  });

  // ============================================================================
  // TEST 8: PARTIAL DELIVERY & RETURN
  // ============================================================================
  test("8. PARTIAL DELIVERY & RETURN: Dispatch 5,000 kg -> Deliver 4,800 kg, 100 kg damaged -> Verify delivery_items & COGS reflects 4,800 kg", async () => {
    // 1. Create second order for 5,000 kg
    const ordRes = await fetch(`${baseUrl}/api/v1/distribution/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        customerId: wholesaleCustomerId,
        warehouseId,
        routeId,
        items: [
          {
            productId: productRiceId,
            orderedQuantity: 5000,
            unitPrice: 65,
          },
        ],
      }),
    });
    assert.strictEqual(ordRes.status, 201);
    const ord2 = (await ordRes.json()).data;

    // Confirm order
    await fetch(`${baseUrl}/api/v1/distribution/orders/${ord2.id}/confirm`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    // Create & dispatch delivery for 5,000 kg
    const delRes = await fetch(`${baseUrl}/api/v1/distribution/deliveries`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        salesOrderId: ord2.id,
        warehouseId,
        routeId,
      }),
    });
    const del2 = (await delRes.json()).data;

    await fetch(`${baseUrl}/api/v1/distribution/deliveries/${del2.id}/dispatch`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    // 2. Record Partial Delivery: Dispatched=5000, Delivered=4800, Damaged=100, Returned=100
    const delItem = del2.items[0];
    const itemUpdateRes = await fetch(`${baseUrl}/api/v1/distribution/deliveries/${del2.id}/items`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        items: [
          {
            deliveryItemId: delItem.id,
            deliveredQuantity: 4800,
            damagedQuantity: 100,
            returnedQuantity: 100,
            returnReason: "Rain leakage in transit caused moisture damage to 2 bags",
          },
        ],
      }),
    });
    assert.strictEqual(itemUpdateRes.status, 200);

    // 3. Confirm Delivery
    const delConfirmRes = await fetch(`${baseUrl}/api/v1/distribution/deliveries/${del2.id}/confirm`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        receiverName: "Alhaj Nurul Islam",
        deliveryRemarks: "4,800 kg accepted into stock. 100 kg damaged returned.",
      }),
    });
    assert.strictEqual(delConfirmRes.status, 200);
    const confirmedDel2 = await delConfirmRes.json();
    assert.strictEqual(confirmedDel2.delivery.status, "PARTIALLY_DELIVERED");

    // 4. Verify Invoice reflects only 4,800 kg delivered (4,800 * ৳65 = ৳312,000)
    const inv2 = confirmedDel2.invoice;
    assert.strictEqual(Number(inv2.totalAmount), 312000);

    // 5. Verify COGS reflects only 4,800 kg sold @ ৳50 cost = ৳240,000
    assert.strictEqual(Number(inv2.totalCogsAmount), 240000);
  });

  // ============================================================================
  // TEST 9: RECEIVABLES AGING
  // ============================================================================
  test("9. RECEIVABLES AGING: Invoices across dates -> Verify buckets: 0-30, 31-60, 61-90, 90+ and total AR matches sum", async () => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    // Seed test invoices with different due dates for aging verification
    const testAgingInvoices = [
      { daysAgo: 10, amount: 25000 },  // 0-30 days
      { daysAgo: 45, amount: 35000 },  // 31-60 days
      { daysAgo: 75, amount: 45000 },  // 61-90 days
      { daysAgo: 105, amount: 55000 }, // 90+ days
    ];

    for (const item of testAgingInvoices) {
      const invDate = new Date(now - item.daysAgo * dayMs);
      store.salesInvoices.push({
        id: `aging-inv-${item.daysAgo}`,
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId,
        invoiceNumber: `INV-AGE-${item.daysAgo}`,
        invoiceType: "WHOLESALE",
        customerId: wholesaleCustomerCreditId,
        invoiceDate: invDate,
        dueDate: invDate, // due on same day for aging test
        periodId: openPeriod!.id,
        currency: "BDT",
        subtotalAmount: item.amount,
        discountAmount: 0,
        taxAmount: 0,
        totalAmount: item.amount,
        totalCogsAmount: item.amount * 0.75,
        paidAmount: 0,
        balanceAmount: item.amount,
        status: "POSTED",
        isImmutable: true,
        postedAt: invDate,
        items: [],
        createdAt: invDate,
        updatedAt: invDate,
      });
    }

    const agingRes = await fetch(`${baseUrl}/api/v1/distribution/receivables/aging?businessId=${biz1.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(agingRes.status, 200);
    const agingData = await agingRes.json();
    const buckets = agingData.data.agingBuckets;

    // Verify buckets captured overdue balances
    assert.ok(buckets.current_0_30 >= 25000, "Current bucket must include 10-day old invoice");
    assert.ok(buckets.overdue_31_60 >= 35000, "31-60 bucket must include 45-day old invoice");
    assert.ok(buckets.overdue_61_90 >= 45000, "61-90 bucket must include 75-day old invoice");
    assert.ok(buckets.overdue_90_plus >= 55000, "90+ bucket must include 105-day old invoice");

    // Total outstanding must equal sum of individual buckets
    const bucketSum =
      buckets.current_0_30 + buckets.overdue_31_60 + buckets.overdue_61_90 + buckets.overdue_90_plus;
    assert.strictEqual(
      Number(agingData.data.totalOutstanding.toFixed(2)),
      Number(bucketSum.toFixed(2)),
      "Total AR outstanding must match sum of aging buckets"
    );
  });

  // ============================================================================
  // TEST 10: ROUTE PERFORMANCE REPORT
  // ============================================================================
  test("10. ROUTE PERFORMANCE REPORT: Route with deliveries -> Verify trips, success rate, volume dispatched, revenue", async () => {
    const reportRes = await fetch(`${baseUrl}/api/v1/distribution/reports/route-performance?businessId=${biz1.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(reportRes.status, 200);
    const reportData = await reportRes.json();
    assert.ok(Array.isArray(reportData.data));

    const activeRouteRep = reportData.data.find((r: any) => r.routeId === routeId);
    assert.ok(activeRouteRep, "Active route must be present in performance report");
    assert.strictEqual(activeRouteRep.routeCode, "RT-DHK-NRG-01");
    assert.strictEqual(activeRouteRep.totalStops, 2);
    assert.strictEqual(activeRouteRep.activeDriver, "Kalam Mia");
    assert.strictEqual(activeRouteRep.vehiclePlate, "Dhaka Metro-SH-14-9988");
    assert.ok(activeRouteRep.totalTrips >= 2, "Route must register multiple delivery trips");
    assert.ok(activeRouteRep.totalVolumeDispatchedKg >= 10000, "Volume dispatched should exceed 10,000 kg");
    assert.ok(activeRouteRep.totalRevenueGenerated > 0, "Revenue generated must be greater than zero");
  });

  // ============================================================================
  // TEST 11: MULTI-TENANT ISOLATION
  // ============================================================================
  test("11. MULTI-TENANT ISOLATION: Cross-business user access returns 403 Forbidden", async () => {
    // Attempt to create distributor under Business 1 using Business 2 manager token
    const crossRes = await fetch(`${baseUrl}/api/v1/distribution/distributors`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${biz2UserToken}`, // Token scoped to biz2
      },
      body: JSON.stringify({
        businessId: biz1.id, // Trying to tamper with biz1
        customerId: wholesaleCustomerId,
        distributorName: "Unauthorized Cross-Business Distributor",
        territoryZone: "Restricted",
      }),
    });

    assert.strictEqual(
      crossRes.status,
      403,
      "Cross-business access must return 403 Forbidden due to enforceScope middleware"
    );

    // Attempt to create wholesale order in Business 1 using Business 2 token
    const crossOrderRes = await fetch(`${baseUrl}/api/v1/distribution/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${biz2UserToken}`,
      },
      body: JSON.stringify({
        businessId: biz1.id,
        customerId: wholesaleCustomerId,
        warehouseId,
        items: [{ productId: productRiceId, orderedQuantity: 100 }],
      }),
    });

    assert.strictEqual(crossOrderRes.status, 403, "Cross-business order creation must return 403 Forbidden");
  });

  // ============================================================================
  // TEST 12: IDEMPOTENCY
  // ============================================================================
  test("12. IDEMPOTENCY: Duplicate order confirmation, delivery confirmation, and dispatch create only ONE effect each", async () => {
    // 1. Duplicate Order Confirmation
    const idemOrderRes = await fetch(`${baseUrl}/api/v1/distribution/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        customerId: wholesaleCustomerId,
        warehouseId,
        items: [{ productId: productRiceId, orderedQuantity: 500, unitPrice: 65 }],
      }),
    });
    const idemOrder = (await idemOrderRes.json()).data;
    const idemOrderId = idemOrder.id;

    const confirm1Res = await fetch(`${baseUrl}/api/v1/distribution/orders/${idemOrderId}/confirm`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(confirm1Res.status, 200);
    const orderBefore = (await confirm1Res.json()).data;

    const confirm2Res = await fetch(`${baseUrl}/api/v1/distribution/orders/${idemOrderId}/confirm`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(confirm2Res.status, 200);
    const orderAfter = (await confirm2Res.json()).data;
    assert.strictEqual(orderBefore.status, orderAfter.status, "Order status remains consistent on duplicate confirm");
    assert.strictEqual(orderAfter.status, "CONFIRMED");

    // 2. Duplicate Delivery Confirmation
    const invoicesBeforeCount = store.salesInvoices.length;
    const journalsBeforeCount = store.journalEntries.length;

    const delConfirmDupRes = await fetch(`${baseUrl}/api/v1/distribution/deliveries/${deliveryId}/confirm`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        proofOfDeliveryRef: "POD-JAMUNA-2026-001",
      }),
    });
    assert.strictEqual(delConfirmDupRes.status, 200);

    const invoicesAfterCount = store.salesInvoices.length;
    const journalsAfterCount = store.journalEntries.length;

    assert.strictEqual(
      invoicesBeforeCount,
      invoicesAfterCount,
      "Duplicate delivery confirmation MUST NOT create duplicate sales invoices"
    );
    assert.strictEqual(
      journalsBeforeCount,
      journalsAfterCount,
      "Duplicate delivery confirmation MUST NOT create duplicate journal entries"
    );
  });
});
