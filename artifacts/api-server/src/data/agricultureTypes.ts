export type FarmOwnershipType = "OWNED" | "LEASED" | "SHARECROPPING";
export type FarmStatus = "ACTIVE" | "FALLOW" | "INACTIVE";

export type PlotSoilType =
  | "CLAY"
  | "LOAMY"
  | "SANDY"
  | "SILTY"
  | "CLAY_LOAM"
  | "SANDY_LOAM"
  | "ALLUVIAL";

export type PlotIrrigationType =
  | "DEEP_TUBEWELL"
  | "SHALLOW_TUBEWELL"
  | "CANAL_RIVER"
  | "DRIP"
  | "SPRINKLER"
  | "RAIN_FED";

export type PlotStatus = "AVAILABLE" | "CULTIVATING" | "FALLOW" | "PREPARATION";

export type CropCategory =
  | "TUBER"
  | "VEGETABLE"
  | "FRUIT_VEGETABLE"
  | "LEAFY_GREENS"
  | "SPICE"
  | "GRAIN"
  | "PULSE"
  | "OILSEED";

export type CropSeason = "RABI" | "KHARIF_1" | "KHARIF_2" | "YEAR_ROUND";

export type CropCycleStatus = "PLANNED" | "ACTIVE" | "HARVESTING" | "COMPLETED" | "ABANDONED";

export type CropInputType =
  | "SEEDS"
  | "FERTILIZER"
  | "PESTICIDE"
  | "IRRIGATION"
  | "LABOUR"
  | "LAND_PREPARATION"
  | "TRANSPORT"
  | "FUEL_MACHINERY"
  | "OTHER";

export type CropInputSettlement =
  | "INVENTORY_ISSUE"
  | "CASH"
  | "BANK"
  | "ACCOUNTS_PAYABLE"
  | "ACCRUED_LABOUR";

export type HarvestQualityGrade = "GRADE_A" | "GRADE_B" | "GRADE_C" | "REJECT";

export type HarvestStatus = "DRAFT" | "POSTED" | "CANCELLED";

export interface FarmRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  code: string;
  name: string;
  location: string;
  gpsCoordinates?: { lat: number; lng: number } | null;
  totalArea: number;
  areaUnit: string;
  ownershipType: FarmOwnershipType;
  leaseStartDate?: Date | null;
  leaseEndDate?: Date | null;
  leaseAnnualCost?: number;
  ownerLessorName?: string | null;
  ownerLessorContact?: string | null;
  status: FarmStatus;
  notes?: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface FarmPlotRecord {
  id: string;
  organizationId: string;
  businessId: string;
  farmId: string;
  code: string;
  name: string;
  area: number;
  areaUnit: string;
  soilType: PlotSoilType;
  irrigationType: PlotIrrigationType;
  phLevel?: number | null;
  status: PlotStatus;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CropTypeRecord {
  id: string;
  organizationId: string;
  businessId: string;
  code: string;
  name: string;
  category: CropCategory;
  variety: string;
  defaultMaturityDays: number;
  standardYieldPerDecimalKg?: number | null;
  productId?: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CropCycleRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  cycleNumber: string;
  cropTypeId: string;
  farmId: string;
  plotId: string;
  season: CropSeason;
  plantingDate: Date;
  expectedHarvestDate: Date;
  actualHarvestStartDate?: Date | null;
  actualHarvestEndDate?: Date | null;
  status: CropCycleStatus;
  plantedArea: number;
  areaUnit: string;
  targetYieldQuantityKg: number;
  actualYieldQuantityKg: number;
  totalAccumulatedCost: number;
  totalCostTransferred: number;
  costPerKg: number;
  wipAccountId: string;
  defaultWarehouseId?: string | null;
  closedAt?: Date | null;
  closedBy?: string | null;
  notes?: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CropInputRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  cropCycleId: string;
  inputNumber: string;
  inputType: CropInputType;
  applicationDate: Date;
  productId?: string | null;
  warehouseId?: string | null;
  batchId?: string | null;
  stockMovementId?: string | null;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  settlementType: CropInputSettlement;
  creditAccountId: string;
  journalEntryId?: string | null;
  vendorId?: string | null;
  labourHeadcount?: number | null;
  description: string;
  isImmutable: boolean;
  createdBy: string;
  createdAt: Date;
}

export interface CropHarvestRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  cropCycleId: string;
  harvestNumber: string;
  harvestDate: Date;
  quantityHarvestedKg: number;
  wasteQuantityKg: number;
  netYieldQuantityKg: number;
  qualityGrade: HarvestQualityGrade;
  destinationWarehouseId: string;
  stockBatchId?: string | null;
  stockMovementId?: string | null;
  costTransferred: number;
  unitCostPerKg: number;
  journalEntryId?: string | null;
  status: HarvestStatus;
  isImmutable: boolean;
  notes?: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CostBreakdownCategory {
  inputType: CropInputType;
  totalCost: number;
  percentage: number;
  itemsCount: number;
}

export interface CropCycleCostBreakdown {
  cycle: CropCycleRecord;
  totalAccumulatedCost: number;
  totalCostTransferred: number;
  remainingWipBalance: number;
  netYieldQuantityKg: number;
  costPerKg: number;
  breakdownByCategory: CostBreakdownCategory[];
  inputs: CropInputRecord[];
  harvests: CropHarvestRecord[];
}

export interface YieldAnalysisItem {
  cycleId: string;
  cycleNumber: string;
  cropTypeId: string;
  cropName: string;
  variety: string;
  season: CropSeason;
  farmName: string;
  plotName: string;
  plantedArea: number;
  areaUnit: string;
  targetYieldKg: number;
  actualYieldKg: number;
  yieldVarianceKg: number;
  yieldPerformancePct: number;
  totalCost: number;
  costPerKg: number;
  costPerDecimal: number;
  status: CropCycleStatus;
}

export interface PlotUtilizationItem {
  plotId: string;
  plotCode: string;
  plotName: string;
  farmId: string;
  farmName: string;
  totalArea: number;
  areaUnit: string;
  soilType: PlotSoilType;
  irrigationType: PlotIrrigationType;
  status: PlotStatus;
  activeCycle?: {
    cycleId: string;
    cycleNumber: string;
    cropName: string;
    plantedArea: number;
    plantingDate: Date;
    expectedHarvestDate: Date;
  } | null;
  utilizationRatePct: number;
}
