export type MillType =
  | "AUTO_RICE_MILL"
  | "SEMI_AUTO_RICE_MILL"
  | "FLOUR_MILL"
  | "FEED_MILL"
  | "CORN_MILL"
  | "GENERAL_PROCESSING";

export type MillStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE";

export type ProductionLineStatus =
  | "OPERATIONAL"
  | "IDLE"
  | "MAINTENANCE"
  | "DECOMMISSIONED";

export type ProductionStage =
  // Rice Mill Stages
  | "PRE_CLEANING"
  | "SOAKING_PARBOILING"
  | "DRYING"
  | "HUSKING"
  | "SEPARATION"
  | "POLISHING_SORTING"
  // Flour Mill Stages
  | "CLEANING_DESTONING"
  | "TEMPERING_CONDITIONING"
  | "BREAK_ROLLING"
  | "REDUCTION_SIEVING"
  // Feed / Corn Mill Stages
  | "HAMMER_MILLING"
  | "BATCH_MIXING"
  | "PELLETING_COOLING"
  // Universal Stages
  | "PACKAGING"
  | "COMPLETED";

export type BatchStatus =
  | "DRAFT"
  | "ISSUED"
  | "IN_PROCESS"
  | "COMPLETED"
  | "CANCELLED";

export type BatchInputType =
  | "RAW_MATERIAL"
  | "PACKAGING_MATERIAL"
  | "PROCESSING_AID"
  | "ADDITIVE"
  | "OTHER";

export type BatchCostType =
  | "DIRECT_LABOUR"
  | "ELECTRICITY"
  | "PROCESSING_OVERHEAD"
  | "PACKAGING_BAGS"
  | "DRYING_FUEL"
  | "MACHINE_MAINTENANCE"
  | "TRANSPORT_INWARD"
  | "OTHER";

export type BatchOutputType =
  | "MAIN_FINISHED_GOODS"
  | "SECONDARY_FINISHED_GOODS"
  | "REJECT_GRAIN";

export type ProductQualityGrade =
  | "GRADE_A"
  | "GRADE_B"
  | "GRADE_C"
  | "STANDARD"
  | "PREMIUM"
  | "REJECT";

export type BatchByproductType =
  | "BRAN"
  | "HUSK"
  | "BROKEN_GRAIN"
  | "POWDER"
  | "OIL_CAKE"
  | "CHAFF"
  | "OTHER";

export type WastageType =
  | "MOISTURE_EVAPORATION"
  | "DUST_CHAFF"
  | "HULL_LOSS"
  | "SPILLAGE"
  | "FOREIGN_MATTER"
  | "GRINDING_LOSS"
  | "OTHER";

export type NrvSource =
  | "MARKET_PRICE"
  | "STANDARD_RATE"
  | "ZERO_VALUE"
  | "MANUAL_OVERRIDE";

export interface MillRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  code: string;
  name: string;
  millType: MillType;
  status: MillStatus;
  rawMaterialWarehouseId: string;
  finishedGoodsWarehouseId: string;
  byproductWarehouseId?: string | null;
  capacityTonsPerDay: number;
  defaultNormalLossPercent: number;
  defaultNrvSource: NrvSource;
  notes?: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductionLineRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  millId: string;
  code: string;
  name: string;
  stage: ProductionStage;
  status: ProductionLineStatus;
  hourlyPowerRatingKw: number;
  hourlyLabourCost: number;
  capacityKgPerHour: number;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductionBatchRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  millId: string;
  productionLineId?: string | null;
  batchNumber: string;
  status: BatchStatus;
  currentStage: ProductionStage;
  startDate: Date;
  completionDate?: Date | null;
  wipAccountId: string;

  // Mass Balance (KG)
  totalRawMaterialInputKg: number;
  totalFinishedGoodsKg: number;
  totalByproductsKg: number;
  totalWastageKg: number;
  totalNormalLossKg: number;
  totalAbnormalLossKg: number;
  yieldPercentage: number;
  lossPercentage: number;

  // Cost Ledger (BDT)
  rawMaterialCost: number;
  additionalCost: number;
  byproductCredit: number;
  abnormalLossExpense: number;
  netFinishedGoodsCost: number;
  costPerKgFinishedGoods: number;

  completionJournalEntryId?: string | null;
  isImmutable: boolean;
  notes?: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BatchInputRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  batchId: string;
  inputNumber: string;
  inputType: BatchInputType;
  productId: string;
  sourceWarehouseId: string;
  stockBatchId?: string | null;
  stockMovementId?: string | null;
  journalEntryId?: string | null;
  quantityKg: number;
  moisturePercentage?: number;
  unitCost: number;
  totalCost: number;
  issuedAt: Date;
  isImmutable: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface BatchAdditionalCostRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  batchId: string;
  costType: BatchCostType;
  description: string;
  amount: number;
  debitAccountId: string;
  creditAccountId: string;
  journalEntryId?: string | null;
  productionLineId?: string | null;
  incurredDate: Date;
  isImmutable: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface BatchOutputRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  batchId: string;
  outputNumber: string;
  outputType: BatchOutputType;
  productId: string;
  destinationWarehouseId: string;
  stockBatchId?: string | null;
  stockMovementId?: string | null;
  quantityKg: number;
  bagCount?: number;
  bagSizeKg?: number;
  qualityGrade: ProductQualityGrade;
  allocatedCost: number;
  unitCostPerKg: number;
  isImmutable: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface BatchByproductRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  batchId: string;
  byproductNumber: string;
  byproductType: BatchByproductType;
  productId: string;
  destinationWarehouseId: string;
  stockBatchId?: string | null;
  stockMovementId?: string | null;
  journalEntryId?: string | null;
  quantityKg: number;
  nrvSource: NrvSource;
  unitPricePerKg: number;
  totalCreditValue: number;
  usageIntent: string;
  isImmutable: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface BatchWastageRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  batchId: string;
  wastageType: WastageType;
  quantityKg: number;
  isNormalLoss: boolean;
  abnormalLossExpense: number;
  expenseAccountId?: string | null;
  journalEntryId?: string | null;
  notes?: string | null;
  isImmutable: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface NormalLossThresholdRecord {
  id: string;
  organizationId: string;
  businessId: string;
  millType: MillType;
  productId?: string | null;
  maxNormalLossPercent: number;
  description?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface BatchCostSheet {
  batchId: string;
  batchNumber: string;
  millName: string;
  millType: MillType;
  status: BatchStatus;
  currentStage: ProductionStage;
  startDate: Date;
  completionDate?: Date | null;

  // Mass Balance Summary (KG)
  massBalance: {
    totalInputKg: number;
    totalFinishedGoodsKg: number;
    totalByproductsKg: number;
    totalWastageKg: number;
    totalNormalLossKg: number;
    totalAbnormalLossKg: number;
    unaccountedKg: number;
    yieldPercentage: number;
    lossPercentage: number;
  };

  // Cost Summary (BDT)
  costSummary: {
    rawMaterialCost: number;
    additionalCosts: {
      directLabour: number;
      electricity: number;
      packagingBags: number;
      processingOverhead: number;
      dryingFuel: number;
      machineMaintenance: number;
      transportInward: number;
      other: number;
      totalAdditionalCost: number;
    };
    grossProductionCost: number;
    byproductCredits: {
      totalCredit: number;
      items: Array<{
        byproductType: BatchByproductType;
        quantityKg: number;
        unitPricePerKg: number;
        creditValue: number;
      }>;
    };
    abnormalLossDeduction: number;
    netFinishedGoodsCost: number;
    costPerKgFinishedGoods: number;
    wipAccountCode: string;
    wipAccountEndingBalance: number;
  };

  // Line items
  inputs: BatchInputRecord[];
  additionalCosts: BatchAdditionalCostRecord[];
  outputs: BatchOutputRecord[];
  byproducts: BatchByproductRecord[];
  wastage: BatchWastageRecord[];

  // Convenience Aliases
  summary?: any;
  financialSummary?: any;
}
