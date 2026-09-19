import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { millManager } from "../data/millManager";

describe("V7 Mill / Production Module Full Verification Test Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let adminToken: string;
  let biz2UserToken: string;

  const org = store.organizations[0];
  const biz1 = store.businesses[0]; // Siyam Agro / Milling Business
  const biz2 = store.businesses[1]; // Other Business Unit for multi-tenant isolation
  const branch1 = store.branches[0];

  let rawMaterialWarehouseId: string;
  let finishedGoodsWarehouseId: string;
  let byproductWarehouseId: string;

  // Products
  let paddyProductId: string;
  let riceProductId: string;
  let branProductId: string;
  let huskProductId: string;
  let wheatProductId: string;
  let flourProductId: string;

  // Tracked IDs for lifecycle
  let riceMillId: string;
  let huskingLineId: string;
  let polishingLineId: string;
  let packagingLineId: string;
  let riceBatchId: string;
  let flourMillId: string;
  let flourBatchId: string;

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
        id: "00000000-0000-4000-8000-000000000998",
        businessId: biz1.id,
        periodName: "2026 Production Period",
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

    // 3. Setup Warehouses
    rawMaterialWarehouseId = store.warehouses[0]?.id || "wh-raw-001";
    finishedGoodsWarehouseId = store.warehouses[1]?.id || store.warehouses[0]?.id || "wh-fg-001";
    byproductWarehouseId = store.warehouses[2]?.id || store.warehouses[0]?.id || "wh-byp-001";

    // 4. Setup Products for Milling
    const kgUnit = store.productUnits.find((u) => u.code === "KG") || store.productUnits[0];
    const category = store.productCategories[0];

    // Paddy (Raw Material)
    const paddy = store.createProduct({
      organizationId: org.id,
      businessId: biz1.id,
      name: "Paddy Grain BR-28 (Raw Material)",
      sku: `RAW-PAD-${Date.now().toString().slice(-4)}`,
      standardCost: 35,
      standardPrice: 38,
      primaryUnitId: kgUnit.id,
      categoryId: category?.id ?? null,
    });
    paddyProductId = paddy.id;

    // Seed 20,000 kg of Paddy @ ৳35/kg into rawMaterialWarehouseId
    v4Manager.receiveStock({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      warehouseId: rawMaterialWarehouseId,
      productId: paddyProductId,
      quantity: 20000,
      unitCost: 35,
      movementType: "PURCHASE_RECEIPT",
      sourceDocumentType: "OPENING_STOCK",
      sourceDocumentId: "seed-paddy-init",
      sourceDocumentNumber: "INIT-PADDY-001",
      createdBy: "init-runner",
    });

    // Miniket Rice (Finished Goods)
    const rice = store.createProduct({
      organizationId: org.id,
      businessId: biz1.id,
      name: "Miniket Polished Rice 50kg Bag",
      sku: `FG-RICE-${Date.now().toString().slice(-4)}`,
      standardCost: 52,
      standardPrice: 65,
      primaryUnitId: kgUnit.id,
      categoryId: category?.id ?? null,
    });
    riceProductId = rice.id;

    // Rice Bran (By-Product)
    const bran = store.createProduct({
      organizationId: org.id,
      businessId: biz1.id,
      name: "Rice Bran (By-Product)",
      sku: `BYP-BRAN-${Date.now().toString().slice(-4)}`,
      standardCost: 28,
      standardPrice: 30, // Market Price: ৳30/kg
      primaryUnitId: kgUnit.id,
      categoryId: category?.id ?? null,
    });
    branProductId = bran.id;

    // Rice Husk (By-Product)
    const husk = store.createProduct({
      organizationId: org.id,
      businessId: biz1.id,
      name: "Rice Husk (By-Product)",
      sku: `BYP-HUSK-${Date.now().toString().slice(-4)}`,
      standardCost: 2.5,
      standardPrice: 3.0, // Market Price: ৳3/kg
      primaryUnitId: kgUnit.id,
      categoryId: category?.id ?? null,
    });
    huskProductId = husk.id;

    // Wheat (Raw Material for Flour Mill)
    const wheat = store.createProduct({
      organizationId: org.id,
      businessId: biz1.id,
      name: "Raw Milling Wheat Grain",
      sku: `RAW-WHT-${Date.now().toString().slice(-4)}`,
      standardCost: 38,
      standardPrice: 42,
      primaryUnitId: kgUnit.id,
      categoryId: category?.id ?? null,
    });
    wheatProductId = wheat.id;

    // Wheat Flour (Finished Goods)
    const flour = store.createProduct({
      organizationId: org.id,
      businessId: biz1.id,
      name: "Special Whole Wheat Atta 50kg",
      sku: `FG-FLOUR-${Date.now().toString().slice(-4)}`,
      standardCost: 45,
      standardPrice: 55,
      primaryUnitId: kgUnit.id,
      categoryId: category?.id ?? null,
    });
    flourProductId = flour.id;
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  // ==========================================================================
  // 1. MILL & LINE SETUP
  // ==========================================================================
  test("1. MILL & LINE SETUP: Create Auto Rice Mill with capacity & loss threshold, lines with stages", async () => {
    // 1.1 Create Auto Rice Mill
    const createMillRes = await fetch(`${baseUrl}/api/v1/mill/mills`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        code: `MILL-RICE-${Date.now().toString().slice(-4)}`,
        name: "Siyam High-Tech Auto Rice Mill",
        millType: "AUTO_RICE_MILL",
        capacityTonsPerDay: 50,
        defaultNormalLossPercent: 5.5,
        defaultNrvSource: "MARKET_PRICE",
        rawMaterialWarehouseId,
        finishedGoodsWarehouseId,
        byproductWarehouseId,
        notes: "Automated Buhler rice milling line with parboiling unit",
      }),
    });

    assert.equal(createMillRes.status, 201, "Mill creation must return 201 Created");
    const millData = await createMillRes.json();
    assert.ok(millData.id, "Mill must have generated ID");
    assert.equal(millData.millType, "AUTO_RICE_MILL");
    assert.equal(millData.capacityTonsPerDay, 50);
    assert.equal(millData.defaultNormalLossPercent, 5.5);
    riceMillId = millData.id;

    // 1.2 Create Production Lines
    // Line 1: Husking & Separation
    const line1Res = await fetch(`${baseUrl}/api/v1/mill/mills/${riceMillId}/lines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: "LINE-HUSK",
        name: "Pneumatic Rubber Roll Husker",
        stage: "HUSKING",
        hourlyPowerRatingKw: 75,
        hourlyLabourCost: 500,
        capacityKgPerHour: 3000,
      }),
    });
    assert.equal(line1Res.status, 201);
    const line1Data = await line1Res.json();
    huskingLineId = line1Data.id;

    // Line 2: Polishing & Sorting
    const line2Res = await fetch(`${baseUrl}/api/v1/mill/mills/${riceMillId}/lines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: "LINE-POLISH",
        name: "Silky Water Polisher & Optical Color Sorter",
        stage: "POLISHING_SORTING",
        hourlyPowerRatingKw: 90,
        hourlyLabourCost: 600,
        capacityKgPerHour: 2500,
      }),
    });
    assert.equal(line2Res.status, 201);
    const line2Data = await line2Res.json();
    polishingLineId = line2Data.id;

    // Line 3: Packaging
    const line3Res = await fetch(`${baseUrl}/api/v1/mill/mills/${riceMillId}/lines`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: "LINE-PACK",
        name: "Auto Weigher & Bagging Unit",
        stage: "PACKAGING",
        hourlyPowerRatingKw: 25,
        hourlyLabourCost: 350,
        capacityKgPerHour: 5000,
      }),
    });
    assert.equal(line3Res.status, 201);
    const line3Data = await line3Res.json();
    packagingLineId = line3Data.id;

    // 1.3 Verify Mill Type determines valid stages
    const riceStages = millManager.getValidStagesForMillType("AUTO_RICE_MILL");
    assert.ok(riceStages.includes("HUSKING"), "Auto Rice Mill must include HUSKING");
    assert.ok(riceStages.includes("POLISHING_SORTING"), "Auto Rice Mill must include POLISHING_SORTING");
    assert.ok(riceStages.includes("SOAKING_PARBOILING"), "Auto Rice Mill must include SOAKING_PARBOILING");
    assert.ok(!riceStages.includes("TEMPERING_CONDITIONING"), "Auto Rice Mill must NOT include TEMPERING_CONDITIONING");
    assert.ok(!riceStages.includes("BREAK_ROLLING"), "Auto Rice Mill must NOT include BREAK_ROLLING");
    assert.ok(!riceStages.includes("HAMMER_MILLING"), "Auto Rice Mill must NOT include HAMMER_MILLING");

    const flourStages = millManager.getValidStagesForMillType("FLOUR_MILL");
    assert.ok(flourStages.includes("TEMPERING_CONDITIONING"), "Flour Mill must include TEMPERING_CONDITIONING");
    assert.ok(flourStages.includes("BREAK_ROLLING"), "Flour Mill must include BREAK_ROLLING");
    assert.ok(!flourStages.includes("HUSKING"), "Flour Mill must NOT include HUSKING");
  });

  // ==========================================================================
  // 2. BATCH LIFECYCLE & STAGE VALIDATION
  // ==========================================================================
  test("2. BATCH LIFECYCLE: DRAFT -> ISSUED -> IN_PROCESS -> COMPLETED and stage progression validation", async () => {
    // 2.1 Create Batch in DRAFT
    const createBatchRes = await fetch(`${baseUrl}/api/v1/mill/batches`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        millId: riceMillId,
        productionLineId: huskingLineId,
        batchNumber: `BATCH-RICE-${Date.now().toString().slice(-4)}`,
        notes: "Miniket Grade A processing batch",
      }),
    });

    assert.equal(createBatchRes.status, 201, "Batch creation must return 201");
    const batchData = await createBatchRes.json();
    assert.equal(batchData.status, "DRAFT", "Initial batch status must be DRAFT");
    assert.equal(batchData.currentStage, "PRE_CLEANING", "Initial stage must be PRE_CLEANING");
    assert.ok(batchData.wipAccountId, "Batch must be bound to WIP account");

    // Verify WIP account is 1460
    const wipAcct = store.accounts.find((a) => a.id === batchData.wipAccountId);
    assert.equal(wipAcct?.code, "1460", "WIP Account must be code 1460 (Mill Work-in-Progress)");
    riceBatchId = batchData.id;

    // 2.2 Verify invalid stage transition is rejected per mill type
    const invalidStageRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/advance-stage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        targetStage: "BREAK_ROLLING", // Invalid for rice mill!
      }),
    });
    assert.equal(invalidStageRes.status, 400, "Advancing to stage belonging to different mill type must be rejected");
    const invalidStageErr = await invalidStageRes.json();
    assert.ok(
      invalidStageErr.error.includes("not valid for mill type 'AUTO_RICE_MILL'"),
      "Error must explicitly mention invalid stage for mill type"
    );

    // 2.3 Advance to valid next stage: SOAKING_PARBOILING
    const advanceRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/advance-stage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        targetStage: "SOAKING_PARBOILING",
      }),
    });
    assert.equal(advanceRes.status, 200, "Valid stage advancement must succeed");
    const advancedBatch = await advanceRes.json();
    assert.equal(advancedBatch.currentStage, "SOAKING_PARBOILING");
    assert.equal(advancedBatch.status, "IN_PROCESS");
  });

  // ==========================================================================
  // 3. RAW MATERIAL ISSUE (V4 INTEGRATION)
  // ==========================================================================
  test("3. RAW MATERIAL ISSUE (V4): Issue 10,000 kg Paddy @ ৳35/kg -> DR 1460 / CR 1400 (৳350,000), V4 stock OUT", async () => {
    const initialOnHand = v4Manager.getStockBalance(rawMaterialWarehouseId, paddyProductId).quantityOnHand;
    assert.ok(initialOnHand >= 10000, "Must have at least 10,000 kg Paddy in warehouse before issue");

    const issueRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/issue-input`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        productId: paddyProductId,
        quantityKg: 10000,
        unitCost: 35,
        sourceWarehouseId: rawMaterialWarehouseId,
        moisturePercentage: 14.0,
        inputType: "RAW_MATERIAL",
        notes: "Dispatched 10,000 kg paddy for Miniket batch",
      }),
    });

    assert.equal(issueRes.status, 201, "Raw material issue must return 201 Created");
    const issueData = await issueRes.json();

    // 3.1 Verify Batch Totals
    assert.equal(issueData.batch.totalRawMaterialInputKg, 10000, "Batch total raw material input must be 10,000 kg");
    assert.equal(issueData.batch.rawMaterialCost, 350000, "Batch raw material cost must be ৳350,000");

    // 3.2 Verify Journal Entry: DR 1460 Mill WIP / CR 1400 Inventory
    const je = issueData.journalEntry;
    assert.ok(je, "Journal entry must be created");
    const drLine = je.lines.find((l: any) => l.debit > 0);
    const crLine = je.lines.find((l: any) => l.credit > 0);

    const drAccount = store.accounts.find((a) => a.id === drLine.accountId);
    const crAccount = store.accounts.find((a) => a.id === crLine.accountId);

    assert.equal(drAccount?.code, "1460", "Debit account must be 1460 (Mill Work-in-Progress)");
    assert.equal(drLine.debit, 350000, "Debit amount must be ৳350,000");

    assert.equal(crAccount?.code, "1400", "Credit account must be 1400 (Inventory Asset)");
    assert.equal(crLine.credit, 350000, "Credit amount must be ৳350,000");

    // 3.3 Verify V4 Stock Movement OUT
    const movement = v4Manager.stockMovements.find((m) => m.id === issueData.input.stockMovementId);
    assert.ok(movement, "Stock movement must exist in V4 manager");
    assert.equal(movement?.direction, "OUT", "Movement direction must be OUT");
    assert.equal(movement?.quantity, 10000, "Movement quantity must be 10,000 kg");
    assert.equal(movement?.sourceDocumentType, "PRODUCTION_BATCH_INPUT");

    // 3.4 Verify V4 Warehouse stock balance decreased by 10,000 kg
    const finalOnHand = v4Manager.getStockBalance(rawMaterialWarehouseId, paddyProductId).quantityOnHand;
    assert.equal(finalOnHand, initialOnHand - 10000, "Warehouse stock must decrease by exactly 10,000 kg");
  });

  // ==========================================================================
  // 4. ADDITIONAL COSTS (Labour, Electricity, Packaging)
  // ==========================================================================
  test("4. ADDITIONAL COSTS: Add Labour ৳12k, Electricity ৳8k, Packaging ৳6.5k -> DR 1460 WIP / CR Cash/AP", async () => {
    // 4.1 Labour: ৳12,000
    const labourRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/add-cost`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        costType: "DIRECT_LABOUR",
        amount: 12000,
        description: "Milling operational labour (Shifts 1 & 2)",
      }),
    });
    assert.equal(labourRes.status, 201);
    const labourData = await labourRes.json();
    const labourDr = labourData.journalEntry.lines.find((l: any) => l.debit > 0);
    const labourDrAcct = store.accounts.find((a) => a.id === labourDr.accountId);
    assert.equal(labourDrAcct?.code, "1460", "Direct labour must debit 1460 WIP");
    assert.equal(labourDr.debit, 12000);

    // 4.2 Electricity: ৳8,000
    const elecRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/add-cost`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        costType: "ELECTRICITY",
        amount: 8000,
        description: "Milling power substation meter bill",
      }),
    });
    assert.equal(elecRes.status, 201);
    const elecData = await elecRes.json();
    const elecDr = elecData.journalEntry.lines.find((l: any) => l.debit > 0);
    assert.equal(elecDr.debit, 8000);

    // 4.3 Packaging Bags: ৳6,500
    const packRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/add-cost`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        costType: "PACKAGING_BAGS",
        amount: 6500,
        description: "Polypropylene woven 50kg rice packaging sacks",
      }),
    });
    assert.equal(packRes.status, 201);
    const packData = await packRes.json();
    const packDr = packData.journalEntry.lines.find((l: any) => l.debit > 0);
    assert.equal(packDr.debit, 6500);

    // Verify Cumulative Batch Additional Costs
    const batch = millManager.getBatch(riceBatchId);
    assert.equal(batch?.additionalCost, 26500, "Total additional costs must be 12,000 + 8,000 + 6,500 = ৳26,500");
  });

  // ==========================================================================
  // 5. BY-PRODUCT RECEIPT (NRV VALUATION & WIP CREDIT)
  // ==========================================================================
  test("5. BY-PRODUCT RECEIPT (NRV): Record 800 kg Bran (৳24,000) + 2,000 kg Husk (৳6,000) -> DR 1400 / CR 1460 (৳30k), V4 IN", async () => {
    // 5.1 Record 800 kg Bran @ ৳30/kg = ৳24,000
    const branRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/record-byproducts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        byproductType: "BRAN",
        productId: branProductId,
        quantityKg: 800,
        unitPricePerKg: 30,
        destinationWarehouseId: byproductWarehouseId,
        nrvSource: "MARKET_PRICE",
      }),
    });

    assert.equal(branRes.status, 201);
    const branData = await branRes.json();
    assert.equal(branData.byproduct.totalCreditValue, 24000);

    // Verify Bran Journal Entry: DR 1400 Inventory / CR 1460 Mill WIP
    const branDr = branData.journalEntry.lines.find((l: any) => l.debit > 0);
    const branCr = branData.journalEntry.lines.find((l: any) => l.credit > 0);
    const branDrAcct = store.accounts.find((a) => a.id === branDr.accountId);
    const branCrAcct = store.accounts.find((a) => a.id === branCr.accountId);

    assert.equal(branDrAcct?.code, "1400", "Debit must be 1400 (Inventory Asset)");
    assert.equal(branDr.debit, 24000);
    assert.equal(branCrAcct?.code, "1460", "Credit must be 1460 (Mill WIP - reduces WIP cost)");
    assert.equal(branCr.credit, 24000);

    // Verify V4 stock movement IN for Bran
    const branMovement = v4Manager.stockMovements.find((m) => m.id === branData.byproduct.stockMovementId);
    assert.ok(branMovement, "Bran stock movement must exist");
    assert.equal(branMovement?.direction, "IN");
    assert.equal(branMovement?.quantity, 800);
    assert.equal(branMovement?.unitCost, 30);

    // 5.2 Record 2,000 kg Husk @ ৳3/kg = ৳6,000
    const huskRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/record-byproducts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        byproductType: "HUSK",
        productId: huskProductId,
        quantityKg: 2000,
        unitPricePerKg: 3,
        destinationWarehouseId: byproductWarehouseId,
        nrvSource: "MARKET_PRICE",
      }),
    });

    assert.equal(huskRes.status, 201);
    const huskData = await huskRes.json();
    assert.equal(huskData.byproduct.totalCreditValue, 6000);

    // Verify Husk Journal Entry: DR 1400 / CR 1460 for ৳6,000
    const huskDr = huskData.journalEntry.lines.find((l: any) => l.debit > 0);
    const huskCr = huskData.journalEntry.lines.find((l: any) => l.credit > 0);
    assert.equal(huskDr.debit, 6000);
    assert.equal(huskCr.credit, 6000);

    // Verify V4 stock movement IN for Husk
    const huskMovement = v4Manager.stockMovements.find((m) => m.id === huskData.byproduct.stockMovementId);
    assert.ok(huskMovement);
    assert.equal(huskMovement?.direction, "IN");
    assert.equal(huskMovement?.quantity, 2000);

    // Verify Cumulative Batch Byproduct Credit
    const batch = millManager.getBatch(riceBatchId);
    assert.equal(batch?.totalByproductsKg, 2800, "Total byproducts kg must be 800 + 2000 = 2,800 kg");
    assert.equal(batch?.byproductCredit, 30000, "Total NRV byproduct credit must be 24,000 + 6,000 = ৳30,000");
  });

  // ==========================================================================
  // 6. NORMAL vs ABNORMAL LOSS
  // ==========================================================================
  test("6. NORMAL vs ABNORMAL LOSS: 550 kg normal loss absorbed into cost, 150 kg abnormal loss posted to DR 5110 / CR 1460", async () => {
    // Threshold is 5.5% on 10,000 kg input = 550 kg max normal loss
    // 6.1 Record 550 kg Normal Loss (moisture loss)
    const normalLossRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/record-wastage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        wastageType: "MOISTURE_LOSS",
        quantityKg: 550,
        notes: "Parboiling drying moisture loss within 5.5% threshold",
      }),
    });

    assert.equal(normalLossRes.status, 201);
    const normalLossData = await normalLossRes.json();
    assert.equal(normalLossData.wastage.isNormalLoss, true, "550 kg is within 5.5% threshold -> must be classified NORMAL");
    assert.equal(normalLossData.wastage.abnormalLossExpense, 0, "Normal loss has 0 direct GL expense; absorbed in finished goods");
    assert.equal(normalLossData.journalEntry, undefined, "No separate GL entry for normal loss");

    // 6.2 Record 150 kg Abnormal Loss (processing / spillage loss)
    // Threshold capacity is now 0 remaining, so all 150 kg is abnormal!
    // Cost per kg of raw material = 350,000 / 10,000 = ৳35/kg
    // 150 kg * ৳35/kg = ৳5,250
    const abnormalLossRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/record-wastage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        wastageType: "PROCESSING_LOSS",
        quantityKg: 150,
        notes: "Conveyor jam spillage loss exceeding threshold",
      }),
    });

    assert.equal(abnormalLossRes.status, 201);
    const abnormalLossData = await abnormalLossRes.json();
    assert.equal(abnormalLossData.wastage.isNormalLoss, false, "Loss above threshold must be classified ABNORMAL");
    assert.equal(abnormalLossData.wastage.abnormalLossExpense, 5250, "Abnormal loss expense must be 150 kg * ৳35/kg = ৳5,250");

    // Verify Accounting Entry for Abnormal Loss:
    // DR: 5110 / 5100 (Inventory Shrinkage & Spoilage Loss / Production Loss)
    // CR: 1460 Mill Work-in-Progress (Asset)
    const je = abnormalLossData.journalEntry;
    assert.ok(je, "Abnormal loss must generate a GL Journal Entry");
    const drLine = je.lines.find((l: any) => l.debit > 0);
    const crLine = je.lines.find((l: any) => l.credit > 0);
    const drAccount = store.accounts.find((a) => a.id === drLine.accountId);
    const crAccount = store.accounts.find((a) => a.id === crLine.accountId);

    assert.ok(
      drAccount?.code === "5110" || drAccount?.code === "5100",
      `Debit account must be 5110 or 5100 (Shrinkage Loss), got ${drAccount?.code}`
    );
    assert.equal(drLine.debit, 5250, "Abnormal loss debit must be ৳5,250");
    assert.equal(crAccount?.code, "1460", "Credit account must be 1460 (Mill WIP - removed from WIP)");
    assert.equal(crLine.credit, 5250, "Abnormal loss credit must be ৳5,250");

    // Verify Cumulative Loss Metrics
    const batch = millManager.getBatch(riceBatchId);
    assert.equal(batch?.totalWastageKg, 700, "Total wastage kg must be 550 + 150 = 700 kg");
    assert.equal(batch?.totalNormalLossKg, 550, "Total normal loss must be 550 kg");
    assert.equal(batch?.totalAbnormalLossKg, 150, "Total abnormal loss must be 150 kg");
    assert.equal(batch?.abnormalLossExpense, 5250, "Abnormal loss expense must be ৳5,250");
  });

  // ==========================================================================
  // 7. BATCH COMPLETION & ZERO WIP RECONCILIATION
  // ==========================================================================
  test("7. BATCH COMPLETION & ZERO WIP: Complete batch (6,500 kg Rice), verify DR 1400 / CR 1460, WIP balance = ৳0.00, Yield 65%, Cost ৳52.50/kg", async () => {
    // Mass Balance Check:
    // Input: 10,000 kg
    // Byproducts: 2,800 kg (800 + 2,000)
    // Wastage: 700 kg (550 + 150)
    // Finished Goods Output: 6,500 kg
    // Total Out: 2,800 + 700 + 6,500 = 10,000 kg (100% mass balance!)
    //
    // Financial Cost Ledger:
    // Raw Material Cost: ৳350,000
    // Additional Costs:  ৳26,500
    // Gross Batch Cost:  ৳376,500
    // Less By-Products: -৳30,000
    // Less Abnormal Loss: -৳5,250
    // Net Finished Goods Cost: 376,500 - 30,000 - 5,250 = ৳341,250
    // Cost per kg: 341,250 / 6,500 = ৳52.50 per kg!

    const completeRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        outputs: [
          {
            productId: riceProductId,
            quantityKg: 6500,
            bagCount: 130,
            bagSizeKg: 50,
            qualityGrade: "GRADE_A",
            destinationWarehouseId: finishedGoodsWarehouseId,
          },
        ],
        notes: "Miniket Grade A milling batch completed successfully",
      }),
    });

    assert.equal(completeRes.status, 200, "Batch completion must return 200 OK");
    const completeData = await completeRes.json();
    const batch = completeData.batch;

    // 7.1 Verify Batch Status & Quantities
    assert.equal(batch.status, "COMPLETED", "Batch status must be COMPLETED");
    assert.equal(batch.currentStage, "COMPLETED", "Current stage must be COMPLETED");
    assert.equal(batch.totalFinishedGoodsKg, 6500, "Total finished goods must be 6,500 kg");
    assert.equal(batch.yieldPercentage, 65, "Yield % must be exactly (6,500 / 10,000) * 100 = 65%");
    assert.equal(batch.lossPercentage, 7, "Loss % must be (700 / 10,000) * 100 = 7%");

    // 7.2 Verify Cost Ledger
    assert.equal(batch.netFinishedGoodsCost, 341250, "Net Finished Goods Cost must be ৳341,250");
    assert.equal(batch.costPerKgFinishedGoods, 52.5, "Cost per kg must be ৳52.50/kg");

    // 7.3 Verify Completion Journal Entry: DR 1400 Finished Goods / CR 1460 Mill WIP
    const completionJe = completeData.journalEntry;
    assert.ok(completionJe, "Completion journal entry must exist");
    const drLine = completionJe.lines.find((l: any) => l.debit > 0);
    const crLine = completionJe.lines.find((l: any) => l.credit > 0);
    const drAccount = store.accounts.find((a) => a.id === drLine.accountId);
    const crAccount = store.accounts.find((a) => a.id === crLine.accountId);

    assert.equal(drAccount?.code, "1400", "Completion Debit must be 1400 (Finished Goods Inventory)");
    assert.equal(drLine.debit, 341250, "Completion Debit amount must be ৳341,250");
    assert.equal(crAccount?.code, "1460", "Completion Credit must be 1460 (Mill WIP)");
    assert.equal(crLine.credit, 341250, "Completion Credit amount must be ৳341,250");

    // 7.4 Verify WIP Account 1460 Balance is EXACTLY ৳0.00
    // Total Debits to 1460 for batch:
    // Raw Material (350,000) + Additional Costs (12,000 + 8,000 + 6,500 = 26,500) = ৳376,500
    // Total Credits to 1460 for batch:
    // Byproduct Credits (24,000 + 6,000 = 30,000) + Abnormal Loss (5,250) + Finished Goods (341,250) = ৳376,500
    // Difference = 376,500 - 376,500 = 0.00
    const totalWipDebits = batch.rawMaterialCost + batch.additionalCost;
    const totalWipCredits = batch.byproductCredit + batch.abnormalLossExpense + batch.netFinishedGoodsCost;
    const wipBalance = totalWipDebits - totalWipCredits;
    assert.equal(wipBalance, 0, "Mill WIP Account 1460 balance must be EXACTLY ৳0.00");

    // 7.5 Verify V4 Stock Movement IN created for Finished Goods (6,500 kg Rice)
    const outRecord = completeData.outputs[0];
    const fgMovement = v4Manager.stockMovements.find((m) => m.id === outRecord.stockMovementId);
    assert.ok(fgMovement, "Finished goods stock movement must exist");
    assert.equal(fgMovement?.direction, "IN");
    assert.equal(fgMovement?.quantity, 6500);
    assert.equal(fgMovement?.unitCost, 52.5);
    assert.equal(fgMovement?.totalValue, 341250);

    // 7.6 Verify V4 Stock Batch created
    const fgBatch = v4Manager.stockBatches.find((b) => b.id === outRecord.stockBatchId);
    assert.ok(fgBatch, "Stock batch must be created in V4 for finished goods");
    assert.equal(fgBatch?.productId, riceProductId);
    assert.equal(fgBatch?.status, "ACTIVE");

    // 7.7 Verify Cost Sheet endpoint returns matching numbers
    const costSheetRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/cost-sheet`, {
      method: "GET",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(costSheetRes.status, 200);
    const costSheet = await costSheetRes.json();
    assert.equal(costSheet.summary.totalInputKg, 10000);
    assert.equal(costSheet.summary.totalFinishedGoodsKg, 6500);
    assert.equal(costSheet.summary.yieldPercentage, 65);
    assert.equal(costSheet.financialSummary.rawMaterialCost, 350000);
    assert.equal(costSheet.financialSummary.totalAdditionalCost, 26500);
    assert.equal(costSheet.financialSummary.byproductCredit, 30000);
    assert.equal(costSheet.financialSummary.abnormalLossExpense, 5250);
    assert.equal(costSheet.financialSummary.netFinishedGoodsCost, 341250);
    assert.equal(costSheet.financialSummary.costPerKgFinishedGoods, 52.5);
  });

  // ==========================================================================
  // 8. MULTI-MILL TYPE TEST (Flour Mill)
  // ==========================================================================
  test("8. MULTI-MILL TYPE: Create Flour Mill & Batch, verify distinct stage progression & rejection of rice stages", async () => {
    // 8.1 Create Flour Mill
    const flourMillRes = await fetch(`${baseUrl}/api/v1/mill/mills`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        code: `MILL-FLOUR-${Date.now().toString().slice(-4)}`,
        name: "Siyam Roller Flour Mill",
        millType: "FLOUR_MILL",
        capacityTonsPerDay: 80,
        defaultNormalLossPercent: 2.0,
        rawMaterialWarehouseId,
        finishedGoodsWarehouseId,
        byproductWarehouseId,
      }),
    });

    assert.equal(flourMillRes.status, 201);
    const flourMillData = await flourMillRes.json();
    flourMillId = flourMillData.id;
    assert.equal(flourMillData.millType, "FLOUR_MILL");

    // 8.2 Create Flour Batch
    const flourBatchRes = await fetch(`${baseUrl}/api/v1/mill/batches`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        millId: flourMillId,
        batchNumber: `BATCH-FLOUR-${Date.now().toString().slice(-4)}`,
      }),
    });

    assert.equal(flourBatchRes.status, 201);
    const flourBatchData = await flourBatchRes.json();
    flourBatchId = flourBatchData.id;
    assert.equal(flourBatchData.currentStage, "CLEANING_DESTONING", "Flour mill batch initial stage must be CLEANING_DESTONING");

    // 8.3 Verify stage validation rejects Rice stages (e.g. HUSKING, SOAKING_PARBOILING)
    const rejectHuskingRes = await fetch(`${baseUrl}/api/v1/mill/batches/${flourBatchId}/advance-stage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        targetStage: "HUSKING",
      }),
    });
    assert.equal(rejectHuskingRes.status, 400, "Advancing Flour Mill batch to Rice stage HUSKING must be rejected");

    const rejectSoakingRes = await fetch(`${baseUrl}/api/v1/mill/batches/${flourBatchId}/advance-stage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        targetStage: "SOAKING_PARBOILING",
      }),
    });
    assert.equal(rejectSoakingRes.status, 400, "Advancing Flour Mill batch to Rice stage SOAKING_PARBOILING must be rejected");

    // 8.4 Advance to valid Flour Mill stage: TEMPERING_CONDITIONING
    const advanceFlourRes = await fetch(`${baseUrl}/api/v1/mill/batches/${flourBatchId}/advance-stage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        targetStage: "TEMPERING_CONDITIONING",
      }),
    });
    assert.equal(advanceFlourRes.status, 200, "Advancing to TEMPERING_CONDITIONING must succeed on Flour Mill");
    const updatedFlourBatch = await advanceFlourRes.json();
    assert.equal(updatedFlourBatch.currentStage, "TEMPERING_CONDITIONING");

    // Advance to BREAK_ROLLING
    const advanceBreakRes = await fetch(`${baseUrl}/api/v1/mill/batches/${flourBatchId}/advance-stage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        targetStage: "BREAK_ROLLING",
      }),
    });
    assert.equal(advanceBreakRes.status, 200);
    const breakBatch = await advanceBreakRes.json();
    assert.equal(breakBatch.currentStage, "BREAK_ROLLING");
  });

  // ==========================================================================
  // 9. MULTI-TENANT ISOLATION
  // ==========================================================================
  test("9. MULTI-TENANT ISOLATION: Cross-business access returns 403 Forbidden", async () => {
    // Attempt to access Business 1's mill using Business 2 manager token
    const crossMillRes = await fetch(`${baseUrl}/api/v1/mill/mills/${riceMillId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${biz2UserToken}`,
      },
    });
    assert.equal(crossMillRes.status, 403, "Accessing Mill belonging to another business must return 403");
    const crossMillErr = await crossMillRes.json();
    assert.equal(crossMillErr.code, "BUSINESS_SCOPE_DENIED");

    // Attempt to access Business 1's batch using Business 2 manager token
    const crossBatchRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${biz2UserToken}`,
      },
    });
    assert.equal(crossBatchRes.status, 403, "Accessing Batch belonging to another business must return 403");
    const crossBatchErr = await crossBatchRes.json();
    assert.equal(crossBatchErr.code, "BUSINESS_SCOPE_DENIED");

    // Attempt to issue input to Business 1's batch using Business 2 token
    const crossIssueRes = await fetch(`${baseUrl}/api/v1/mill/batches/${riceBatchId}/issue-input`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${biz2UserToken}`,
      },
      body: JSON.stringify({
        productId: paddyProductId,
        quantityKg: 500,
      }),
    });
    assert.equal(crossIssueRes.status, 403, "Mutating batch belonging to another business must return 403");
  });

  // ==========================================================================
  // 10. IDEMPOTENCY KEY HANDLING
  // ==========================================================================
  test("10. IDEMPOTENCY: Duplicate batch completion request creates only ONE completion journal and ONE stock_movement", async () => {
    // 10.1 Create a dedicated batch for testing completion idempotency
    const idemBatch = millManager.createBatch({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      millId: riceMillId,
      batchNumber: `IDEM-COMPL-${Date.now()}`,
      createdBy: "test-runner",
    });

    // Issue 1,000 kg input
    millManager.issueInput({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      batchId: idemBatch.id,
      productId: paddyProductId,
      sourceWarehouseId: rawMaterialWarehouseId,
      quantityKg: 1000,
      unitCost: 35,
      createdBy: "test-runner",
    });

    const idempotencyKey = `IDEM-MILL-COMPL-${Date.now()}`;
    const initialJournalCount = store.journalEntries.length;
    const initialMovementCount = v4Manager.stockMovements.length;

    const completionPayload = {
      outputs: [
        {
          productId: riceProductId,
          quantityKg: 650,
          destinationWarehouseId: finishedGoodsWarehouseId,
        },
      ],
      notes: "Idempotent completion run",
    };

    // First Completion Request
    const res1 = await fetch(`${baseUrl}/api/v1/mill/batches/${idemBatch.id}/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(completionPayload),
    });

    assert.equal(res1.status, 200, "First completion request must succeed with 200");
    const data1 = await res1.json();
    assert.equal(data1.batch.status, "COMPLETED");

    const journalCountAfter1 = store.journalEntries.length;
    const movementCountAfter1 = v4Manager.stockMovements.length;
    assert.equal(journalCountAfter1, initialJournalCount + 1, "Exactly one completion journal entry created on first call");
    assert.equal(movementCountAfter1, initialMovementCount + 1, "Exactly one completion stock movement created on first call");

    // Second Duplicate Request with identical Idempotency-Key
    const res2 = await fetch(`${baseUrl}/api/v1/mill/batches/${idemBatch.id}/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(completionPayload),
    });

    assert.equal(res2.status, 200, "Duplicate request must return cached 200 response");
    assert.equal(
      res2.headers.get("x-idempotent-replay"),
      "true",
      "Response must include X-Idempotent-Replay header"
    );

    const data2 = await res2.json();
    assert.equal(data2.batch.id, data1.batch.id, "Returned batch ID must match first call");

    // Assert that NO additional journal entries or stock movements were created
    const journalCountAfter2 = store.journalEntries.length;
    const movementCountAfter2 = v4Manager.stockMovements.length;
    assert.equal(journalCountAfter2, journalCountAfter1, "Duplicate request must NOT create extra journal entry");
    assert.equal(movementCountAfter2, movementCountAfter1, "Duplicate request must NOT create extra stock movement");
  });
});
