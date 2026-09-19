import crypto from "crypto";
import { store, JournalEntryRecord } from "./store";
import { v4Manager } from "./v4Manager";
import {
  FarmRecord,
  FarmPlotRecord,
  CropTypeRecord,
  CropCycleRecord,
  CropInputRecord,
  CropHarvestRecord,
  CropCycleCostBreakdown,
  CostBreakdownCategory,
  YieldAnalysisItem,
  PlotUtilizationItem,
  CropCycleStatus,
  PlotStatus,
  FarmStatus,
  FarmOwnershipType,
  PlotSoilType,
  PlotIrrigationType,
  CropCategory,
  CropSeason,
  CropInputType,
  CropInputSettlement,
  HarvestQualityGrade,
} from "./agricultureTypes";

export class V6EnterpriseAgricultureManager {
  public farms: FarmRecord[] = [];
  public plots: FarmPlotRecord[] = [];
  public cropTypes: CropTypeRecord[] = [];
  public cropCycles: CropCycleRecord[] = [];
  public cropInputs: CropInputRecord[] = [];
  public cropHarvests: CropHarvestRecord[] = [];

  constructor() {
    this.seedDefaultCropTypes();
  }

  private seedDefaultCropTypes(): void {
    const defaultOrg = store.organizations[0]?.id || "org-001";
    const agriBiz = store.businesses.find((b) => b.businessType === "agriculture")?.id || store.businesses[0]?.id || "biz-001";

    const defaultCrops: Array<{
      code: string;
      name: string;
      category: CropCategory;
      variety: string;
      maturityDays: number;
      stdYield: number;
    }> = [
      {
        code: "CROP-POT-DIAMANT",
        name: "Potato Diamant High-Yield",
        category: "TUBER",
        variety: "Diamant Holland",
        maturityDays: 90,
        stdYield: 30.0, // 30 kg per decimal
      },
      {
        code: "CROP-POT-CARDINAL",
        name: "Potato Cardinal Red",
        category: "TUBER",
        variety: "Cardinal Red Skin",
        maturityDays: 85,
        stdYield: 28.5,
      },
      {
        code: "CROP-PAD-BRI28",
        name: "Paddy BRRI Dhan 28",
        category: "GRAIN",
        variety: "BRRI-28 Premium Boro",
        maturityDays: 140,
        stdYield: 22.0,
      },
      {
        code: "CROP-PAD-BRI29",
        name: "Paddy BRRI Dhan 29",
        category: "GRAIN",
        variety: "BRRI-29 Super Yield",
        maturityDays: 155,
        stdYield: 25.0,
      },
      {
        code: "CROP-MAZ-PACIFIC",
        name: "Maize Pacific 984 Hybrid",
        category: "GRAIN",
        variety: "Pacific 984",
        maturityDays: 130,
        stdYield: 35.0,
      },
      {
        code: "CROP-MUST-BARI14",
        name: "Mustard BARI Sarisha-14",
        category: "OILSEED",
        variety: "BARI Sarisha-14",
        maturityDays: 80,
        stdYield: 6.5,
      },
    ];

    for (const c of defaultCrops) {
      this.cropTypes.push({
        id: crypto.randomUUID(),
        organizationId: defaultOrg,
        businessId: agriBiz,
        code: c.code,
        name: c.name,
        category: c.category,
        variety: c.variety,
        defaultMaturityDays: c.maturityDays,
        standardYieldPerDecimalKg: c.stdYield,
        active: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      });
    }
  }

  // ============================================================================
  // 1. FARMS
  // ============================================================================

  public createFarm(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    code: string;
    name: string;
    location: string;
    gpsCoordinates?: { lat: number; lng: number } | null;
    totalArea: number;
    areaUnit?: string;
    ownershipType?: FarmOwnershipType;
    leaseStartDate?: Date | string | null;
    leaseEndDate?: Date | string | null;
    leaseAnnualCost?: number;
    ownerLessorName?: string | null;
    ownerLessorContact?: string | null;
    status?: FarmStatus;
    notes?: string | null;
    createdBy: string;
  }): FarmRecord {
    if (!params.organizationId || !params.businessId || !params.branchId) {
      throw new Error("Missing mandatory multi-tenant scope: organizationId, businessId, and branchId are required.");
    }
    if (!params.code || !params.name || !params.location) {
      throw new Error("Missing mandatory farm fields: code, name, and location are required.");
    }
    if (params.totalArea <= 0) {
      throw new Error("Farm total area must be greater than zero.");
    }

    const codeNorm = params.code.trim().toUpperCase();
    const existing = this.farms.find((f) => f.businessId === params.businessId && f.code.toUpperCase() === codeNorm);
    if (existing) {
      throw new Error(`Farm with code '${codeNorm}' already exists in business ${params.businessId}.`);
    }

    const farm: FarmRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      code: codeNorm,
      name: params.name.trim(),
      location: params.location.trim(),
      gpsCoordinates: params.gpsCoordinates || null,
      totalArea: Number(params.totalArea),
      areaUnit: params.areaUnit?.trim() || "DECIMAL",
      ownershipType: params.ownershipType || "OWNED",
      leaseStartDate: params.leaseStartDate ? new Date(params.leaseStartDate) : null,
      leaseEndDate: params.leaseEndDate ? new Date(params.leaseEndDate) : null,
      leaseAnnualCost: params.leaseAnnualCost !== undefined ? Number(params.leaseAnnualCost) : 0,
      ownerLessorName: params.ownerLessorName?.trim() || null,
      ownerLessorContact: params.ownerLessorContact?.trim() || null,
      status: params.status || "ACTIVE",
      notes: params.notes || null,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.farms.push(farm);

    store.recordAuditLog({
      action: "FARM_CREATED",
      entityType: "FARM",
      entityId: farm.id,
      reason: `Created farm '${farm.name}' (${farm.code}) with total area ${farm.totalArea} ${farm.areaUnit}`,
      organizationId: farm.organizationId,
      businessId: farm.businessId,
      branchId: farm.branchId,
      actorId: params.createdBy,
    });

    return farm;
  }

  public getFarm(id: string): FarmRecord | undefined {
    return this.farms.find((f) => f.id === id);
  }

  public updateFarm(
    id: string,
    updates: Partial<Omit<FarmRecord, "id" | "organizationId" | "businessId" | "createdAt">> & { updatedBy?: string }
  ): FarmRecord {
    const farm = this.getFarm(id);
    if (!farm) throw new Error(`Farm with ID '${id}' not found.`);

    if (updates.code && updates.code.toUpperCase() !== farm.code.toUpperCase()) {
      const codeNorm = updates.code.trim().toUpperCase();
      const duplicate = this.farms.find(
        (f) => f.id !== id && f.businessId === farm.businessId && f.code.toUpperCase() === codeNorm
      );
      if (duplicate) {
        throw new Error(`Farm with code '${codeNorm}' already exists in business ${farm.businessId}.`);
      }
      farm.code = codeNorm;
    }

    if (updates.name !== undefined) farm.name = updates.name.trim();
    if (updates.location !== undefined) farm.location = updates.location.trim();
    if (updates.gpsCoordinates !== undefined) farm.gpsCoordinates = updates.gpsCoordinates;
    if (updates.totalArea !== undefined) {
      if (Number(updates.totalArea) <= 0) throw new Error("Farm total area must be greater than zero.");
      farm.totalArea = Number(updates.totalArea);
    }
    if (updates.areaUnit !== undefined) farm.areaUnit = updates.areaUnit.trim();
    if (updates.ownershipType !== undefined) farm.ownershipType = updates.ownershipType;
    if (updates.leaseStartDate !== undefined) farm.leaseStartDate = updates.leaseStartDate ? new Date(updates.leaseStartDate) : null;
    if (updates.leaseEndDate !== undefined) farm.leaseEndDate = updates.leaseEndDate ? new Date(updates.leaseEndDate) : null;
    if (updates.leaseAnnualCost !== undefined) farm.leaseAnnualCost = Number(updates.leaseAnnualCost);
    if (updates.ownerLessorName !== undefined) farm.ownerLessorName = updates.ownerLessorName?.trim() || null;
    if (updates.ownerLessorContact !== undefined) farm.ownerLessorContact = updates.ownerLessorContact?.trim() || null;
    if (updates.status !== undefined) farm.status = updates.status;
    if (updates.notes !== undefined) farm.notes = updates.notes;
    farm.updatedAt = new Date();

    return farm;
  }

  public deleteFarm(id: string): void {
    const farmIdx = this.farms.findIndex((f) => f.id === id);
    if (farmIdx === -1) throw new Error(`Farm with ID '${id}' not found.`);

    const hasPlots = this.plots.some((p) => p.farmId === id);
    if (hasPlots) {
      throw new Error("Cannot delete farm with registered plots. Delete or reassign plots first.");
    }

    const hasCycles = this.cropCycles.some((c) => c.farmId === id);
    if (hasCycles) {
      throw new Error("Cannot delete farm with historical crop cycles.");
    }

    this.farms.splice(farmIdx, 1);
  }

  // ============================================================================
  // 2. FARM PLOTS
  // ============================================================================

  public createPlot(params: {
    organizationId: string;
    businessId: string;
    farmId: string;
    code: string;
    name: string;
    area: number;
    areaUnit?: string;
    soilType?: PlotSoilType;
    irrigationType?: PlotIrrigationType;
    phLevel?: number | null;
    status?: PlotStatus;
    notes?: string | null;
    createdBy?: string;
  }): FarmPlotRecord {
    const farm = this.getFarm(params.farmId);
    if (!farm) throw new Error(`Parent farm with ID '${params.farmId}' not found.`);

    if (params.area <= 0) {
      throw new Error("Plot area must be greater than zero.");
    }

    const codeNorm = params.code.trim().toUpperCase();
    const existing = this.plots.find((p) => p.farmId === params.farmId && p.code.toUpperCase() === codeNorm);
    if (existing) {
      throw new Error(`Plot with code '${codeNorm}' already exists in farm '${farm.name}'.`);
    }

    const currentPlots = this.plots.filter((p) => p.farmId === params.farmId);
    const existingAreaSum = currentPlots.reduce((sum, p) => sum + p.area, 0);
    if (existingAreaSum + params.area > farm.totalArea * 1.05) {
      // 5% margin for boundaries
      throw new Error(
        `Total plot area (${(existingAreaSum + params.area).toFixed(2)} ${farm.areaUnit}) exceeds farm capacity (${farm.totalArea.toFixed(2)} ${farm.areaUnit}).`
      );
    }

    const plot: FarmPlotRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId || farm.organizationId,
      businessId: params.businessId || farm.businessId,
      farmId: params.farmId,
      code: codeNorm,
      name: params.name.trim(),
      area: Number(params.area),
      areaUnit: params.areaUnit?.trim() || farm.areaUnit,
      soilType: params.soilType || "LOAMY",
      irrigationType: params.irrigationType || "SHALLOW_TUBEWELL",
      phLevel: params.phLevel !== undefined && params.phLevel !== null ? Number(params.phLevel) : null,
      status: params.status || "AVAILABLE",
      notes: params.notes || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.plots.push(plot);

    store.recordAuditLog({
      action: "PLOT_CREATED",
      entityType: "FARM_PLOT",
      entityId: plot.id,
      reason: `Created plot '${plot.name}' (${plot.code}) with area ${plot.area} ${plot.areaUnit} on farm '${farm.name}'`,
      organizationId: plot.organizationId,
      businessId: plot.businessId,
      actorId: params.createdBy || "system",
    });

    return plot;
  }

  public getPlot(id: string): FarmPlotRecord | undefined {
    return this.plots.find((p) => p.id === id);
  }

  public updatePlot(
    id: string,
    updates: Partial<Omit<FarmPlotRecord, "id" | "organizationId" | "businessId" | "farmId" | "createdAt">>
  ): FarmPlotRecord {
    const plot = this.getPlot(id);
    if (!plot) throw new Error(`Farm plot with ID '${id}' not found.`);

    if (updates.code && updates.code.toUpperCase() !== plot.code.toUpperCase()) {
      const codeNorm = updates.code.trim().toUpperCase();
      const duplicate = this.plots.find(
        (p) => p.id !== id && p.farmId === plot.farmId && p.code.toUpperCase() === codeNorm
      );
      if (duplicate) {
        throw new Error(`Plot with code '${codeNorm}' already exists in this farm.`);
      }
      plot.code = codeNorm;
    }

    if (updates.name !== undefined) plot.name = updates.name.trim();
    if (updates.area !== undefined) {
      if (Number(updates.area) <= 0) throw new Error("Plot area must be greater than zero.");
      plot.area = Number(updates.area);
    }
    if (updates.areaUnit !== undefined) plot.areaUnit = updates.areaUnit.trim();
    if (updates.soilType !== undefined) plot.soilType = updates.soilType;
    if (updates.irrigationType !== undefined) plot.irrigationType = updates.irrigationType;
    if (updates.phLevel !== undefined) plot.phLevel = updates.phLevel !== null ? Number(updates.phLevel) : null;
    if (updates.status !== undefined) plot.status = updates.status;
    if (updates.notes !== undefined) plot.notes = updates.notes;
    plot.updatedAt = new Date();

    return plot;
  }

  public deletePlot(id: string): void {
    const plotIdx = this.plots.findIndex((p) => p.id === id);
    if (plotIdx === -1) throw new Error(`Farm plot with ID '${id}' not found.`);

    const hasCycles = this.cropCycles.some((c) => c.plotId === id);
    if (hasCycles) {
      throw new Error("Cannot delete plot with historical or active crop cycles.");
    }

    this.plots.splice(plotIdx, 1);
  }

  // ============================================================================
  // 3. CROP TYPES
  // ============================================================================

  public createCropType(params: {
    organizationId: string;
    businessId: string;
    code: string;
    name: string;
    category: CropCategory;
    variety: string;
    defaultMaturityDays?: number;
    standardYieldPerDecimalKg?: number | null;
    productId?: string | null;
    active?: boolean;
    createdBy?: string;
  }): CropTypeRecord {
    if (!params.code || !params.name || !params.category || !params.variety) {
      throw new Error("Missing mandatory crop type fields: code, name, category, variety are required.");
    }

    const codeNorm = params.code.trim().toUpperCase();
    const existing = this.cropTypes.find(
      (c) => c.businessId === params.businessId && c.code.toUpperCase() === codeNorm
    );
    if (existing) {
      throw new Error(`Crop type with code '${codeNorm}' already exists in business ${params.businessId}.`);
    }

    const cropType: CropTypeRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      code: codeNorm,
      name: params.name.trim(),
      category: params.category,
      variety: params.variety.trim(),
      defaultMaturityDays: params.defaultMaturityDays || 90,
      standardYieldPerDecimalKg:
        params.standardYieldPerDecimalKg !== undefined && params.standardYieldPerDecimalKg !== null
          ? Number(params.standardYieldPerDecimalKg)
          : null,
      productId: params.productId || null,
      active: params.active !== false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.cropTypes.push(cropType);
    return cropType;
  }

  public getCropType(id: string): CropTypeRecord | undefined {
    return this.cropTypes.find((c) => c.id === id);
  }

  public updateCropType(
    id: string,
    updates: Partial<Omit<CropTypeRecord, "id" | "organizationId" | "businessId" | "createdAt">>
  ): CropTypeRecord {
    const cropType = this.getCropType(id);
    if (!cropType) throw new Error(`Crop type with ID '${id}' not found.`);

    if (updates.code && updates.code.toUpperCase() !== cropType.code.toUpperCase()) {
      const codeNorm = updates.code.trim().toUpperCase();
      const duplicate = this.cropTypes.find(
        (c) => c.id !== id && c.businessId === cropType.businessId && c.code.toUpperCase() === codeNorm
      );
      if (duplicate) {
        throw new Error(`Crop type with code '${codeNorm}' already exists.`);
      }
      cropType.code = codeNorm;
    }

    if (updates.name !== undefined) cropType.name = updates.name.trim();
    if (updates.category !== undefined) cropType.category = updates.category;
    if (updates.variety !== undefined) cropType.variety = updates.variety.trim();
    if (updates.defaultMaturityDays !== undefined) cropType.defaultMaturityDays = Number(updates.defaultMaturityDays);
    if (updates.standardYieldPerDecimalKg !== undefined) {
      cropType.standardYieldPerDecimalKg =
        updates.standardYieldPerDecimalKg !== null ? Number(updates.standardYieldPerDecimalKg) : null;
    }
    if (updates.productId !== undefined) cropType.productId = updates.productId || null;
    if (updates.active !== undefined) cropType.active = Boolean(updates.active);
    cropType.updatedAt = new Date();

    return cropType;
  }

  public deleteCropType(id: string): void {
    const idx = this.cropTypes.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error(`Crop type with ID '${id}' not found.`);

    const inUse = this.cropCycles.some((c) => c.cropTypeId === id);
    if (inUse) {
      throw new Error("Cannot delete crop type that is referenced in crop cycles.");
    }

    this.cropTypes.splice(idx, 1);
  }

  // ============================================================================
  // 4. CROP CYCLES (LIFECYCLE: PLANNED -> ACTIVE -> HARVESTING -> COMPLETED)
  // ============================================================================

  public createCropCycle(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    cropTypeId: string;
    farmId: string;
    plotId: string;
    season: CropSeason;
    plantingDate: Date | string;
    expectedHarvestDate?: Date | string;
    plantedArea?: number;
    areaUnit?: string;
    targetYieldQuantityKg?: number;
    wipAccountId?: string;
    status?: CropCycleStatus;
    defaultWarehouseId?: string | null;
    notes?: string | null;
    createdBy: string;
  }): CropCycleRecord {
    const farm = this.getFarm(params.farmId);
    if (!farm) throw new Error(`Farm with ID '${params.farmId}' not found.`);

    const plot = this.getPlot(params.plotId);
    if (!plot) throw new Error(`Plot with ID '${params.plotId}' not found.`);
    if (plot.farmId !== farm.id) {
      throw new Error(`Plot '${plot.name}' does not belong to farm '${farm.name}'.`);
    }

    // Check if plot is already under active cultivation
    const activeCycleOnPlot = this.cropCycles.find(
      (c) => c.plotId === plot.id && (c.status === "PLANNED" || c.status === "ACTIVE" || c.status === "HARVESTING")
    );
    if (activeCycleOnPlot) {
      throw new Error(
        `Plot '${plot.name}' already has an active cultivation cycle '${activeCycleOnPlot.cycleNumber}' (Status: ${activeCycleOnPlot.status}). Close or abandon it before starting a new cycle.`
      );
    }

    const cropType = this.getCropType(params.cropTypeId);
    if (!cropType) throw new Error(`Crop type with ID '${params.cropTypeId}' not found.`);

    const plantingDate = new Date(params.plantingDate);
    let expectedHarvestDate: Date;
    if (params.expectedHarvestDate) {
      expectedHarvestDate = new Date(params.expectedHarvestDate);
    } else {
      expectedHarvestDate = new Date(plantingDate);
      expectedHarvestDate.setDate(expectedHarvestDate.getDate() + (cropType.defaultMaturityDays || 90));
    }

    if (expectedHarvestDate <= plantingDate) {
      throw new Error("Expected harvest date must be after the planting date.");
    }

    const plantedArea = params.plantedArea !== undefined ? Number(params.plantedArea) : plot.area;
    if (plantedArea <= 0) {
      throw new Error("Planted area must be greater than zero.");
    }
    if (plantedArea > plot.area * 1.05) {
      throw new Error(`Planted area (${plantedArea}) cannot exceed plot capacity (${plot.area} ${plot.areaUnit}).`);
    }

    // Calculate target yield if not supplied
    let targetYield = params.targetYieldQuantityKg;
    if (targetYield === undefined || targetYield === null) {
      const yieldRate = cropType.standardYieldPerDecimalKg || 25.0;
      targetYield = Number((plantedArea * yieldRate).toFixed(2));
    }

    // Resolve Agricultural WIP Account (1450)
    let wipAccountId = params.wipAccountId;
    if (!wipAccountId) {
      const wipAcc = store.resolveAccount(params.businessId, null, "1450");
      wipAccountId = wipAcc.id;
    }

    // Allocate cycle number sequence
    const cycleNumber = store.allocateDocumentNumber(params.businessId, "CYCLE", "2026");
    const initialStatus: CropCycleStatus = params.status || "ACTIVE";

    const cycle: CropCycleRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId || farm.organizationId,
      businessId: params.businessId || farm.businessId,
      branchId: params.branchId || farm.branchId,
      cycleNumber,
      cropTypeId: params.cropTypeId,
      farmId: params.farmId,
      plotId: params.plotId,
      season: params.season,
      plantingDate,
      expectedHarvestDate,
      actualHarvestStartDate: null,
      actualHarvestEndDate: null,
      status: initialStatus,
      plantedArea,
      areaUnit: params.areaUnit?.trim() || plot.areaUnit,
      targetYieldQuantityKg: Number(targetYield),
      actualYieldQuantityKg: 0,
      totalAccumulatedCost: 0,
      totalCostTransferred: 0,
      costPerKg: 0,
      wipAccountId,
      defaultWarehouseId: params.defaultWarehouseId || null,
      closedAt: null,
      closedBy: null,
      notes: params.notes || null,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Update plot status if activated immediately
    if (initialStatus === "ACTIVE" || initialStatus === "HARVESTING") {
      plot.status = "CULTIVATING";
      plot.updatedAt = new Date();
    }

    this.cropCycles.push(cycle);

    store.recordAuditLog({
      action: initialStatus === "PLANNED" ? "CROP_CYCLE_PLANNED" : "CROP_CYCLE_STARTED",
      entityType: "CROP_CYCLE",
      entityId: cycle.id,
      reason: `Initiated crop cycle '${cycle.cycleNumber}' for ${cropType.name} on plot '${plot.name}' (Status: ${initialStatus}, Target: ${cycle.targetYieldQuantityKg} kg)`,
      organizationId: cycle.organizationId,
      businessId: cycle.businessId,
      branchId: cycle.branchId,
      actorId: params.createdBy,
    });

    return cycle;
  }

  public startCropCycle(id: string, actorId?: string): CropCycleRecord {
    const cycle = this.getCropCycle(id);
    if (!cycle) throw new Error(`Crop cycle with ID '${id}' not found.`);

    if (cycle.status !== "PLANNED") {
      throw new Error(`Cannot start cultivation: Crop cycle '${cycle.cycleNumber}' is in status '${cycle.status}'. Must be in 'PLANNED' status.`);
    }

    const plot = this.getPlot(cycle.plotId);
    if (plot) {
      plot.status = "CULTIVATING";
      plot.updatedAt = new Date();
    }

    cycle.status = "ACTIVE";
    cycle.updatedAt = new Date();

    store.recordAuditLog({
      action: "CROP_CYCLE_STARTED",
      entityType: "CROP_CYCLE",
      entityId: cycle.id,
      reason: `Cultivation started for crop cycle '${cycle.cycleNumber}' on plot '${plot?.name || cycle.plotId}'`,
      organizationId: cycle.organizationId,
      businessId: cycle.businessId,
      branchId: cycle.branchId,
      actorId: actorId || "system",
    });

    return cycle;
  }

  public getCropCycle(id: string): CropCycleRecord | undefined {
    return this.cropCycles.find((c) => c.id === id);
  }

  // ============================================================================
  // 5. CROP INPUTS (COST ACCUMULATION & WIP ACCOUNTING)
  // ============================================================================

  public logCropInput(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    cropCycleId: string;
    inputType: CropInputType;
    applicationDate: Date | string;
    productId?: string | null;
    warehouseId?: string | null;
    batchId?: string | null;
    quantity: number;
    unit: string;
    unitCost?: number;
    totalCost?: number;
    settlementType: CropInputSettlement;
    creditAccountId?: string | null;
    vendorId?: string | null;
    labourHeadcount?: number | null;
    description: string;
    createdBy: string;
    actorName?: string;
  }): { input: CropInputRecord; cycle: CropCycleRecord; journalEntry: JournalEntryRecord } {
    const cycle = this.getCropCycle(params.cropCycleId);
    if (!cycle) throw new Error(`Crop cycle with ID '${params.cropCycleId}' not found.`);

    if (cycle.status === "COMPLETED" || cycle.status === "ABANDONED") {
      throw new Error(`Cannot add inputs: Crop cycle '${cycle.cycleNumber}' is already ${cycle.status}.`);
    }

    if (params.quantity <= 0) {
      throw new Error("Input quantity must be greater than zero.");
    }

    const applicationDate = new Date(params.applicationDate);
    const actorName = params.actorName || "Agriculture Field Manager";

    let calculatedUnitCost = 0;
    let calculatedTotalCost = 0;
    let stockMovementId: string | null = null;
    let effectiveCreditAccountId: string = params.creditAccountId || "";

    // SCENARIO B: V4 Warehouse Stock Issue
    if (params.settlementType === "INVENTORY_ISSUE") {
      if (!params.productId || !params.warehouseId) {
        throw new Error(
          "For INVENTORY_ISSUE settlement, both productId and warehouseId are required to issue from V4 stock."
        );
      }

      // Deduct from V4 stock at current moving average cost
      const deduction = v4Manager.deductStock({
        organizationId: params.organizationId,
        businessId: params.businessId,
        branchId: params.branchId,
        warehouseId: params.warehouseId,
        productId: params.productId,
        batchId: params.batchId || null,
        quantity: params.quantity,
        movementType: "SALES_DISPATCH", // Stock outbound for agricultural consumption
        sourceDocumentType: "CROP_CYCLE_INPUT",
        sourceDocumentId: cycle.id,
        sourceDocumentNumber: cycle.cycleNumber,
        createdBy: params.createdBy,
        notes: `Issued ${params.quantity} ${params.unit} for crop cycle ${cycle.cycleNumber} (${params.inputType})`,
      });

      calculatedUnitCost = deduction.unitCost;
      calculatedTotalCost = deduction.totalCost;
      stockMovementId = deduction.movement.id;

      // Credit Account: 1400 (Inventory Asset)
      if (!effectiveCreditAccountId) {
        const invAccount = store.resolveAccount(params.businessId, null, "1400");
        effectiveCreditAccountId = invAccount.id;
      }
    } else {
      // SCENARIO A: Direct Purchase / Expense (CASH, BANK, ACCOUNTS_PAYABLE, ACCRUED_LABOUR)
      if (params.totalCost !== undefined && params.totalCost !== null) {
        calculatedTotalCost = Number(params.totalCost);
        calculatedUnitCost = params.quantity > 0 ? Number((calculatedTotalCost / params.quantity).toFixed(4)) : 0;
      } else if (params.unitCost !== undefined && params.unitCost !== null) {
        calculatedUnitCost = Number(params.unitCost);
        calculatedTotalCost = Number((params.quantity * calculatedUnitCost).toFixed(4));
      } else {
        throw new Error("Either totalCost or unitCost must be provided for direct expense settlements.");
      }

      if (calculatedTotalCost < 0) {
        throw new Error("Total input cost cannot be negative.");
      }

      // Resolve credit account based on settlement type if not explicitly supplied
      if (!effectiveCreditAccountId) {
        switch (params.settlementType) {
          case "CASH": {
            const cashAcc = store.resolveAccount(params.businessId, null, "1110");
            effectiveCreditAccountId = cashAcc.id;
            break;
          }
          case "BANK": {
            const bankAcc = store.resolveAccount(params.businessId, null, "1120");
            effectiveCreditAccountId = bankAcc.id;
            break;
          }
          case "ACCOUNTS_PAYABLE": {
            const apAcc = store.resolveAccount(params.businessId, null, "2100");
            effectiveCreditAccountId = apAcc.id;
            break;
          }
          case "ACCRUED_LABOUR": {
            const wageAcc = store.resolveAccount(params.businessId, null, "2150");
            effectiveCreditAccountId = wageAcc.id;
            break;
          }
          default: {
            const fallbackAcc = store.resolveAccount(params.businessId, null, "1110");
            effectiveCreditAccountId = fallbackAcc.id;
          }
        }
      }
    }

    // Resolve Accounting Period
    const activePeriod = store.accountingPeriods.find(
      (p) => p.businessId === params.businessId && p.status === "open"
    );
    if (!activePeriod) {
      throw new Error(`Cannot post crop input: No active open accounting period found for business ${params.businessId}.`);
    }

    // Balanced WIP Double-Entry:
    // DR: 1450 Agricultural Work-in-Progress (Asset)
    // CR: Credit Account (Inventory 1400, Cash 1110, Bank 1120, AP 2100, or Wages Payable 2150)
    const journal = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      entryDate: applicationDate,
      periodId: activePeriod.id,
      description: `WIP Input: ${params.inputType} (${params.quantity} ${params.unit}) for Cycle ${cycle.cycleNumber}`,
      currency: "BDT",
      lines: [
        {
          accountId: cycle.wipAccountId,
          debit: calculatedTotalCost,
          credit: 0,
          description: `Crop Input WIP Accumulation - ${cycle.cycleNumber}`,
        },
        {
          accountId: effectiveCreditAccountId,
          debit: 0,
          credit: calculatedTotalCost,
          description: `Settlement (${params.settlementType}) for ${params.inputType} input`,
        },
      ],
      actorId: params.createdBy,
      actorName,
    });

    // Link journal to stock movement if warehouse issue
    if (stockMovementId) {
      const movement = v4Manager.stockMovements.find((m) => m.id === stockMovementId);
      if (movement) {
        movement.journalEntryId = journal.id;
      }
    }

    const inputNumber = store.allocateDocumentNumber(params.businessId, "INPUT", "2026");

    const inputRecord: CropInputRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      cropCycleId: cycle.id,
      inputNumber,
      inputType: params.inputType,
      applicationDate,
      productId: params.productId || null,
      warehouseId: params.warehouseId || null,
      batchId: params.batchId || null,
      stockMovementId,
      quantity: Number(params.quantity),
      unit: params.unit.trim(),
      unitCost: calculatedUnitCost,
      totalCost: calculatedTotalCost,
      settlementType: params.settlementType,
      creditAccountId: effectiveCreditAccountId,
      journalEntryId: journal.id,
      vendorId: params.vendorId || null,
      labourHeadcount: params.labourHeadcount || null,
      description: params.description.trim(),
      isImmutable: true,
      createdBy: params.createdBy,
      createdAt: new Date(),
    };

    this.cropInputs.push(inputRecord);

    // Accumulate cost in crop cycle
    cycle.totalAccumulatedCost = Number((cycle.totalAccumulatedCost + calculatedTotalCost).toFixed(4));
    cycle.updatedAt = new Date();

    store.recordAuditLog({
      action: "CROP_INPUT_LOGGED",
      entityType: "CROP_INPUT",
      entityId: inputRecord.id,
      reason: `Logged ${params.inputType} cost ৳${calculatedTotalCost} for cycle ${cycle.cycleNumber} via ${params.settlementType}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.createdBy,
    });

    return { input: inputRecord, cycle, journalEntry: journal };
  }

  // ============================================================================
  // 6. CROP HARVESTS & V4 INVENTORY INTEGRATION (DR 1400 / CR 1450 WIP)
  // ============================================================================

  public recordHarvest(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    cropCycleId: string;
    harvestDate: Date | string;
    quantityHarvestedKg: number;
    wasteQuantityKg?: number;
    qualityGrade?: HarvestQualityGrade;
    destinationWarehouseId: string;
    costToTransfer?: number | null;
    notes?: string | null;
    createdBy: string;
    actorName?: string;
  }): { harvest: CropHarvestRecord; cycle: CropCycleRecord; journalEntry: JournalEntryRecord } {
    const cycle = this.getCropCycle(params.cropCycleId);
    if (!cycle) throw new Error(`Crop cycle with ID '${params.cropCycleId}' not found.`);

    if (cycle.status === "COMPLETED" || cycle.status === "ABANDONED") {
      throw new Error(`Cannot harvest: Crop cycle '${cycle.cycleNumber}' is already ${cycle.status}.`);
    }

    if (params.quantityHarvestedKg <= 0) {
      throw new Error("Harvested gross quantity must be greater than zero.");
    }

    const wasteKg = params.wasteQuantityKg !== undefined ? Number(params.wasteQuantityKg) : 0;
    if (wasteKg < 0) {
      throw new Error("Waste quantity cannot be negative.");
    }

    const netYieldKg = Number((params.quantityHarvestedKg - wasteKg).toFixed(4));
    if (netYieldKg <= 0) {
      throw new Error("Net yield (gross harvested - waste) must be strictly greater than zero.");
    }

    const destinationWarehouse = store.warehouses.find((w) => w.id === params.destinationWarehouseId);
    if (!destinationWarehouse) {
      throw new Error(`Destination warehouse '${params.destinationWarehouseId}' not found.`);
    }

    // Resolve Crop Type & Catalog Product
    const cropType = this.getCropType(cycle.cropTypeId);
    if (!cropType) throw new Error(`Crop type '${cycle.cropTypeId}' not found.`);

    let productId = cropType.productId;
    if (!productId) {
      // Find or link corresponding catalog product (e.g. Potato Diamant)
      let product = store.products.find((p) => p.businessId === params.businessId && p.code === cropType.code);
      if (!product) {
        // Auto-create product in catalog for agricultural produce
        product = store.createProduct({
          organizationId: params.organizationId,
          businessId: params.businessId,
          code: cropType.code,
          name: cropType.name,
          sku: `SKU-${cropType.code}`,
          productType: "product",
          standardCost: 0,
          primaryUnitId: store.productUnits[0]?.id || "unit-001",
          trackInventory: true,
        });
      }
      productId = product.id;
      cropType.productId = productId;
    }

    // Cost Calculation: Cost transferred from WIP to Finished Goods Inventory (1400)
    // Remaining WIP in cycle = totalAccumulatedCost - totalCostTransferred
    const remainingWipCost = Number((cycle.totalAccumulatedCost - cycle.totalCostTransferred).toFixed(4));
    let costTransferred = 0;

    if (params.costToTransfer !== undefined && params.costToTransfer !== null) {
      costTransferred = Number(params.costToTransfer);
    } else {
      // Default: If this harvest completes the expected yield or represents current yield, transfer proportional or remaining WIP
      costTransferred = remainingWipCost;
    }

    if (costTransferred < 0) {
      throw new Error("Cost transferred cannot be negative.");
    }

    const unitCostPerKg = netYieldKg > 0 ? Number((costTransferred / netYieldKg).toFixed(4)) : 0;

    // Transition cycle status to HARVESTING
    if (cycle.status === "ACTIVE" || cycle.status === "PLANNED") {
      cycle.status = "HARVESTING";
      cycle.actualHarvestStartDate = cycle.actualHarvestStartDate || new Date(params.harvestDate);
    }

    // Create V4 Stock Batch for Fresh Harvest
    const batchNumber = `BAT-AGR-${cycle.cycleNumber.replace(/[^A-Za-z0-9]/g, "")}-${Date.now().toString().slice(-4)}`;
    const stockBatch: any = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      productId,
      batchNumber,
      supplierLotNumber: `PLOT-${cycle.plotId.slice(0, 6)}`,
      manufactureDate: new Date(params.harvestDate),
      expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // 6 months shelf life
      status: "ACTIVE",
      metadata: {
        cycleId: cycle.id,
        qualityGrade: params.qualityGrade || "GRADE_A",
        netYieldKg,
      },
      createdAt: new Date(),
    };
    v4Manager.stockBatches.push(stockBatch);

    // Receive into V4 Warehouse Inventory
    const harvestNumber = store.allocateDocumentNumber(params.businessId, "HARVEST", "2026");

    const receipt = v4Manager.receiveStock({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.destinationWarehouseId,
      productId,
      batchId: stockBatch.id,
      quantity: netYieldKg,
      unitCost: unitCostPerKg,
      movementType: "PURCHASE_RECEIPT", // Finished Agricultural Goods receipt
      sourceDocumentType: "CROP_HARVEST",
      sourceDocumentId: cycle.id,
      sourceDocumentNumber: harvestNumber,
      createdBy: params.createdBy,
      notes: `Fresh Harvest Receipt from Cycle ${cycle.cycleNumber} (Grade: ${params.qualityGrade || "GRADE_A"})`,
    });

    // Accounting Entry: Transfer WIP to Inventory
    // DR: 1400 Merchandise / Agricultural Produce Inventory (Asset)
    // CR: 1450 Agricultural Work-in-Progress (Asset)
    const inventoryAccount = store.resolveAccount(params.businessId, null, "1400");
    const activePeriod = store.accountingPeriods.find(
      (p) => p.businessId === params.businessId && p.status === "open"
    );
    if (!activePeriod) {
      throw new Error(`Cannot post harvest: No active open accounting period for business ${params.businessId}.`);
    }

    const journal = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      entryDate: new Date(params.harvestDate),
      periodId: activePeriod.id,
      description: `Harvest Transfer: ${netYieldKg} kg of ${cropType.name} from Cycle ${cycle.cycleNumber} to ${destinationWarehouse.name}`,
      currency: "BDT",
      lines: [
        {
          accountId: inventoryAccount.id,
          debit: costTransferred,
          credit: 0,
          description: `Inventory Capitalization from Harvest - Batch ${batchNumber}`,
        },
        {
          accountId: cycle.wipAccountId,
          debit: 0,
          credit: costTransferred,
          description: `Relief of Agricultural WIP - Cycle ${cycle.cycleNumber}`,
        },
      ],
      actorId: params.createdBy,
      actorName: params.actorName || "Agriculture Operations Manager",
    });

    receipt.movement.journalEntryId = journal.id;

    // Create Harvest Record
    const harvestRecord: CropHarvestRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      cropCycleId: cycle.id,
      harvestNumber,
      harvestDate: new Date(params.harvestDate),
      quantityHarvestedKg: Number(params.quantityHarvestedKg),
      wasteQuantityKg: wasteKg,
      netYieldQuantityKg: netYieldKg,
      qualityGrade: params.qualityGrade || "GRADE_A",
      destinationWarehouseId: params.destinationWarehouseId,
      stockBatchId: stockBatch.id,
      stockMovementId: receipt.movement.id,
      costTransferred,
      unitCostPerKg,
      journalEntryId: journal.id,
      status: "POSTED",
      isImmutable: true,
      notes: params.notes || null,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.cropHarvests.push(harvestRecord);

    // Update cycle accumulators
    cycle.actualYieldQuantityKg = Number((cycle.actualYieldQuantityKg + netYieldKg).toFixed(4));
    cycle.totalCostTransferred = Number((cycle.totalCostTransferred + costTransferred).toFixed(4));
    cycle.costPerKg =
      cycle.actualYieldQuantityKg > 0
        ? Number((cycle.totalAccumulatedCost / cycle.actualYieldQuantityKg).toFixed(4))
        : 0;
    cycle.actualHarvestEndDate = new Date(params.harvestDate);
    cycle.updatedAt = new Date();

    store.recordAuditLog({
      action: "CROP_HARVEST_POSTED",
      entityType: "CROP_HARVEST",
      entityId: harvestRecord.id,
      reason: `Harvested ${netYieldKg} kg of ${cropType.name} (Grade: ${harvestRecord.qualityGrade}) transferred ৳${costTransferred} at ৳${unitCostPerKg}/kg`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.createdBy,
    });

    return { harvest: harvestRecord, cycle, journalEntry: journal };
  }

  // ============================================================================
  // 7. CROP CYCLE CLOSING & RECONCILIATION (WIP = 0)
  // ============================================================================

  public closeCropCycle(
    cycleId: string,
    closedBy: string,
    actorName?: string
  ): { cycle: CropCycleRecord; remainingWipVariance: number; varianceJournal?: JournalEntryRecord } {
    const cycle = this.getCropCycle(cycleId);
    if (!cycle) throw new Error(`Crop cycle with ID '${cycleId}' not found.`);

    if (cycle.status === "COMPLETED") {
      throw new Error(`Crop cycle '${cycle.cycleNumber}' is already COMPLETED.`);
    }

    // Verify WIP Balance = totalAccumulatedCost - totalCostTransferred
    const wipBalance = Number((cycle.totalAccumulatedCost - cycle.totalCostTransferred).toFixed(4));
    let varianceJournal: JournalEntryRecord | undefined = undefined;

    // If there is residual WIP balance, post adjusting entry to Agricultural Gain/Loss or COGS
    if (Math.abs(wipBalance) > 0.01) {
      const activePeriod = store.accountingPeriods.find(
        (p) => p.businessId === cycle.businessId && p.status === "open"
      );
      if (!activePeriod) {
        throw new Error(
          `Cannot close cycle: Residual WIP balance of ৳${wipBalance} exists, but no open accounting period was found to reconcile.`
        );
      }

      // Reconcile residual WIP to Agricultural Cultivation Variance (5200 Direct Expense / Loss)
      const varianceAccount = store.resolveAccount(cycle.businessId, null, "5200");

      if (wipBalance > 0) {
        // Under-absorbed costs (WIP had excess unharvested costs / crop failure)
        // DR 5200 Agricultural Loss / CR 1450 WIP
        varianceJournal = store.postJournalEntry({
          organizationId: cycle.organizationId,
          businessId: cycle.businessId,
          branchId: cycle.branchId,
          entryDate: new Date(),
          periodId: activePeriod.id,
          description: `WIP Reconcile & Cycle Close: Write-off residual unabsorbed WIP for ${cycle.cycleNumber}`,
          currency: "BDT",
          lines: [
            {
              accountId: varianceAccount.id,
              debit: wipBalance,
              credit: 0,
              description: `Crop Cultivation Under-absorption / Loss - ${cycle.cycleNumber}`,
            },
            {
              accountId: cycle.wipAccountId,
              debit: 0,
              credit: wipBalance,
              description: `Zero out WIP upon cycle completion`,
            },
          ],
          actorId: closedBy,
          actorName: actorName || "Agriculture Controller",
        });
      } else {
        // Over-absorbed costs: CR 5200 Variance / DR 1450 WIP
        const posWip = Math.abs(wipBalance);
        varianceJournal = store.postJournalEntry({
          organizationId: cycle.organizationId,
          businessId: cycle.businessId,
          branchId: cycle.branchId,
          entryDate: new Date(),
          periodId: activePeriod.id,
          description: `WIP Reconcile & Cycle Close: Adjust over-absorbed WIP for ${cycle.cycleNumber}`,
          currency: "BDT",
          lines: [
            {
              accountId: cycle.wipAccountId,
              debit: posWip,
              credit: 0,
              description: `Zero out over-transferred WIP`,
            },
            {
              accountId: varianceAccount.id,
              debit: 0,
              credit: posWip,
              description: `Crop Cultivation Over-absorption Gain - ${cycle.cycleNumber}`,
            },
          ],
          actorId: closedBy,
          actorName: actorName || "Agriculture Controller",
        });
      }

      cycle.totalCostTransferred = cycle.totalAccumulatedCost;
    }

    cycle.status = "COMPLETED";
    cycle.closedAt = new Date();
    cycle.closedBy = closedBy;
    cycle.updatedAt = new Date();

    // Free up plot back to AVAILABLE
    const plot = this.getPlot(cycle.plotId);
    if (plot) {
      plot.status = "AVAILABLE";
      plot.updatedAt = new Date();
    }

    store.recordAuditLog({
      action: "CROP_CYCLE_COMPLETED",
      entityType: "CROP_CYCLE",
      entityId: cycle.id,
      reason: `Completed crop cycle '${cycle.cycleNumber}' (Actual yield: ${cycle.actualYieldQuantityKg} kg, Cost per kg: ৳${cycle.costPerKg})`,
      organizationId: cycle.organizationId,
      businessId: cycle.businessId,
      branchId: cycle.branchId,
      actorId: closedBy,
    });

    return { cycle, remainingWipVariance: wipBalance, varianceJournal };
  }

  // ============================================================================
  // 8. COST BREAKDOWN & ANALYTICS
  // ============================================================================

  public getCropCycleCostBreakdown(cycleId: string): CropCycleCostBreakdown {
    const cycle = this.getCropCycle(cycleId);
    if (!cycle) throw new Error(`Crop cycle with ID '${cycleId}' not found.`);

    const inputs = this.cropInputs.filter((i) => i.cropCycleId === cycle.id);
    const harvests = this.cropHarvests.filter((h) => h.cropCycleId === cycle.id);

    const categoryMap = new Map<CropInputType, { totalCost: number; itemsCount: number }>();

    for (const input of inputs) {
      const existing = categoryMap.get(input.inputType) || { totalCost: 0, itemsCount: 0 };
      existing.totalCost += input.totalCost;
      existing.itemsCount += 1;
      categoryMap.set(input.inputType, existing);
    }

    const totalCost = cycle.totalAccumulatedCost;
    const breakdownByCategory: CostBreakdownCategory[] = Array.from(categoryMap.entries()).map(
      ([inputType, data]) => ({
        inputType,
        totalCost: Number(data.totalCost.toFixed(4)),
        percentage: totalCost > 0 ? Number(((data.totalCost / totalCost) * 100).toFixed(2)) : 0,
        itemsCount: data.itemsCount,
      })
    );

    return {
      cycle,
      totalAccumulatedCost: totalCost,
      totalCostTransferred: cycle.totalCostTransferred,
      remainingWipBalance: Number((totalCost - cycle.totalCostTransferred).toFixed(4)),
      netYieldQuantityKg: cycle.actualYieldQuantityKg,
      costPerKg: cycle.costPerKg,
      breakdownByCategory,
      inputs,
      harvests,
    };
  }

  public getYieldAnalysis(businessId: string): YieldAnalysisItem[] {
    const cycles = this.cropCycles.filter((c) => c.businessId === businessId);

    return cycles.map((c) => {
      const crop = this.getCropType(c.cropTypeId);
      const farm = this.getFarm(c.farmId);
      const plot = this.getPlot(c.plotId);

      const target = c.targetYieldQuantityKg;
      const actual = c.actualYieldQuantityKg;
      const variance = Number((actual - target).toFixed(4));
      const performancePct = target > 0 ? Number(((actual / target) * 100).toFixed(2)) : 0;
      const costPerDecimal = c.plantedArea > 0 ? Number((c.totalAccumulatedCost / c.plantedArea).toFixed(4)) : 0;

      return {
        cycleId: c.id,
        cycleNumber: c.cycleNumber,
        cropTypeId: c.cropTypeId,
        cropName: crop?.name || "Unknown Crop",
        variety: crop?.variety || "Unknown Variety",
        season: c.season,
        farmName: farm?.name || "Unknown Farm",
        plotName: plot?.name || "Unknown Plot",
        plantedArea: c.plantedArea,
        areaUnit: c.areaUnit,
        targetYieldKg: target,
        actualYieldKg: actual,
        yieldVarianceKg: variance,
        yieldPerformancePct: performancePct,
        totalCost: c.totalAccumulatedCost,
        costPerKg: c.costPerKg,
        costPerDecimal,
        status: c.status,
      };
    });
  }

  public getPlotUtilization(businessId: string): PlotUtilizationItem[] {
    const plots = this.plots.filter((p) => p.businessId === businessId);

    return plots.map((plot) => {
      const farm = this.getFarm(plot.farmId);
      const activeCycle = this.cropCycles.find(
        (c) => c.plotId === plot.id && (c.status === "ACTIVE" || c.status === "HARVESTING")
      );

      const crop = activeCycle ? this.getCropType(activeCycle.cropTypeId) : null;

      let utilizationPct = 0;
      if (activeCycle && plot.area > 0) {
        utilizationPct = Math.min(100, Number(((activeCycle.plantedArea / plot.area) * 100).toFixed(2)));
      }

      return {
        plotId: plot.id,
        plotCode: plot.code,
        plotName: plot.name,
        farmId: plot.farmId,
        farmName: farm?.name || "Unknown Farm",
        totalArea: plot.area,
        areaUnit: plot.areaUnit,
        soilType: plot.soilType,
        irrigationType: plot.irrigationType,
        status: plot.status,
        activeCycle: activeCycle
          ? {
              cycleId: activeCycle.id,
              cycleNumber: activeCycle.cycleNumber,
              cropName: crop?.name || "Cultivating Crop",
              plantedArea: activeCycle.plantedArea,
              plantingDate: activeCycle.plantingDate,
              expectedHarvestDate: activeCycle.expectedHarvestDate,
            }
          : null,
        utilizationRatePct: utilizationPct,
      };
    });
  }
}

export const agricultureManager = new V6EnterpriseAgricultureManager();
