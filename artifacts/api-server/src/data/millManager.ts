import crypto from "crypto";
import { store, JournalEntryRecord } from "./store";
import { v4Manager } from "./v4Manager";
import {
  MillRecord,
  ProductionLineRecord,
  ProductionBatchRecord,
  BatchInputRecord,
  BatchAdditionalCostRecord,
  BatchOutputRecord,
  BatchByproductRecord,
  BatchWastageRecord,
  NormalLossThresholdRecord,
  BatchCostSheet,
  MillType,
  MillStatus,
  ProductionLineStatus,
  ProductionStage,
  BatchStatus,
  BatchInputType,
  BatchCostType,
  BatchOutputType,
  ProductQualityGrade,
  BatchByproductType,
  WastageType,
  NrvSource,
} from "./millTypes";

export class V7EnterpriseMillManager {
  public mills: MillRecord[] = [];
  public productionLines: ProductionLineRecord[] = [];
  public productionBatches: ProductionBatchRecord[] = [];
  public batchInputs: BatchInputRecord[] = [];
  public batchAdditionalCosts: BatchAdditionalCostRecord[] = [];
  public batchOutputs: BatchOutputRecord[] = [];
  public batchByproducts: BatchByproductRecord[] = [];
  public batchWastages: BatchWastageRecord[] = [];
  public normalLossThresholds: NormalLossThresholdRecord[] = [];

  constructor() {
    this.seedDefaultThresholds();
  }

  private seedDefaultThresholds(): void {
    const defaultOrg = store.organizations[0]?.id || "org-001";
    const defaultBiz = store.businesses[0]?.id || "biz-001";

    const defaults: Array<{ millType: MillType; maxLoss: number; description: string }> = [
      {
        millType: "AUTO_RICE_MILL",
        maxLoss: 5.5,
        description: "Standard 5.5% moisture and dust loss for automated parboiled rice milling",
      },
      {
        millType: "SEMI_AUTO_RICE_MILL",
        maxLoss: 7.0,
        description: "Standard 7.0% drying and husking loss for semi-automated rice mills",
      },
      {
        millType: "FLOUR_MILL",
        maxLoss: 3.5,
        description: "Standard 3.5% conditioning and grinding loss for wheat flour milling",
      },
      {
        millType: "FEED_MILL",
        maxLoss: 2.5,
        description: "Standard 2.5% mixing and pelleting moisture loss for animal feed",
      },
      {
        millType: "CORN_MILL",
        maxLoss: 4.0,
        description: "Standard 4.0% degerming and milling loss for maize/corn processing",
      },
      {
        millType: "GENERAL_PROCESSING",
        maxLoss: 5.0,
        description: "General agro-processing default loss threshold",
      },
    ];

    defaults.forEach((d) => {
      this.normalLossThresholds.push({
        id: crypto.randomUUID(),
        organizationId: defaultOrg,
        businessId: defaultBiz,
        millType: d.millType,
        productId: null,
        maxNormalLossPercent: d.maxLoss,
        description: d.description,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });
  }

  // ============================================================================
  // 1. MILL FACILITIES (CRUD)
  // ============================================================================

  public createMill(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    code: string;
    name: string;
    millType?: MillType;
    status?: MillStatus;
    rawMaterialWarehouseId: string;
    finishedGoodsWarehouseId: string;
    byproductWarehouseId?: string | null;
    capacityTonsPerDay?: number;
    defaultNormalLossPercent?: number;
    defaultNrvSource?: NrvSource;
    notes?: string | null;
    createdBy: string;
  }): MillRecord {
    if (!params.code || !params.name || !params.rawMaterialWarehouseId || !params.finishedGoodsWarehouseId) {
      throw new Error("Missing required fields: code, name, rawMaterialWarehouseId, and finishedGoodsWarehouseId are required.");
    }

    const codeNorm = params.code.trim().toUpperCase();
    const existing = this.mills.find(
      (m) => m.businessId === params.businessId && m.code.toUpperCase() === codeNorm
    );
    if (existing) {
      throw new Error(`Mill with code '${codeNorm}' already exists in business ${params.businessId}.`);
    }

    // Validate warehouses exist
    const rawWh = store.warehouses.find((w) => w.id === params.rawMaterialWarehouseId);
    if (!rawWh) throw new Error(`Raw material warehouse '${params.rawMaterialWarehouseId}' not found.`);

    const fgWh = store.warehouses.find((w) => w.id === params.finishedGoodsWarehouseId);
    if (!fgWh) throw new Error(`Finished goods warehouse '${params.finishedGoodsWarehouseId}' not found.`);

    if (params.byproductWarehouseId) {
      const bypWh = store.warehouses.find((w) => w.id === params.byproductWarehouseId);
      if (!bypWh) throw new Error(`Byproduct warehouse '${params.byproductWarehouseId}' not found.`);
    }

    const mill: MillRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      code: codeNorm,
      name: params.name.trim(),
      millType: params.millType || "AUTO_RICE_MILL",
      status: params.status || "ACTIVE",
      rawMaterialWarehouseId: params.rawMaterialWarehouseId,
      finishedGoodsWarehouseId: params.finishedGoodsWarehouseId,
      byproductWarehouseId: params.byproductWarehouseId || null,
      capacityTonsPerDay: params.capacityTonsPerDay !== undefined ? Number(params.capacityTonsPerDay) : 50.0,
      defaultNormalLossPercent: params.defaultNormalLossPercent !== undefined ? Number(params.defaultNormalLossPercent) : 5.0,
      defaultNrvSource: params.defaultNrvSource || "MARKET_PRICE",
      notes: params.notes || null,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (mill.capacityTonsPerDay < 0) {
      throw new Error("Mill capacity cannot be negative.");
    }
    if (mill.defaultNormalLossPercent < 0 || mill.defaultNormalLossPercent > 100) {
      throw new Error("Default normal loss percentage must be between 0 and 100.");
    }

    this.mills.push(mill);

    store.recordAuditLog({
      action: "MILL_CREATED",
      entityType: "MILL",
      entityId: mill.id,
      reason: `Created mill '${mill.name}' (${mill.code})`,
      organizationId: mill.organizationId,
      businessId: mill.businessId,
      branchId: mill.branchId,
      actorId: params.createdBy,
    });

    return mill;
  }

  public getMill(id: string): MillRecord | undefined {
    return this.mills.find((m) => m.id === id);
  }

  public updateMill(id: string, updates: Partial<MillRecord>): MillRecord {
    const mill = this.getMill(id);
    if (!mill) throw new Error(`Mill with ID '${id}' not found.`);

    if (updates.code) {
      const codeNorm = updates.code.trim().toUpperCase();
      const duplicate = this.mills.find(
        (m) => m.id !== id && m.businessId === mill.businessId && m.code.toUpperCase() === codeNorm
      );
      if (duplicate) throw new Error(`Mill with code '${codeNorm}' already exists.`);
      mill.code = codeNorm;
    }

    if (updates.name !== undefined) mill.name = updates.name.trim();
    if (updates.millType !== undefined) mill.millType = updates.millType;
    if (updates.status !== undefined) mill.status = updates.status;
    if (updates.rawMaterialWarehouseId !== undefined) mill.rawMaterialWarehouseId = updates.rawMaterialWarehouseId;
    if (updates.finishedGoodsWarehouseId !== undefined) mill.finishedGoodsWarehouseId = updates.finishedGoodsWarehouseId;
    if (updates.byproductWarehouseId !== undefined) mill.byproductWarehouseId = updates.byproductWarehouseId;
    if (updates.capacityTonsPerDay !== undefined) {
      if (Number(updates.capacityTonsPerDay) < 0) throw new Error("Capacity cannot be negative.");
      mill.capacityTonsPerDay = Number(updates.capacityTonsPerDay);
    }
    if (updates.defaultNormalLossPercent !== undefined) {
      const p = Number(updates.defaultNormalLossPercent);
      if (p < 0 || p > 100) throw new Error("Loss percentage must be between 0 and 100.");
      mill.defaultNormalLossPercent = p;
    }
    if (updates.defaultNrvSource !== undefined) mill.defaultNrvSource = updates.defaultNrvSource;
    if (updates.notes !== undefined) mill.notes = updates.notes;
    mill.updatedAt = new Date();

    return mill;
  }

  public deleteMill(id: string): void {
    const idx = this.mills.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error(`Mill with ID '${id}' not found.`);

    const hasBatches = this.productionBatches.some((b) => b.millId === id);
    if (hasBatches) {
      throw new Error("Cannot delete mill facility with historical or active production batches.");
    }

    this.mills.splice(idx, 1);
  }

  // ============================================================================
  // 2. PRODUCTION LINES / MACHINES (CRUD)
  // ============================================================================

  public createProductionLine(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    millId: string;
    code: string;
    name: string;
    stage: ProductionStage;
    status?: ProductionLineStatus;
    hourlyPowerRatingKw?: number;
    hourlyLabourCost?: number;
    capacityKgPerHour?: number;
    notes?: string | null;
  }): ProductionLineRecord {
    const mill = this.getMill(params.millId);
    if (!mill) throw new Error(`Mill facility '${params.millId}' not found.`);

    if (!params.code || !params.name || !params.stage) {
      throw new Error("Missing required fields: code, name, and stage are required.");
    }

    const codeNorm = params.code.trim().toUpperCase();
    const existing = this.productionLines.find(
      (l) => l.millId === params.millId && l.code.toUpperCase() === codeNorm
    );
    if (existing) {
      throw new Error(`Production line with code '${codeNorm}' already exists in mill '${mill.name}'.`);
    }

    const line: ProductionLineRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      millId: params.millId,
      code: codeNorm,
      name: params.name.trim(),
      stage: params.stage,
      status: params.status || "OPERATIONAL",
      hourlyPowerRatingKw: params.hourlyPowerRatingKw !== undefined ? Number(params.hourlyPowerRatingKw) : 0,
      hourlyLabourCost: params.hourlyLabourCost !== undefined ? Number(params.hourlyLabourCost) : 0,
      capacityKgPerHour: params.capacityKgPerHour !== undefined ? Number(params.capacityKgPerHour) : 0,
      notes: params.notes || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.productionLines.push(line);
    return line;
  }

  public getProductionLine(id: string): ProductionLineRecord | undefined {
    return this.productionLines.find((l) => l.id === id);
  }

  public updateProductionLine(id: string, updates: Partial<ProductionLineRecord>): ProductionLineRecord {
    const line = this.getProductionLine(id);
    if (!line) throw new Error(`Production line with ID '${id}' not found.`);

    if (updates.code) {
      const codeNorm = updates.code.trim().toUpperCase();
      const dup = this.productionLines.find(
        (l) => l.id !== id && l.millId === line.millId && l.code.toUpperCase() === codeNorm
      );
      if (dup) throw new Error(`Production line with code '${codeNorm}' already exists in this mill.`);
      line.code = codeNorm;
    }

    if (updates.name !== undefined) line.name = updates.name.trim();
    if (updates.stage !== undefined) line.stage = updates.stage;
    if (updates.status !== undefined) line.status = updates.status;
    if (updates.hourlyPowerRatingKw !== undefined) line.hourlyPowerRatingKw = Number(updates.hourlyPowerRatingKw);
    if (updates.hourlyLabourCost !== undefined) line.hourlyLabourCost = Number(updates.hourlyLabourCost);
    if (updates.capacityKgPerHour !== undefined) line.capacityKgPerHour = Number(updates.capacityKgPerHour);
    if (updates.notes !== undefined) line.notes = updates.notes;
    line.updatedAt = new Date();

    return line;
  }

  public deleteProductionLine(id: string): void {
    const idx = this.productionLines.findIndex((l) => l.id === id);
    if (idx === -1) throw new Error(`Production line with ID '${id}' not found.`);

    const hasActiveBatches = this.productionBatches.some(
      (b) => b.productionLineId === id && b.status !== "COMPLETED" && b.status !== "CANCELLED"
    );
    if (hasActiveBatches) {
      throw new Error("Cannot delete production line currently assigned to active production batches.");
    }

    this.productionLines.splice(idx, 1);
  }

  // ============================================================================
  // 3. NORMAL LOSS THRESHOLDS
  // ============================================================================

  public getThreshold(businessId: string, millType: MillType, productId?: string | null): number {
    if (productId) {
      const specific = this.normalLossThresholds.find(
        (t) => t.businessId === businessId && t.millType === millType && t.productId === productId && t.isActive
      );
      if (specific) return specific.maxNormalLossPercent;
    }

    const typeGeneral = this.normalLossThresholds.find(
      (t) => t.businessId === businessId && t.millType === millType && (!t.productId || t.productId === null) && t.isActive
    );
    if (typeGeneral) return typeGeneral.maxNormalLossPercent;

    // Fallback default
    return 5.0;
  }

  public setThreshold(params: {
    organizationId: string;
    businessId: string;
    millType: MillType;
    productId?: string | null;
    maxNormalLossPercent: number;
    description?: string | null;
  }): NormalLossThresholdRecord {
    if (params.maxNormalLossPercent < 0 || params.maxNormalLossPercent > 100) {
      throw new Error("Threshold percentage must be between 0 and 100.");
    }

    const existing = this.normalLossThresholds.find(
      (t) =>
        t.businessId === params.businessId &&
        t.millType === params.millType &&
        (t.productId || null) === (params.productId || null)
    );

    if (existing) {
      existing.maxNormalLossPercent = Number(params.maxNormalLossPercent);
      if (params.description !== undefined) existing.description = params.description;
      existing.updatedAt = new Date();
      return existing;
    }

    const threshold: NormalLossThresholdRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      millType: params.millType,
      productId: params.productId || null,
      maxNormalLossPercent: Number(params.maxNormalLossPercent),
      description: params.description || null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.normalLossThresholds.push(threshold);
    return threshold;
  }

  // ============================================================================
  // 4. PRODUCTION BATCHES & LIFECYCLE
  // ============================================================================

  public getValidStagesForMillType(millType: MillType): ProductionStage[] {
    switch (millType) {
      case "AUTO_RICE_MILL":
      case "SEMI_AUTO_RICE_MILL":
        return [
          "PRE_CLEANING",
          "SOAKING_PARBOILING",
          "DRYING",
          "HUSKING",
          "SEPARATION",
          "POLISHING_SORTING",
          "PACKAGING",
          "COMPLETED",
        ];
      case "FLOUR_MILL":
        return [
          "CLEANING_DESTONING",
          "TEMPERING_CONDITIONING",
          "BREAK_ROLLING",
          "REDUCTION_SIEVING",
          "PACKAGING",
          "COMPLETED",
        ];
      case "FEED_MILL":
      case "CORN_MILL":
        return [
          "HAMMER_MILLING",
          "BATCH_MIXING",
          "PELLETING_COOLING",
          "PACKAGING",
          "COMPLETED",
        ];
      case "GENERAL_PROCESSING":
      default:
        return [
          "PRE_CLEANING",
          "SOAKING_PARBOILING",
          "DRYING",
          "HUSKING",
          "SEPARATION",
          "POLISHING_SORTING",
          "CLEANING_DESTONING",
          "TEMPERING_CONDITIONING",
          "BREAK_ROLLING",
          "REDUCTION_SIEVING",
          "HAMMER_MILLING",
          "BATCH_MIXING",
          "PELLETING_COOLING",
          "PACKAGING",
          "COMPLETED",
        ];
    }
  }

  public createBatch(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    millId: string;
    productionLineId?: string | null;
    batchNumber?: string;
    startDate?: Date | string;
    notes?: string | null;
    createdBy: string;
  }): ProductionBatchRecord {
    const mill = this.getMill(params.millId);
    if (!mill) throw new Error(`Mill facility '${params.millId}' not found.`);

    if (mill.status !== "ACTIVE") {
      throw new Error(`Cannot start production batch: Mill '${mill.name}' is currently ${mill.status}.`);
    }

    if (params.productionLineId) {
      const line = this.getProductionLine(params.productionLineId);
      if (!line) throw new Error(`Production line '${params.productionLineId}' not found.`);
      if (line.millId !== mill.id) {
        throw new Error(`Production line '${line.code}' does not belong to mill '${mill.name}'.`);
      }
    }

    // Allocate batch number if not provided
    const batchNumber =
      params.batchNumber?.trim().toUpperCase() ||
      store.allocateDocumentNumber(params.businessId, "PROD-BATCH", new Date().getFullYear().toString());

    const existing = this.productionBatches.find(
      (b) => b.businessId === params.businessId && b.batchNumber.toUpperCase() === batchNumber
    );
    if (existing) {
      throw new Error(`Production batch '${batchNumber}' already exists in business ${params.businessId}.`);
    }

    // Resolve Account 1460 (Mill Work-in-Progress)
    const wipAccount = store.resolveAccount(params.businessId, null, "1460");

    const validStages = this.getValidStagesForMillType(mill.millType);
    const initialStage = validStages[0];

    const batch: ProductionBatchRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      millId: params.millId,
      productionLineId: params.productionLineId || null,
      batchNumber,
      status: "DRAFT",
      currentStage: initialStage,
      startDate: params.startDate ? new Date(params.startDate) : new Date(),
      completionDate: null,
      wipAccountId: wipAccount.id,

      totalRawMaterialInputKg: 0,
      totalFinishedGoodsKg: 0,
      totalByproductsKg: 0,
      totalWastageKg: 0,
      totalNormalLossKg: 0,
      totalAbnormalLossKg: 0,
      yieldPercentage: 0,
      lossPercentage: 0,

      rawMaterialCost: 0,
      additionalCost: 0,
      byproductCredit: 0,
      abnormalLossExpense: 0,
      netFinishedGoodsCost: 0,
      costPerKgFinishedGoods: 0,

      completionJournalEntryId: null,
      isImmutable: false,
      notes: params.notes || null,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.productionBatches.push(batch);

    store.recordAuditLog({
      action: "PRODUCTION_BATCH_CREATED",
      entityType: "PRODUCTION_BATCH",
      entityId: batch.id,
      reason: `Created production batch '${batch.batchNumber}' at mill '${mill.name}' (Stage: ${initialStage})`,
      organizationId: batch.organizationId,
      businessId: batch.businessId,
      branchId: batch.branchId,
      actorId: params.createdBy,
    });

    return batch;
  }

  public getBatch(id: string): ProductionBatchRecord | undefined {
    return this.productionBatches.find((b) => b.id === id);
  }

  public advanceStage(params: {
    batchId: string;
    targetStage?: ProductionStage;
    productionLineId?: string | null;
    notes?: string | null;
    actorId?: string;
  }): ProductionBatchRecord {
    const batch = this.getBatch(params.batchId);
    if (!batch) throw new Error(`Production batch '${params.batchId}' not found.`);

    if (batch.isImmutable || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new Error(`Cannot advance stage: Batch '${batch.batchNumber}' is already ${batch.status}.`);
    }

    const mill = this.getMill(batch.millId);
    if (!mill) throw new Error(`Associated mill '${batch.millId}' not found.`);

    const validStages = this.getValidStagesForMillType(mill.millType);
    const currentIndex = validStages.indexOf(batch.currentStage);

    let nextStage: ProductionStage;
    if (params.targetStage) {
      if (!validStages.includes(params.targetStage)) {
        throw new Error(
          `Stage '${params.targetStage}' is not valid for mill type '${mill.millType}'. Valid stages: ${validStages.join(", ")}`
        );
      }
      nextStage = params.targetStage;
    } else {
      if (currentIndex === -1 || currentIndex >= validStages.length - 1) {
        throw new Error(`Batch '${batch.batchNumber}' is already at final stage '${batch.currentStage}'.`);
      }
      nextStage = validStages[currentIndex + 1];
    }

    if (params.productionLineId) {
      const line = this.getProductionLine(params.productionLineId);
      if (!line) throw new Error(`Production line '${params.productionLineId}' not found.`);
      batch.productionLineId = line.id;
    }

    const previousStage = batch.currentStage;
    batch.currentStage = nextStage;
    batch.updatedAt = new Date();

    if (batch.status === "DRAFT" || batch.status === "ISSUED") {
      batch.status = "IN_PROCESS";
    }

    store.recordAuditLog({
      action: "PRODUCTION_STAGE_ADVANCED",
      entityType: "PRODUCTION_BATCH",
      entityId: batch.id,
      reason: `Batch '${batch.batchNumber}' advanced from ${previousStage} to ${nextStage}`,
      organizationId: batch.organizationId,
      businessId: batch.businessId,
      branchId: batch.branchId,
      actorId: params.actorId || "system",
    });

    return batch;
  }

  // ============================================================================
  // 5. RAW MATERIAL ISSUE (DR 1460 Mill WIP / CR 1400 Inventory + V4 OUT)
  // ============================================================================

  public issueInput(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    batchId: string;
    inputType?: BatchInputType;
    productId: string;
    sourceWarehouseId?: string | null;
    stockBatchId?: string | null;
    quantityKg: number;
    moisturePercentage?: number;
    unitCost?: number;
    notes?: string | null;
    createdBy: string;
  }): { input: BatchInputRecord; batch: ProductionBatchRecord; journalEntry: JournalEntryRecord } {
    const batch = this.getBatch(params.batchId);
    if (!batch) throw new Error(`Production batch '${params.batchId}' not found.`);

    if (batch.isImmutable || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new Error(`Cannot issue raw materials: Batch '${batch.batchNumber}' is in status '${batch.status}'.`);
    }

    if (params.quantityKg <= 0) {
      throw new Error("Input quantity must be greater than zero kg.");
    }

    const mill = this.getMill(batch.millId);
    const sourceWarehouseId = params.sourceWarehouseId || mill?.rawMaterialWarehouseId;
    if (!sourceWarehouseId) {
      throw new Error("Source warehouse is required for raw material issue.");
    }

    // Deduct stock from V4 Warehouse at current Moving Average Cost
    const deduction = v4Manager.deductStock({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: sourceWarehouseId,
      productId: params.productId,
      batchId: params.stockBatchId || null,
      quantity: params.quantityKg,
      movementType: "SALES_DISPATCH", // Stock outbound for production consumption
      sourceDocumentType: "PRODUCTION_BATCH_INPUT",
      sourceDocumentId: batch.id,
      sourceDocumentNumber: batch.batchNumber,
      createdBy: params.createdBy,
      notes: `Issued ${params.quantityKg} kg for batch ${batch.batchNumber}`,
    });

    const effectiveUnitCost = params.unitCost !== undefined && params.unitCost > 0 ? params.unitCost : deduction.unitCost;
    const effectiveTotalCost = Number((params.quantityKg * effectiveUnitCost).toFixed(4));

    // Accounting Entry:
    // DR: 1460 Mill Work-in-Progress (Asset)
    // CR: 1400 Inventory (Asset)
    const wipAccount = store.resolveAccount(params.businessId, null, "1460");
    const inventoryAccount = store.resolveAccount(params.businessId, null, "1400");

    const activePeriod =
      store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) ||
      store.accountingPeriods.find((p) => p.status === "open") ||
      store.accountingPeriods[0];

    if (!activePeriod || activePeriod.status !== "open") {
      throw new Error("No open accounting period found for this business.");
    }

    const journalEntry = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId ?? null,
      entryDate: new Date(),
      periodId: activePeriod.id,
      currency: "BDT",
      description: `Raw Material Issue: ${params.quantityKg} kg to Production Batch ${batch.batchNumber}`,
      lines: [
        {
          accountId: wipAccount.id,
          debit: effectiveTotalCost,
          credit: 0,
          description: `DR 1460 Mill WIP - ${params.quantityKg} kg raw material for batch ${batch.batchNumber}`,
        },
        {
          accountId: inventoryAccount.id,
          debit: 0,
          credit: effectiveTotalCost,
          description: `CR 1400 Inventory - warehouse raw material dispatch`,
        },
      ],
      actorId: params.createdBy || "mill-operator",
      actorName: params.createdBy || "mill-operator",
    });

    const inputNumber = `INP-${Date.now().toString().slice(-6)}`;
    const inputRecord: BatchInputRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      batchId: batch.id,
      inputNumber,
      inputType: params.inputType || "RAW_MATERIAL",
      productId: params.productId,
      sourceWarehouseId,
      stockBatchId: params.stockBatchId || null,
      stockMovementId: deduction.movement.id,
      journalEntryId: journalEntry.id,
      quantityKg: Number(params.quantityKg),
      moisturePercentage: params.moisturePercentage !== undefined ? Number(params.moisturePercentage) : 0,
      unitCost: effectiveUnitCost,
      totalCost: effectiveTotalCost,
      issuedAt: new Date(),
      isImmutable: true,
      createdBy: params.createdBy,
      createdAt: new Date(),
    };

    this.batchInputs.push(inputRecord);

    // Update Batch Aggregates
    batch.totalRawMaterialInputKg = Number((batch.totalRawMaterialInputKg + inputRecord.quantityKg).toFixed(4));
    batch.rawMaterialCost = Number((batch.rawMaterialCost + inputRecord.totalCost).toFixed(4));
    if (batch.status === "DRAFT") {
      batch.status = "ISSUED";
    }
    batch.updatedAt = new Date();

    return { input: inputRecord, batch, journalEntry };
  }

  // ============================================================================
  // 6. ADDITIONAL COSTS (Labour, Electricity, Packaging Bags, Fuel, Maintenance)
  // ============================================================================

  public addCost(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    batchId: string;
    costType: BatchCostType;
    description: string;
    amount: number;
    creditAccountId?: string | null;
    productionLineId?: string | null;
    incurredDate?: Date | string;
    createdBy: string;
  }): { cost: BatchAdditionalCostRecord; batch: ProductionBatchRecord; journalEntry: JournalEntryRecord } {
    const batch = this.getBatch(params.batchId);
    if (!batch) throw new Error(`Production batch '${params.batchId}' not found.`);

    if (batch.isImmutable || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new Error(`Cannot add cost: Batch '${batch.batchNumber}' is already ${batch.status}.`);
    }

    if (params.amount <= 0) {
      throw new Error("Cost amount must be greater than zero.");
    }

    const amount = Number(params.amount);
    const wipAccount = store.resolveAccount(params.businessId, null, "1460");

    // Resolve credit account based on cost type if not specified:
    // DIRECT_LABOUR -> 1110 Cash or 2100 AP
    // ELECTRICITY -> 2100 Accounts Payable (Utility)
    // PACKAGING_BAGS -> 1400 Inventory
    let effectiveCreditAccountId = params.creditAccountId;
    if (!effectiveCreditAccountId) {
      if (params.costType === "PACKAGING_BAGS") {
        effectiveCreditAccountId = store.resolveAccount(params.businessId, null, "1400").id;
      } else if (params.costType === "ELECTRICITY" || params.costType === "MACHINE_MAINTENANCE") {
        effectiveCreditAccountId = store.resolveAccount(params.businessId, null, "2100").id;
      } else {
        effectiveCreditAccountId = store.resolveAccount(params.businessId, null, "1110").id;
      }
    }

    const activePeriod =
      store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) ||
      store.accountingPeriods.find((p) => p.status === "open") ||
      store.accountingPeriods[0];

    if (!activePeriod || activePeriod.status !== "open") {
      throw new Error("No open accounting period found for this business.");
    }

    const journalEntry = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId ?? null,
      entryDate: params.incurredDate ? new Date(params.incurredDate) : new Date(),
      periodId: activePeriod.id,
      currency: "BDT",
      description: `Production Cost (${params.costType}): ৳${amount} for Batch ${batch.batchNumber}`,
      lines: [
        {
          accountId: wipAccount.id,
          debit: amount,
          credit: 0,
          description: `DR 1460 Mill WIP - ${params.costType}: ${params.description}`,
        },
        {
          accountId: effectiveCreditAccountId,
          debit: 0,
          credit: amount,
          description: `CR Offset account for ${params.costType}`,
        },
      ],
      actorId: params.createdBy || "mill-operator",
      actorName: params.createdBy || "mill-operator",
    });

    const costRecord: BatchAdditionalCostRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      batchId: batch.id,
      costType: params.costType,
      description: params.description.trim(),
      amount,
      debitAccountId: wipAccount.id,
      creditAccountId: effectiveCreditAccountId,
      journalEntryId: journalEntry.id,
      productionLineId: params.productionLineId || null,
      incurredDate: params.incurredDate ? new Date(params.incurredDate) : new Date(),
      isImmutable: true,
      createdBy: params.createdBy,
      createdAt: new Date(),
    };

    this.batchAdditionalCosts.push(costRecord);

    batch.additionalCost = Number((batch.additionalCost + amount).toFixed(4));
    batch.updatedAt = new Date();

    return { cost: costRecord, batch, journalEntry };
  }

  // ============================================================================
  // 7. BY-PRODUCTS RECEIPT (DR 1400 Inventory / CR 1460 Mill WIP @ NRV)
  // ============================================================================

  public recordByproducts(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    batchId: string;
    byproductType: BatchByproductType;
    productId: string;
    destinationWarehouseId?: string | null;
    quantityKg: number;
    nrvSource?: NrvSource;
    unitPricePerKg?: number;
    usageIntent?: string;
    createdBy: string;
  }): { byproduct: BatchByproductRecord; batch: ProductionBatchRecord; journalEntry: JournalEntryRecord } {
    const batch = this.getBatch(params.batchId);
    if (!batch) throw new Error(`Production batch '${params.batchId}' not found.`);

    if (batch.isImmutable || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new Error(`Cannot record byproducts: Batch '${batch.batchNumber}' is already ${batch.status}.`);
    }

    if (params.quantityKg <= 0) {
      throw new Error("Byproduct quantity must be greater than zero kg.");
    }

    const mill = this.getMill(batch.millId);
    const destinationWarehouseId = params.destinationWarehouseId || mill?.byproductWarehouseId || mill?.finishedGoodsWarehouseId;
    if (!destinationWarehouseId) {
      throw new Error("Destination warehouse is required for byproduct receipt.");
    }

    // Determine NRV Unit Price
    const nrvSource = params.nrvSource || mill?.defaultNrvSource || "MARKET_PRICE";
    let effectiveUnitPrice = 0;

    const prod = store.products.find((p) => p.id === params.productId);
    if (params.unitPricePerKg !== undefined && params.unitPricePerKg >= 0) {
      effectiveUnitPrice = Number(params.unitPricePerKg);
    } else if (nrvSource === "ZERO_VALUE") {
      effectiveUnitPrice = 0;
    } else if (prod) {
      effectiveUnitPrice = prod.sellingPrice || prod.standardPrice || prod.standardCost || 0;
    }

    const totalCreditValue = Number((params.quantityKg * effectiveUnitPrice).toFixed(4));

    // Create V4 Stock Batch for By-product
    const stockBatchNumber = `BYP-${batch.batchNumber}-${Date.now().toString().slice(-4)}`;
    const stockBatch: any = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      productId: params.productId,
      batchNumber: stockBatchNumber,
      supplierLotNumber: batch.batchNumber,
      manufactureDate: new Date(),
      expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      status: "ACTIVE",
      metadata: {
        batchId: batch.id,
        byproductType: params.byproductType,
        nrvSource,
      },
      createdAt: new Date(),
    };
    v4Manager.stockBatches.push(stockBatch);

    // Receive into V4 Warehouse Inventory
    const receipt = v4Manager.receiveStock({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: destinationWarehouseId,
      productId: params.productId,
      batchId: stockBatch.id,
      quantity: params.quantityKg,
      unitCost: effectiveUnitPrice,
      movementType: "PURCHASE_RECEIPT",
      sourceDocumentType: "PRODUCTION_BYPRODUCT",
      sourceDocumentId: batch.id,
      sourceDocumentNumber: batch.batchNumber,
      createdBy: params.createdBy,
      notes: `By-product (${params.byproductType}) from batch ${batch.batchNumber} @ NRV ৳${effectiveUnitPrice}/kg`,
    });

    // Accounting Entry:
    // DR: 1400 Inventory - Byproducts (Asset)
    // CR: 1460 Mill Work-in-Progress (Asset) -> Reduces cost of main product!
    const inventoryAccount = store.resolveAccount(params.businessId, null, "1400");
    const wipAccount = store.resolveAccount(params.businessId, null, "1460");

    const activePeriod =
      store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) ||
      store.accountingPeriods.find((p) => p.status === "open") ||
      store.accountingPeriods[0];

    if (!activePeriod || activePeriod.status !== "open") {
      throw new Error("No open accounting period found for this business.");
    }

    const journalEntry = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId ?? null,
      entryDate: new Date(),
      periodId: activePeriod.id,
      currency: "BDT",
      description: `By-Product Credit: ${params.quantityKg} kg ${params.byproductType} @ ৳${effectiveUnitPrice}/kg for Batch ${batch.batchNumber}`,
      lines: [
        {
          accountId: inventoryAccount.id,
          debit: totalCreditValue,
          credit: 0,
          description: `DR 1400 Inventory - Byproduct (${params.byproductType}) receipt`,
        },
        {
          accountId: wipAccount.id,
          debit: 0,
          credit: totalCreditValue,
          description: `CR 1460 Mill WIP - NRV credit reduction for batch ${batch.batchNumber}`,
        },
      ],
      actorId: params.createdBy || "mill-operator",
      actorName: params.createdBy || "mill-operator",
    });

    const byproductNumber = `BYP-${Date.now().toString().slice(-6)}`;
    const byproductRecord: BatchByproductRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      batchId: batch.id,
      byproductNumber,
      byproductType: params.byproductType,
      productId: params.productId,
      destinationWarehouseId,
      stockBatchId: stockBatch.id,
      stockMovementId: receipt.movement.id,
      journalEntryId: journalEntry.id,
      quantityKg: Number(params.quantityKg),
      nrvSource,
      unitPricePerKg: effectiveUnitPrice,
      totalCreditValue,
      usageIntent: params.usageIntent || "COMMERCIAL_SALE",
      isImmutable: true,
      createdBy: params.createdBy,
      createdAt: new Date(),
    };

    this.batchByproducts.push(byproductRecord);

    batch.totalByproductsKg = Number((batch.totalByproductsKg + byproductRecord.quantityKg).toFixed(4));
    batch.byproductCredit = Number((batch.byproductCredit + totalCreditValue).toFixed(4));
    batch.updatedAt = new Date();

    return { byproduct: byproductRecord, batch, journalEntry };
  }

  // ============================================================================
  // 8. WASTAGE & NORMAL / ABNORMAL LOSS AUTO-CLASSIFICATION
  // ============================================================================

  public recordWastage(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    batchId: string;
    wastageType: WastageType;
    quantityKg: number;
    notes?: string | null;
    createdBy: string;
  }): { wastage: BatchWastageRecord; batch: ProductionBatchRecord; journalEntry?: JournalEntryRecord } {
    const batch = this.getBatch(params.batchId);
    if (!batch) throw new Error(`Production batch '${params.batchId}' not found.`);

    if (batch.isImmutable || batch.status === "COMPLETED" || batch.status === "CANCELLED") {
      throw new Error(`Cannot record wastage: Batch '${batch.batchNumber}' is already ${batch.status}.`);
    }

    if (params.quantityKg <= 0) {
      throw new Error("Wastage quantity must be greater than zero kg.");
    }

    const mill = this.getMill(batch.millId);
    const totalInput = batch.totalRawMaterialInputKg;
    if (totalInput <= 0) {
      throw new Error("Cannot record wastage on a batch with no raw material input.");
    }

    // Normal Loss Threshold Lookup
    const thresholdPercent = mill
      ? this.getThreshold(batch.businessId, mill.millType, null)
      : 5.0;

    const maxNormalKg = Number(((totalInput * thresholdPercent) / 100).toFixed(4));
    const currentNormalKg = batch.totalNormalLossKg;
    const incomingKg = Number(params.quantityKg);

    // Classification
    let normalPortionKg = 0;
    let abnormalPortionKg = 0;

    const remainingNormalCapacity = Math.max(0, maxNormalKg - currentNormalKg);
    if (incomingKg <= remainingNormalCapacity) {
      normalPortionKg = incomingKg;
      abnormalPortionKg = 0;
    } else {
      normalPortionKg = remainingNormalCapacity;
      abnormalPortionKg = Number((incomingKg - remainingNormalCapacity).toFixed(4));
    }

    const isNormalLoss = abnormalPortionKg === 0;

    let abnormalLossExpense = 0;
    let journalEntry: JournalEntryRecord | undefined = undefined;

    // If there is abnormal loss, calculate its cost and expense to 5110
    if (abnormalPortionKg > 0) {
      const avgRawCostPerKg = batch.totalRawMaterialInputKg > 0 ? batch.rawMaterialCost / batch.totalRawMaterialInputKg : 0;
      abnormalLossExpense = Number((abnormalPortionKg * avgRawCostPerKg).toFixed(4));

      // Accounting Entry for Abnormal Loss:
      // DR: 5110 Inventory Shrinkage & Spoilage Loss (Expense)
      // CR: 1460 Mill Work-in-Progress (Asset)
      const expenseAccount = store.resolveAccount(params.businessId, null, "5110");
      const wipAccount = store.resolveAccount(params.businessId, null, "1460");

      const activePeriod =
        store.accountingPeriods.find(
          (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
        ) ||
        store.accountingPeriods.find((p) => p.status === "open") ||
        store.accountingPeriods[0];

      if (!activePeriod || activePeriod.status !== "open") {
        throw new Error("No open accounting period found for this business.");
      }

      journalEntry = store.postJournalEntry({
        organizationId: params.organizationId,
        businessId: params.businessId,
        branchId: params.branchId ?? null,
        entryDate: new Date(),
        periodId: activePeriod.id,
        currency: "BDT",
        description: `Abnormal Production Loss: ${abnormalPortionKg} kg exceeding ${thresholdPercent}% threshold for Batch ${batch.batchNumber}`,
        lines: [
          {
            accountId: expenseAccount.id,
            debit: abnormalLossExpense,
            credit: 0,
            description: `DR 5110 Loss - ${abnormalPortionKg} kg abnormal production loss`,
          },
          {
            accountId: wipAccount.id,
            debit: 0,
            credit: abnormalLossExpense,
            description: `CR 1460 Mill WIP - abnormal loss removed from WIP`,
          },
        ],
        actorId: params.createdBy || "mill-operator",
        actorName: params.createdBy || "mill-operator",
      });
    }

    const wastageRecord: BatchWastageRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      batchId: batch.id,
      wastageType: params.wastageType,
      quantityKg: incomingKg,
      isNormalLoss,
      abnormalLossExpense,
      expenseAccountId: abnormalLossExpense > 0 ? store.resolveAccount(params.businessId, null, "5110").id : null,
      journalEntryId: journalEntry?.id || null,
      notes: params.notes || null,
      isImmutable: true,
      createdBy: params.createdBy,
      createdAt: new Date(),
    };

    this.batchWastages.push(wastageRecord);

    batch.totalWastageKg = Number((batch.totalWastageKg + incomingKg).toFixed(4));
    batch.totalNormalLossKg = Number((batch.totalNormalLossKg + normalPortionKg).toFixed(4));
    batch.totalAbnormalLossKg = Number((batch.totalAbnormalLossKg + abnormalPortionKg).toFixed(4));
    batch.abnormalLossExpense = Number((batch.abnormalLossExpense + abnormalLossExpense).toFixed(4));
    batch.updatedAt = new Date();

    return { wastage: wastageRecord, batch, journalEntry };
  }

  // ============================================================================
  // 9. BATCH COMPLETION & WIP BALANCING
  // ============================================================================

  public completeBatch(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    batchId: string;
    outputs: Array<{
      productId: string;
      outputType?: BatchOutputType;
      quantityKg: number;
      bagCount?: number;
      bagSizeKg?: number;
      qualityGrade?: ProductQualityGrade;
      destinationWarehouseId?: string | null;
    }>;
    notes?: string | null;
    createdBy: string;
  }): { batch: ProductionBatchRecord; outputs: BatchOutputRecord[]; journalEntry: JournalEntryRecord; costSheet: BatchCostSheet } {
    const batch = this.getBatch(params.batchId);
    if (!batch) throw new Error(`Production batch '${params.batchId}' not found.`);

    if (batch.isImmutable || batch.status === "COMPLETED") {
      throw new Error(`Production batch '${batch.batchNumber}' is already completed.`);
    }
    if (batch.status === "CANCELLED") {
      throw new Error(`Cannot complete cancelled batch '${batch.batchNumber}'.`);
    }

    if (!params.outputs || params.outputs.length === 0) {
      throw new Error("Batch completion requires at least one finished goods output record.");
    }

    const totalOutputKg = params.outputs.reduce((sum, o) => sum + Number(o.quantityKg), 0);
    if (totalOutputKg <= 0) {
      throw new Error("Total finished goods output quantity must be greater than zero kg.");
    }

    const mill = this.getMill(batch.millId);

    // Mass Balance Calculations
    batch.totalFinishedGoodsKg = totalOutputKg;
    const totalInput = batch.totalRawMaterialInputKg;
    if (totalInput > 0) {
      batch.yieldPercentage = Number(((totalOutputKg / totalInput) * 100).toFixed(4));
      batch.lossPercentage = Number(((batch.totalWastageKg / totalInput) * 100).toFixed(4));
    }

    // Cost Ledger Calculations:
    // Net Finished Goods Cost = Raw Material Cost + Additional Costs - Byproduct Credit - Abnormal Loss Expense
    const grossCost = batch.rawMaterialCost + batch.additionalCost;
    const netCost = Math.max(0, Number((grossCost - batch.byproductCredit - batch.abnormalLossExpense).toFixed(4)));
    const unitCostPerKg = totalOutputKg > 0 ? Number((netCost / totalOutputKg).toFixed(4)) : 0;

    batch.netFinishedGoodsCost = netCost;
    batch.costPerKgFinishedGoods = unitCostPerKg;

    // Create Outputs & Receive into V4 Warehouse Inventory
    const outputRecords: BatchOutputRecord[] = [];
    let allocatedTotal = 0;

    params.outputs.forEach((out, idx) => {
      const isLast = idx === params.outputs.length - 1;
      const outQty = Number(out.quantityKg);
      const allocatedLineCost = isLast
        ? Number((netCost - allocatedTotal).toFixed(4))
        : Number(((outQty / totalOutputKg) * netCost).toFixed(4));
      allocatedTotal += allocatedLineCost;

      const destinationWarehouseId = out.destinationWarehouseId || mill?.finishedGoodsWarehouseId;
      if (!destinationWarehouseId) {
        throw new Error("Destination warehouse is required for finished goods receipt.");
      }

      // Create V4 Stock Batch
      const stockBatchNumber = `BAT-${batch.batchNumber}-${(idx + 1).toString().padStart(2, "0")}`;
      const stockBatch: any = {
        id: crypto.randomUUID(),
        organizationId: params.organizationId,
        businessId: params.businessId,
        productId: out.productId,
        batchNumber: stockBatchNumber,
        supplierLotNumber: batch.batchNumber,
        manufactureDate: new Date(),
        expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
        status: "ACTIVE",
        metadata: {
          productionBatchId: batch.id,
          qualityGrade: out.qualityGrade || "GRADE_A",
          bagCount: out.bagCount || 0,
          bagSizeKg: out.bagSizeKg || 50,
        },
        createdAt: new Date(),
      };
      v4Manager.stockBatches.push(stockBatch);

      // Receive into V4 Stock
      const receipt = v4Manager.receiveStock({
        organizationId: params.organizationId,
        businessId: params.businessId,
        branchId: params.branchId,
        warehouseId: destinationWarehouseId,
        productId: out.productId,
        batchId: stockBatch.id,
        quantity: outQty,
        unitCost: unitCostPerKg,
        movementType: "PURCHASE_RECEIPT",
        sourceDocumentType: "PRODUCTION_OUTPUT",
        sourceDocumentId: batch.id,
        sourceDocumentNumber: batch.batchNumber,
        createdBy: params.createdBy,
        notes: `Production output for batch ${batch.batchNumber} (Grade: ${out.qualityGrade || "GRADE_A"})`,
      });

      const outputRecord: BatchOutputRecord = {
        id: crypto.randomUUID(),
        organizationId: params.organizationId,
        businessId: params.businessId,
        branchId: params.branchId,
        batchId: batch.id,
        outputNumber: `OUT-${batch.batchNumber}-${idx + 1}`,
        outputType: out.outputType || "MAIN_FINISHED_GOODS",
        productId: out.productId,
        destinationWarehouseId,
        stockBatchId: stockBatch.id,
        stockMovementId: receipt.movement.id,
        quantityKg: outQty,
        bagCount: out.bagCount || 0,
        bagSizeKg: out.bagSizeKg !== undefined ? Number(out.bagSizeKg) : 50.0,
        qualityGrade: out.qualityGrade || "GRADE_A",
        allocatedCost: allocatedLineCost,
        unitCostPerKg: outQty > 0 ? Number((allocatedLineCost / outQty).toFixed(4)) : 0,
        isImmutable: true,
        createdBy: params.createdBy,
        createdAt: new Date(),
      };

      this.batchOutputs.push(outputRecord);
      outputRecords.push(outputRecord);
    });

    // Batch Completion Journal Entry:
    // DR: 1400 Inventory (Finished Goods Asset)
    // CR: 1460 Mill Work-in-Progress (Asset) -> Clears out WIP completely to 0!
    const inventoryAccount = store.resolveAccount(params.businessId, null, "1400");
    const wipAccount = store.resolveAccount(params.businessId, null, "1460");

    const activePeriod =
      store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) ||
      store.accountingPeriods.find((p) => p.status === "open") ||
      store.accountingPeriods[0];

    if (!activePeriod || activePeriod.status !== "open") {
      throw new Error("No open accounting period found for this business.");
    }

    const completionJournal = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId ?? null,
      entryDate: new Date(),
      periodId: activePeriod.id,
      currency: "BDT",
      description: `Production Batch Completion: ${totalOutputKg} kg finished goods for Batch ${batch.batchNumber}`,
      lines: [
        {
          accountId: inventoryAccount.id,
          debit: netCost,
          credit: 0,
          description: `DR 1400 Finished Goods Inventory - ${totalOutputKg} kg @ ৳${unitCostPerKg}/kg`,
        },
        {
          accountId: wipAccount.id,
          debit: 0,
          credit: netCost,
          description: `CR 1460 Mill WIP - complete clearance of batch ${batch.batchNumber}`,
        },
      ],
      actorId: params.createdBy || "mill-operator",
      actorName: params.createdBy || "mill-operator",
    });

    batch.completionJournalEntryId = completionJournal.id;
    batch.status = "COMPLETED";
    batch.currentStage = "COMPLETED";
    batch.completionDate = new Date();
    batch.isImmutable = true;
    batch.updatedAt = new Date();

    // WIP Balance Verification:
    // Total Debits to 1460 for this batch = rawMaterialCost + additionalCost
    // Total Credits to 1460 for this batch = byproductCredit + abnormalLossExpense + netFinishedGoodsCost
    // Debits - Credits must be exactly 0!
    const totalWipDebits = batch.rawMaterialCost + batch.additionalCost;
    const totalWipCredits = batch.byproductCredit + batch.abnormalLossExpense + batch.netFinishedGoodsCost;
    const wipVariance = Number((totalWipDebits - totalWipCredits).toFixed(4));
    if (Math.abs(wipVariance) > 0.01) {
      throw new Error(`CRITICAL WIP RECONCILIATION FAILURE: Batch ${batch.batchNumber} has non-zero WIP balance variance: ৳${wipVariance}`);
    }

    store.recordAuditLog({
      action: "PRODUCTION_BATCH_COMPLETED",
      entityType: "PRODUCTION_BATCH",
      entityId: batch.id,
      reason: `Completed batch '${batch.batchNumber}': Produced ${totalOutputKg} kg @ ৳${unitCostPerKg}/kg. WIP balance reconciled to 0.`,
      organizationId: batch.organizationId,
      businessId: batch.businessId,
      branchId: batch.branchId,
      actorId: params.createdBy,
    });

    const costSheet = this.getCostSheet(batch.id);

    return { batch, outputs: outputRecords, journalEntry: completionJournal, costSheet };
  }

  // ============================================================================
  // 10. COST SHEET & YIELD ANALYSIS
  // ============================================================================

  public getCostSheet(batchId: string): BatchCostSheet {
    const batch = this.getBatch(batchId);
    if (!batch) throw new Error(`Production batch '${batchId}' not found.`);

    const mill = this.getMill(batch.millId);
    const inputs = this.batchInputs.filter((i) => i.batchId === batch.id);
    const costs = this.batchAdditionalCosts.filter((c) => c.batchId === batch.id);
    const outputs = this.batchOutputs.filter((o) => o.batchId === batch.id);
    const byproducts = this.batchByproducts.filter((b) => b.batchId === batch.id);
    const wastage = this.batchWastages.filter((w) => w.batchId === batch.id);

    const directLabour = costs
      .filter((c) => c.costType === "DIRECT_LABOUR")
      .reduce((s, c) => s + c.amount, 0);
    const electricity = costs
      .filter((c) => c.costType === "ELECTRICITY")
      .reduce((s, c) => s + c.amount, 0);
    const packagingBags = costs
      .filter((c) => c.costType === "PACKAGING_BAGS")
      .reduce((s, c) => s + c.amount, 0);
    const processingOverhead = costs
      .filter((c) => c.costType === "PROCESSING_OVERHEAD")
      .reduce((s, c) => s + c.amount, 0);
    const dryingFuel = costs
      .filter((c) => c.costType === "DRYING_FUEL")
      .reduce((s, c) => s + c.amount, 0);
    const machineMaintenance = costs
      .filter((c) => c.costType === "MACHINE_MAINTENANCE")
      .reduce((s, c) => s + c.amount, 0);
    const transportInward = costs
      .filter((c) => c.costType === "TRANSPORT_INWARD")
      .reduce((s, c) => s + c.amount, 0);
    const otherCost = costs
      .filter((c) => c.costType === "OTHER")
      .reduce((s, c) => s + c.amount, 0);

    const totalAdditionalCost = costs.reduce((s, c) => s + c.amount, 0);
    const grossCost = batch.rawMaterialCost + totalAdditionalCost;

    const totalByproductCredit = byproducts.reduce((s, b) => s + b.totalCreditValue, 0);
    const abnormalLossDeduction = batch.abnormalLossExpense;
    const netCost = batch.netFinishedGoodsCost > 0
      ? batch.netFinishedGoodsCost
      : Math.max(0, grossCost - totalByproductCredit - abnormalLossDeduction);

    const totalOutputKg = batch.totalFinishedGoodsKg > 0
      ? batch.totalFinishedGoodsKg
      : outputs.reduce((s, o) => s + o.quantityKg, 0);

    const unitCost = totalOutputKg > 0 ? Number((netCost / totalOutputKg).toFixed(4)) : 0;

    const totalWasteKg = batch.totalWastageKg > 0
      ? batch.totalWastageKg
      : wastage.reduce((s, w) => s + w.quantityKg, 0);

    const totalByproductsKg = batch.totalByproductsKg > 0
      ? batch.totalByproductsKg
      : byproducts.reduce((s, b) => s + b.quantityKg, 0);

    const accountedKg = totalOutputKg + totalByproductsKg + totalWasteKg;
    const unaccountedKg = Number((batch.totalRawMaterialInputKg - accountedKg).toFixed(4));

    // Calculate WIP ending balance (0 if completed)
    const wipDebits = batch.rawMaterialCost + totalAdditionalCost;
    const wipCredits = totalByproductCredit + abnormalLossDeduction + (batch.status === "COMPLETED" ? netCost : 0);
    const wipEndingBalance = Number((wipDebits - wipCredits).toFixed(4));

    return {
      batchId: batch.id,
      batchNumber: batch.batchNumber,
      millName: mill?.name || "Unknown Mill",
      millType: mill?.millType || "AUTO_RICE_MILL",
      status: batch.status,
      currentStage: batch.currentStage,
      startDate: batch.startDate,
      completionDate: batch.completionDate,

      massBalance: {
        totalInputKg: batch.totalRawMaterialInputKg,
        totalFinishedGoodsKg: totalOutputKg,
        totalByproductsKg,
        totalWastageKg: totalWasteKg,
        totalNormalLossKg: batch.totalNormalLossKg,
        totalAbnormalLossKg: batch.totalAbnormalLossKg,
        unaccountedKg,
        yieldPercentage: batch.yieldPercentage,
        lossPercentage: batch.lossPercentage,
      },

      costSummary: {
        rawMaterialCost: batch.rawMaterialCost,
        additionalCosts: {
          directLabour,
          electricity,
          packagingBags,
          processingOverhead,
          dryingFuel,
          machineMaintenance,
          transportInward,
          other: otherCost,
          totalAdditionalCost,
        },
        grossProductionCost: grossCost,
        byproductCredits: {
          totalCredit: totalByproductCredit,
          items: byproducts.map((b) => ({
            byproductType: b.byproductType,
            quantityKg: b.quantityKg,
            unitPricePerKg: b.unitPricePerKg,
            creditValue: b.totalCreditValue,
          })),
        },
        abnormalLossDeduction,
        netFinishedGoodsCost: netCost,
        costPerKgFinishedGoods: unitCost,
        wipAccountCode: "1460",
        wipAccountEndingBalance: wipEndingBalance,
      },

      inputs,
      additionalCosts: costs,
      outputs,
      byproducts,
      wastage,

      summary: {
        totalInputKg: batch.totalRawMaterialInputKg,
        totalFinishedGoodsKg: totalOutputKg,
        totalByproductsKg,
        totalWastageKg: totalWasteKg,
        totalNormalLossKg: batch.totalNormalLossKg,
        totalAbnormalLossKg: batch.totalAbnormalLossKg,
        unaccountedKg,
        yieldPercentage: batch.yieldPercentage,
        lossPercentage: batch.lossPercentage,
      },
      financialSummary: {
        rawMaterialCost: batch.rawMaterialCost,
        totalAdditionalCost,
        byproductCredit: totalByproductCredit,
        abnormalLossExpense: abnormalLossDeduction,
        netFinishedGoodsCost: netCost,
        costPerKgFinishedGoods: unitCost,
        grossProductionCost: grossCost,
        wipAccountCode: "1460",
        wipAccountEndingBalance: wipEndingBalance,
      },
    };
  }
}

export const millManager = new V7EnterpriseMillManager();
