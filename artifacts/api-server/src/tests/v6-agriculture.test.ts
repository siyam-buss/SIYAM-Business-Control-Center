import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { agricultureManager } from "../data/agricultureManager";

describe("V6 Agriculture Module & WIP Accounting Full Lifecycle Test Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let adminToken: string;
  let biz2UserToken: string;

  const org = store.organizations[0];
  const biz1 = store.businesses[0]; // Business 1 (e.g. Siyam Agro)
  const biz2 = store.businesses[1]; // Business 2 (e.g. Siyam Auto Rice & Flour Mill)
  const branch1 = store.branches[0];
  const wh1 = store.warehouses[0]; // Warehouse 1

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
        periodName: "2026 Agricultural Period",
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

    // 2. Business 2 User Token (for Multi-Tenant Isolation)
    const biz2Res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "manager.biz2@siyamgroup.com",
        roleName: "Branch General Manager",
        businessId: biz2.id,
        organizationId: org.id,
        permissions: ["agriculture.view", "agriculture.edit"],
      }),
    });
    const biz2Data = await biz2Res.json();
    biz2UserToken = biz2Data.token;
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  // State variables for chained tests
  let farmId: string;
  let plot1Id: string;
  let plot2Id: string;
  let cropTypeId: string;
  let cycleId: string;
  let fertilizerProductId: string;

  // ==========================================================================
  // 1. FARM & PLOT HIERARCHY
  // ==========================================================================
  test("1. FARM & PLOT HIERARCHY: Create Farm (100 Decimal) and 2 Plots, verify relationships", async () => {
    // 1.1 Create Farm with 100 Decimal
    const createFarmRes = await fetch(`${baseUrl}/api/v1/agriculture/farms`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        code: `FARM-TEST-${Date.now().toString().slice(-4)}`,
        name: "North Bogura Research Farm",
        location: "Sherpur Upazila, Bogura",
        totalArea: 100,
        areaUnit: "DECIMAL",
        ownershipType: "OWNED",
      }),
    });

    assert.equal(createFarmRes.status, 201, "Farm creation must return 201 Created");
    const farmData = await createFarmRes.json();
    assert.ok(farmData.id, "Farm must have generated ID");
    assert.equal(farmData.totalArea, 100, "Farm area must be 100 Decimal");
    assert.equal(farmData.areaUnit, "DECIMAL");
    farmId = farmData.id;

    // 1.2 Create Plot 1 (60 Decimal) under the Farm
    const createPlot1Res = await fetch(`${baseUrl}/api/v1/agriculture/farms/${farmId}/plots`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: "PL-01",
        name: "Plot 1 - North Sector",
        area: 60,
        areaUnit: "DECIMAL",
        soilType: "LOAMY",
        irrigationType: "DEEP_TUBEWELL",
        phLevel: 6.8,
      }),
    });

    assert.equal(createPlot1Res.status, 201, "Plot 1 creation must return 201");
    const plot1Data = await createPlot1Res.json();
    assert.equal(plot1Data.farmId, farmId);
    assert.equal(plot1Data.area, 60);
    plot1Id = plot1Data.id;

    // 1.3 Create Plot 2 (40 Decimal) under the Farm
    const createPlot2Res = await fetch(`${baseUrl}/api/v1/agriculture/farms/${farmId}/plots`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: "PL-02",
        name: "Plot 2 - South Sector",
        area: 40,
        areaUnit: "DECIMAL",
        soilType: "CLAY_LOAM",
        irrigationType: "CANAL",
        phLevel: 7.0,
      }),
    });

    assert.equal(createPlot2Res.status, 201, "Plot 2 creation must return 201");
    const plot2Data = await createPlot2Res.json();
    assert.equal(plot2Data.farmId, farmId);
    assert.equal(plot2Data.area, 40);
    plot2Id = plot2Data.id;

    // 1.4 Verify Farm details and Plot Relationships
    const getFarmRes = await fetch(`${baseUrl}/api/v1/agriculture/farms/${farmId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(getFarmRes.status, 200);
    const fetchedFarm = await getFarmRes.json();
    assert.equal(fetchedFarm.totalArea, 100);
    assert.equal(fetchedFarm.plots.length, 2, "Farm must have exactly 2 plots");

    const totalPlotArea = fetchedFarm.plots.reduce((sum: number, p: any) => sum + p.area, 0);
    assert.equal(totalPlotArea, 100, "Sum of plot areas (60 + 40) must equal 100 Decimal");
  });

  // ==========================================================================
  // 2. CROP CYCLE LIFECYCLE & DUPLICATE ACTIVE CYCLE REJECTION
  // ==========================================================================
  test("2. CROP CYCLE LIFECYCLE: PLANNED -> ACTIVE -> Prevent duplicate active cycles on same plot", async () => {
    // 2.1 Create Crop Type (Potato Diamant)
    const createCropRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-types`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        code: `POTATO-DIAMANT-${Date.now().toString().slice(-4)}`,
        name: "Potato (Diamant)",
        category: "POTATO",
        variety: "Diamant High Yield",
        defaultMaturityDays: 90,
        standardYieldPerDecimalKg: 25.0,
      }),
    });
    assert.equal(createCropRes.status, 201);
    const cropData = await createCropRes.json();
    cropTypeId = cropData.id;

    // 2.2 Create Crop Cycle in PLANNED status
    const createCycleRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        cropTypeId,
        farmId,
        plotId: plot1Id,
        season: "RABI",
        plantingDate: "2026-10-15",
        expectedHarvestDate: "2027-01-20",
        plantedArea: 60,
        areaUnit: "DECIMAL",
        targetYieldQuantityKg: 1500, // 60 decimal * 25 kg = 1500 kg
        status: "PLANNED",
        notes: "Planned Rabi potato cultivation",
      }),
    });

    assert.equal(createCycleRes.status, 201);
    const cycleData = await createCycleRes.json();
    assert.equal(cycleData.status, "PLANNED", "Cycle must initially be in PLANNED status");
    cycleId = cycleData.id;

    // 2.3 Start Cultivation (Transitions to ACTIVE)
    const startCycleRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${cycleId}/start`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
    });
    assert.equal(startCycleRes.status, 200);
    const startData = await startCycleRes.json();
    assert.equal(startData.cycle.status, "ACTIVE", "Cycle status must transition to ACTIVE");

    // Verify Plot 1 status became CULTIVATING
    const getPlotRes = await fetch(`${baseUrl}/api/v1/agriculture/plots/${plot1Id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const plotData = await getPlotRes.json();
    assert.equal(plotData.status, "CULTIVATING", "Plot status must become CULTIVATING when cycle is ACTIVE");

    // 2.4 Verify no duplicate active cycles on the same plot are allowed
    const duplicateCycleRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        cropTypeId,
        farmId,
        plotId: plot1Id,
        season: "RABI",
        plantingDate: "2026-10-20",
        expectedHarvestDate: "2027-01-25",
        plantedArea: 60,
      }),
    });

    assert.equal(
      duplicateCycleRes.status,
      400,
      "Attempt to start duplicate active cycle on the same cultivating plot must be rejected with 400"
    );
    const dupErr = await duplicateCycleRes.json();
    assert.match(dupErr.error, /already has an active cultivation cycle/i);
  });

  // ==========================================================================
  // 3. INPUT COST ACCUMULATION (Scenario A: Direct Purchase via Bank)
  // ==========================================================================
  test("3. INPUT COST ACCUMULATION (Scenario A): Direct Purchase Seeds (10,000 BDT via Bank) -> DR 1450 WIP / CR 1120 Bank", async () => {
    const inputRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${cycleId}/inputs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        inputType: "SEEDS",
        applicationDate: "2026-10-16",
        quantity: 200,
        unit: "KG",
        totalCost: 10000,
        settlementType: "BANK",
        description: "Certified Diamant Foundation Potato Seeds (200 kg @ ৳50)",
      }),
    });

    assert.equal(inputRes.status, 201, "Direct input purchase must return 201 Created");
    const inputData = await inputRes.json();

    // Verify input record
    assert.equal(inputData.input.totalCost, 10000);
    assert.equal(inputData.input.settlementType, "BANK");
    assert.equal(inputData.cycle.totalAccumulatedCost, 10000, "Cycle accumulated cost must increase to 10,000");

    // Verify Journal Entry: DR 1450 Agricultural WIP / CR 1120 Bank for 10,000
    const journalId = inputData.journalEntry.id;
    const journal = store.journalEntries.find((j) => j.id === journalId);
    assert.ok(journal, "Journal entry must be posted in General Ledger");

    const debitLine = journal.lines.find((l) => l.debit === 10000);
    const creditLine = journal.lines.find((l) => l.credit === 10000);
    assert.ok(debitLine, "Must have DR line of 10,000");
    assert.ok(creditLine, "Must have CR line of 10,000");

    const wipAcc = store.resolveAccount(biz1.id, null, "1450");
    const bankAcc = store.resolveAccount(biz1.id, null, "1120");
    assert.equal(debitLine.accountId, wipAcc.id, "Debit must hit 1450 Agricultural WIP");
    assert.equal(creditLine.accountId, bankAcc.id, "Credit must hit 1120 Bank");

    // Verify WIP balance increases by 10,000
    const breakdownRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${cycleId}/cost-breakdown`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const breakdown = await breakdownRes.json();
    assert.equal(breakdown.totalAccumulatedCost, 10000);
    assert.equal(breakdown.remainingWipBalance, 10000);
    const seedsCategory = breakdown.breakdownByCategory.find((c: any) => c.inputType === "SEEDS");
    assert.ok(seedsCategory, "Cost breakdown must include SEEDS category");
    assert.equal(seedsCategory.totalCost, 10000);
  });

  // ==========================================================================
  // 4. INPUT COST ACCUMULATION (Scenario B: Inventory Issue from V4 Warehouse)
  // ==========================================================================
  test("4. INPUT COST ACCUMULATION (Scenario B): Inventory Issue (5,000 BDT Fertilizer) -> DR 1450 WIP / CR 1400 Inventory", async () => {
    // 4.1 Setup Catalog Product for Fertilizer (TSP Fertilizer)
    const fertilizer = store.createProduct({
      organizationId: org.id,
      businessId: biz1.id,
      code: `FERT-TSP-${Date.now().toString().slice(-4)}`,
      name: "Triple Super Phosphate (TSP)",
      sku: "SKU-TSP-50KG",
      productType: "product",
      standardCost: 100,
      primaryUnitId: store.productUnits[0]?.id || "unit-001",
      trackInventory: true,
    });
    fertilizerProductId = fertilizer.id;

    // 4.2 Stock Warehouse with 100 bags @ ৳100 = ৳10,000
    v4Manager.receiveStock({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      warehouseId: wh1.id,
      productId: fertilizerProductId,
      quantity: 100,
      unitCost: 100,
      movementType: "PURCHASE_RECEIPT",
      sourceDocumentType: "PURCHASE_RECEIPT",
      sourceDocumentId: "test-rec-fert",
      sourceDocumentNumber: "REC-FERT-001",
      createdBy: "system",
      notes: "Stocking fertilizer for agricultural issue",
    });

    const initialStock = v4Manager.getStockBalance(wh1.id, fertilizerProductId);
    assert.equal(initialStock.quantityOnHand, 100, "Initial warehouse stock must be 100 bags");

    // 4.3 Log Inventory Issue: Issue 50 bags (@ ৳100 = ৳5,000)
    const issueRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${cycleId}/inputs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        inputType: "FERTILIZER",
        applicationDate: "2026-10-18",
        productId: fertilizerProductId,
        warehouseId: wh1.id,
        quantity: 50,
        unit: "BAGS",
        settlementType: "INVENTORY_ISSUE",
        description: "Field application of TSP Fertilizer - Basal Dressing (50 bags)",
      }),
    });

    assert.equal(issueRes.status, 201, "Inventory issue input must return 201 Created");
    const issueData = await issueRes.json();
    assert.equal(issueData.input.totalCost, 5000, "Total cost deducted from stock must be 5,000 BDT");
    assert.equal(issueData.input.settlementType, "INVENTORY_ISSUE");
    assert.ok(issueData.input.stockMovementId, "Input must reference V4 stock movement");

    // Verify V4 stock_movement OUT was created
    const movement = v4Manager.stockMovements.find((m) => m.id === issueData.input.stockMovementId);
    assert.ok(movement, "V4 stock movement must exist");
    assert.equal(movement.movementType, "SALES_DISPATCH");
    assert.equal(movement.direction, "OUT");
    assert.equal(movement.quantity, 50);
    assert.equal(movement.totalValue, 5000);

    // Verify V4 inventory quantity decreased (100 - 50 = 50)
    const remainingStock = v4Manager.getStockBalance(wh1.id, fertilizerProductId);
    assert.equal(remainingStock.quantityOnHand, 50, "Warehouse stock must decrease from 100 to 50");

    // Verify Journal Entry: DR 1450 WIP (5,000) / CR 1400 Inventory (5,000)
    const journalId = issueData.journalEntry.id;
    const journal = store.journalEntries.find((j) => j.id === journalId);
    assert.ok(journal);

    const wipAcc = store.resolveAccount(biz1.id, null, "1450");
    const invAcc = store.resolveAccount(biz1.id, null, "1400");
    const debitLine = journal.lines.find((l) => l.accountId === wipAcc.id);
    const creditLine = journal.lines.find((l) => l.accountId === invAcc.id);

    assert.ok(debitLine && debitLine.debit === 5000, "Must debit 1450 WIP for 5,000");
    assert.ok(creditLine && creditLine.credit === 5000, "Must credit 1400 Inventory for 5,000");

    // Total accumulated WIP cost is now 10,000 (Seeds) + 5,000 (Fertilizer) = 15,000 BDT
    assert.equal(issueData.cycle.totalAccumulatedCost, 15000);
  });

  // ==========================================================================
  // 5. HARVEST PROCESSING & WIP TO INVENTORY TRANSFER
  // ==========================================================================
  test("5. HARVEST PROCESSING: 1,000 kg gross - 100 kg waste (net 900 kg) -> Batch Grade A, V4 IN, DR 1400 / CR 1450 WIP = 0", async () => {
    // 5.1 Post Harvest
    const harvestRes = await fetch(`${baseUrl}/api/v1/agriculture/harvests`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        cropCycleId: cycleId,
        harvestDate: "2027-01-18",
        quantityHarvestedKg: 1000,
        wasteQuantityKg: 100,
        qualityGrade: "GRADE_A",
        destinationWarehouseId: wh1.id,
        notes: "Main harvest of Diamant Potatoes, sorted and graded Grade A",
      }),
    });

    assert.equal(harvestRes.status, 201, "Harvest posting must return 201 Created");
    const harvestData = await harvestRes.json();

    const harvest = harvestData.harvest;
    const cycle = harvestData.cycle;
    const journal = harvestData.journalEntry;

    // Verify gross, waste, and net yield
    assert.equal(harvest.quantityHarvestedKg, 1000);
    assert.equal(harvest.wasteQuantityKg, 100);
    assert.equal(harvest.netYieldQuantityKg, 900, "Net yield must be exactly 900 kg (1000 - 100)");
    assert.equal(harvest.qualityGrade, "GRADE_A");

    // 5.2 Verify new stock_batch was created with Grade A
    const stockBatch = v4Manager.stockBatches.find((b) => b.id === harvest.stockBatchId);
    assert.ok(stockBatch, "Stock batch must be created in V4 inventory");
    assert.equal(stockBatch.metadata?.qualityGrade, "GRADE_A");
    assert.equal(stockBatch.metadata?.netYieldKg, 900);

    // 5.3 Verify V4 stock_movement IN is created for 900 kg
    const movement = v4Manager.stockMovements.find((m) => m.id === harvest.stockMovementId);
    assert.ok(movement, "Stock movement for harvest must exist");
    assert.equal(movement.direction, "IN");
    assert.equal(movement.movementType, "PURCHASE_RECEIPT");
    assert.equal(movement.quantity, 900);

    // 5.4 Verify cost per kg calculation: 15,000 / 900 = 16.6667 BDT/kg
    const expectedCostPerKg = Number((15000 / 900).toFixed(4)); // 16.6667
    assert.equal(harvest.costTransferred, 15000, "Full accumulated WIP (15,000) transferred to finished goods");
    assert.equal(harvest.unitCostPerKg, expectedCostPerKg, `Cost per kg must be ${expectedCostPerKg}`);

    // 5.5 Verify Journal Entry: DR 1400 Inventory (15,000) / CR 1450 WIP (15,000)
    const invAcc = store.resolveAccount(biz1.id, null, "1400");
    const wipAcc = store.resolveAccount(biz1.id, null, "1450");
    const drInv = journal.lines.find((l: any) => l.accountId === invAcc.id);
    const crWip = journal.lines.find((l: any) => l.accountId === wipAcc.id);

    assert.ok(drInv && drInv.debit === 15000, "Must DR 1400 Inventory for 15,000");
    assert.ok(crWip && crWip.credit === 15000, "Must CR 1450 Agricultural WIP for 15,000");

    // 5.6 Verify WIP Balance becomes zero after transfer
    const remainingWip = cycle.totalAccumulatedCost - cycle.totalCostTransferred;
    assert.equal(remainingWip, 0, "Remaining WIP balance after harvest transfer must be zero");

    // Verify cycle status is HARVESTING
    assert.equal(cycle.status, "HARVESTING");
  });

  // ==========================================================================
  // 6. CROP CYCLE CLOSING & WIP VARIANCE RECONCILIATION
  // ==========================================================================
  test("6. CROP CYCLE CLOSING: Close cycle -> WIP variance reconciled to 5200, Plot status returns to AVAILABLE", async () => {
    // 6.1 Close our main cycle (Zero variance)
    const closeRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${cycleId}/close`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
    });

    assert.equal(closeRes.status, 200, "Closing crop cycle must return 200 OK");
    const closeData = await closeRes.json();
    assert.equal(closeData.cycle.status, "COMPLETED", "Cycle status must become COMPLETED");
    assert.equal(closeData.remainingWipVariance, 0, "Variance is 0 since full WIP was transferred");

    // Verify Plot 1 status returned to AVAILABLE
    const getPlot1Res = await fetch(`${baseUrl}/api/v1/agriculture/plots/${plot1Id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const plot1Data = await getPlot1Res.json();
    assert.equal(plot1Data.status, "AVAILABLE", "Plot 1 status must return to AVAILABLE upon cycle completion");

    // 6.2 Test Residual WIP Variance Reconciliation to 5200
    // Create a second cycle on Plot 2, log 4,000 BDT input, but transfer only 3,000 BDT during harvest
    const cycle2Res = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch1.id,
        cropTypeId,
        farmId,
        plotId: plot2Id,
        season: "RABI",
        plantingDate: "2026-10-20",
        expectedHarvestDate: "2027-01-25",
        plantedArea: 40,
        status: "ACTIVE",
      }),
    });
    const cycle2 = await cycle2Res.json();
    const cycle2Id = cycle2.id;

    // Log input of 4,000 BDT
    await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${cycle2Id}/inputs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        inputType: "LABOUR",
        applicationDate: "2026-10-25",
        quantity: 10,
        unit: "MANDAYS",
        totalCost: 4000,
        settlementType: "CASH",
        description: "Land preparation & tilling labor",
      }),
    });

    // Record harvest with partial WIP transfer of 3,000 BDT (Leaving 1,000 BDT residual unabsorbed WIP)
    await fetch(`${baseUrl}/api/v1/agriculture/harvests`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        cropCycleId: cycle2Id,
        harvestDate: "2027-01-22",
        quantityHarvestedKg: 400,
        wasteQuantityKg: 20,
        qualityGrade: "GRADE_B",
        destinationWarehouseId: wh1.id,
        costToTransfer: 3000, // Partial transfer
      }),
    });

    // Close cycle 2 -> Must write off residual 1,000 BDT WIP to 5200
    const close2Res = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${cycle2Id}/close`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
    });
    assert.equal(close2Res.status, 200);
    const close2Data = await close2Res.json();
    assert.equal(close2Data.remainingWipVariance, 1000, "Residual WIP variance must be 1,000 BDT");
    assert.ok(close2Data.varianceJournal, "Variance adjusting journal entry must be created");

    // Verify Variance Journal: DR 5200 (1,000) / CR 1450 WIP (1,000)
    const varJournal = close2Data.varianceJournal;
    const varAcc = store.resolveAccount(biz1.id, null, "5200");
    const wipAcc = store.resolveAccount(biz1.id, null, "1450");

    const drVar = varJournal.lines.find((l: any) => l.accountId === varAcc.id);
    const crWip = varJournal.lines.find((l: any) => l.accountId === wipAcc.id);
    assert.ok(drVar && drVar.debit === 1000, "Must debit 5200 Cultivation Variance for 1,000");
    assert.ok(crWip && crWip.credit === 1000, "Must credit 1450 WIP for 1,000 to zero out balance");

    // Verify Plot 2 status returned to AVAILABLE
    const getPlot2Res = await fetch(`${baseUrl}/api/v1/agriculture/plots/${plot2Id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const plot2Data = await getPlot2Res.json();
    assert.equal(plot2Data.status, "AVAILABLE", "Plot 2 status must return to AVAILABLE");
  });

  // ==========================================================================
  // 7. MULTI-TENANT ISOLATION
  // ==========================================================================
  test("7. MULTI-TENANT ISOLATION: User scoped to Business 2 cannot access Business 1's farm or crop cycle -> 403 Forbidden", async () => {
    // 7.1 Try to access Business 1's Farm directly by ID
    const accessFarmRes = await fetch(`${baseUrl}/api/v1/agriculture/farms/${farmId}`, {
      headers: { Authorization: `Bearer ${biz2UserToken}` },
    });
    assert.equal(
      accessFarmRes.status,
      403,
      "Accessing another business's farm by ID must return 403 Forbidden"
    );
    const farmErr = await accessFarmRes.json();
    assert.equal(farmErr.code, "BUSINESS_SCOPE_DENIED");

    // 7.2 Try to access Business 1's Crop Cycle directly by ID
    const accessCycleRes = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${cycleId}`, {
      headers: { Authorization: `Bearer ${biz2UserToken}` },
    });
    assert.equal(
      accessCycleRes.status,
      403,
      "Accessing another business's crop cycle by ID must return 403 Forbidden"
    );
    const cycleErr = await accessCycleRes.json();
    assert.equal(cycleErr.code, "BUSINESS_SCOPE_DENIED");

    // 7.3 Query farms with businessId of Business 1
    const queryFarmRes = await fetch(`${baseUrl}/api/v1/agriculture/farms?businessId=${biz1.id}`, {
      headers: { Authorization: `Bearer ${biz2UserToken}` },
    });
    assert.equal(
      queryFarmRes.status,
      403,
      "Querying another business's farms collection must return 403 Forbidden"
    );
  });

  // ==========================================================================
  // 8. IDEMPOTENCY KEY HANDLING
  // ==========================================================================
  test("8. IDEMPOTENCY: Duplicate input request with same Idempotency-Key creates only ONE journal & ONE movement", async () => {
    // Create a new cycle for idempotency test
    const newCycle = agricultureManager.createCropCycle({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch1.id,
      cropTypeId,
      farmId,
      plotId: plot1Id,
      season: "KHARIF_1",
      plantingDate: "2027-03-01",
      expectedHarvestDate: "2027-06-01",
      plantedArea: 30,
      createdBy: "test-user",
    });

    const idempotencyKey = `IDEM-AGR-INPUT-${Date.now()}`;
    const initialJournalCount = store.journalEntries.length;
    const initialMovementCount = v4Manager.stockMovements.length;

    const requestPayload = {
      inputType: "IRRIGATION",
      applicationDate: "2027-03-05",
      quantity: 1,
      unit: "SERVICE",
      totalCost: 2500,
      settlementType: "BANK",
      description: "Deep tubewell 48-hour irrigation pass",
    };

    // First Request
    const res1 = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${newCycle.id}/inputs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(requestPayload),
    });

    assert.equal(res1.status, 201, "First mutation must execute and return 201");
    const data1 = await res1.json();
    assert.ok(data1.input.id);

    const journalCountAfter1 = store.journalEntries.length;
    assert.equal(journalCountAfter1, initialJournalCount + 1, "Exactly one journal entry created on first call");

    // Second Duplicate Request with identical Idempotency-Key
    const res2 = await fetch(`${baseUrl}/api/v1/agriculture/crop-cycles/${newCycle.id}/inputs`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
        "Idempotency-Key": idempotencyKey,
      },
      body: JSON.stringify(requestPayload),
    });

    assert.equal(res2.status, 201, "Duplicate mutation must return cached 201 response");
    assert.equal(
      res2.headers.get("x-idempotent-replay"),
      "true",
      "Response must include X-Idempotent-Replay header"
    );

    const data2 = await res2.json();
    assert.equal(data2.input.id, data1.input.id, "Returned input ID must match first call");

    // Assert no duplicate journal entry or stock movement was created
    const journalCountAfter2 = store.journalEntries.length;
    assert.equal(
      journalCountAfter2,
      journalCountAfter1,
      "Duplicate call must NOT create an extra journal entry"
    );

    const movementCountAfter2 = v4Manager.stockMovements.length;
    assert.equal(
      movementCountAfter2,
      initialMovementCount,
      "Non-inventory call must not produce any stock movement"
    );
  });
});
