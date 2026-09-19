import {
  pgTable,
  varchar,
  numeric,
  timestamp,
  boolean,
  integer,
  jsonb,
  text,
  pgEnum,
  uniqueIndex,
  index,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";
import { warehousesTable } from "./warehouses";
import { productsTable } from "./catalog";
import { accountsTable, journalEntriesTable } from "./accounting";
import { stockBatchesTable, stockMovementsTable } from "./inventory";
import { suppliersTable } from "./parties";

// Enums
export const farmOwnershipTypeEnum = pgEnum("farm_ownership_type", [
  "OWNED",
  "LEASED",
  "SHARECROPPING",
]);

export const farmStatusEnum = pgEnum("farm_status", [
  "ACTIVE",
  "FALLOW",
  "INACTIVE",
]);

export const plotSoilTypeEnum = pgEnum("plot_soil_type", [
  "CLAY",
  "LOAMY",
  "SANDY",
  "SILTY",
  "CLAY_LOAM",
  "SANDY_LOAM",
  "ALLUVIAL",
]);

export const plotIrrigationTypeEnum = pgEnum("plot_irrigation_type", [
  "DEEP_TUBEWELL",
  "SHALLOW_TUBEWELL",
  "CANAL_RIVER",
  "DRIP",
  "SPRINKLER",
  "RAIN_FED",
]);

export const plotStatusEnum = pgEnum("plot_status", [
  "AVAILABLE",
  "CULTIVATING",
  "FALLOW",
  "PREPARATION",
]);

export const cropCategoryEnum = pgEnum("crop_category", [
  "TUBER",
  "VEGETABLE",
  "FRUIT_VEGETABLE",
  "LEAFY_GREENS",
  "SPICE",
  "GRAIN",
  "PULSE",
  "OILSEED",
]);

export const cropSeasonEnum = pgEnum("crop_season", [
  "RABI",
  "KHARIF_1",
  "KHARIF_2",
  "YEAR_ROUND",
]);

export const cropCycleStatusEnum = pgEnum("crop_cycle_status", [
  "PLANNED",
  "ACTIVE",
  "HARVESTING",
  "COMPLETED",
  "ABANDONED",
]);

export const cropInputTypeEnum = pgEnum("crop_input_type", [
  "SEEDS",
  "FERTILIZER",
  "PESTICIDE",
  "IRRIGATION",
  "LABOUR",
  "LAND_PREPARATION",
  "TRANSPORT",
  "FUEL_MACHINERY",
  "OTHER",
]);

export const cropInputSettlementEnum = pgEnum("crop_input_settlement", [
  "INVENTORY_ISSUE",
  "CASH",
  "BANK",
  "ACCOUNTS_PAYABLE",
  "ACCRUED_LABOUR",
]);

export const harvestQualityGradeEnum = pgEnum("harvest_quality_grade", [
  "GRADE_A",
  "GRADE_B",
  "GRADE_C",
  "REJECT",
]);

export const harvestStatusEnum = pgEnum("harvest_status", [
  "DRAFT",
  "POSTED",
  "CANCELLED",
]);

// 1. FARMS TABLE (জমি / খামার)
export const farmsTable = pgTable(
  "farms",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    branchId: varchar("branch_id", { length: 64 })
      .notNull()
      .references(() => branchesTable.id, { onDelete: "restrict" }),
    code: varchar("code", { length: 64 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    location: varchar("location", { length: 255 }).notNull(),
    gpsCoordinates: jsonb("gps_coordinates"),
    totalArea: numeric("total_area", { precision: 14, scale: 4 }).notNull(),
    areaUnit: varchar("area_unit", { length: 32 }).notNull().default("DECIMAL"),
    ownershipType: farmOwnershipTypeEnum("ownership_type").notNull().default("OWNED"),
    leaseStartDate: timestamp("lease_start_date", { withTimezone: true }),
    leaseEndDate: timestamp("lease_end_date", { withTimezone: true }),
    leaseAnnualCost: numeric("lease_annual_cost", { precision: 18, scale: 4 }).default("0"),
    ownerLessorName: varchar("owner_lessor_name", { length: 255 }),
    ownerLessorContact: varchar("owner_lessor_contact", { length: 64 }),
    status: farmStatusEnum("status").notNull().default("ACTIVE"),
    notes: text("notes"),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_farm_business_code").on(table.businessId, table.code),
    index("idx_farm_business_branch").on(table.businessId, table.branchId),
  ]
);

// 2. FARM PLOTS TABLE (প্লট)
export const farmPlotsTable = pgTable(
  "farm_plots",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    farmId: varchar("farm_id", { length: 64 })
      .notNull()
      .references(() => farmsTable.id, { onDelete: "restrict" }),
    code: varchar("code", { length: 64 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    area: numeric("area", { precision: 14, scale: 4 }).notNull(),
    areaUnit: varchar("area_unit", { length: 32 }).notNull().default("DECIMAL"),
    soilType: plotSoilTypeEnum("soil_type").notNull().default("LOAMY"),
    irrigationType: plotIrrigationTypeEnum("irrigation_type").notNull().default("SHALLOW_TUBEWELL"),
    phLevel: numeric("ph_level", { precision: 4, scale: 2 }),
    status: plotStatusEnum("status").notNull().default("AVAILABLE"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_plot_farm_code").on(table.farmId, table.code),
    index("idx_plot_farm").on(table.farmId),
    check("chk_plot_area_positive", sql`${table.area} > 0`),
  ]
);

// 3. CROP TYPES TABLE (জাত ও প্রজাতি)
export const cropTypesTable = pgTable(
  "crop_types",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    code: varchar("code", { length: 64 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    category: cropCategoryEnum("category").notNull(),
    variety: varchar("variety", { length: 128 }).notNull(),
    defaultMaturityDays: integer("default_maturity_days").notNull().default(90),
    standardYieldPerDecimalKg: numeric("std_yield_per_decimal_kg", { precision: 14, scale: 4 }),
    productId: varchar("product_id", { length: 64 }).references(() => productsTable.id, { onDelete: "set null" }),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_crop_type_business_code").on(table.businessId, table.code),
    index("idx_crop_type_business").on(table.businessId),
  ]
);

// 4. CROP CYCLES TABLE (ফসল চক্র)
export const cropCyclesTable = pgTable(
  "crop_cycles",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    branchId: varchar("branch_id", { length: 64 })
      .notNull()
      .references(() => branchesTable.id, { onDelete: "restrict" }),
    cycleNumber: varchar("cycle_number", { length: 64 }).notNull(),
    cropTypeId: varchar("crop_type_id", { length: 64 })
      .notNull()
      .references(() => cropTypesTable.id, { onDelete: "restrict" }),
    farmId: varchar("farm_id", { length: 64 })
      .notNull()
      .references(() => farmsTable.id, { onDelete: "restrict" }),
    plotId: varchar("plot_id", { length: 64 })
      .notNull()
      .references(() => farmPlotsTable.id, { onDelete: "restrict" }),
    season: cropSeasonEnum("season").notNull(),
    plantingDate: timestamp("planting_date", { withTimezone: true }).notNull(),
    expectedHarvestDate: timestamp("expected_harvest_date", { withTimezone: true }).notNull(),
    actualHarvestStartDate: timestamp("actual_harvest_start_date", { withTimezone: true }),
    actualHarvestEndDate: timestamp("actual_harvest_end_date", { withTimezone: true }),
    status: cropCycleStatusEnum("status").notNull().default("PLANNED"),
    plantedArea: numeric("planted_area", { precision: 14, scale: 4 }).notNull(),
    areaUnit: varchar("area_unit", { length: 32 }).notNull().default("DECIMAL"),
    targetYieldQuantityKg: numeric("target_yield_qty_kg", { precision: 18, scale: 4 }).notNull(),
    actualYieldQuantityKg: numeric("actual_yield_qty_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    totalAccumulatedCost: numeric("total_accumulated_cost", { precision: 18, scale: 4 }).notNull().default("0"),
    totalCostTransferred: numeric("total_cost_transferred", { precision: 18, scale: 4 }).notNull().default("0"),
    costPerKg: numeric("cost_per_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    wipAccountId: varchar("wip_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    defaultWarehouseId: varchar("default_warehouse_id", { length: 64 })
      .references(() => warehousesTable.id, { onDelete: "set null" }),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    closedBy: varchar("closed_by", { length: 64 }),
    notes: text("notes"),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_crop_cycle_business_number").on(table.businessId, table.cycleNumber),
    index("idx_crop_cycle_status").on(table.businessId, table.status),
    index("idx_crop_cycle_plot").on(table.plotId),
  ]
);

// 5. CROP INPUTS TABLE (উপকরণ ও ব্যয়)
export const cropInputsTable = pgTable(
  "crop_inputs",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    branchId: varchar("branch_id", { length: 64 })
      .notNull()
      .references(() => branchesTable.id, { onDelete: "restrict" }),
    cropCycleId: varchar("crop_cycle_id", { length: 64 })
      .notNull()
      .references(() => cropCyclesTable.id, { onDelete: "restrict" }),
    inputNumber: varchar("input_number", { length: 64 }).notNull(),
    inputType: cropInputTypeEnum("input_type").notNull(),
    applicationDate: timestamp("application_date", { withTimezone: true }).notNull(),
    productId: varchar("product_id", { length: 64 }).references(() => productsTable.id, { onDelete: "set null" }),
    warehouseId: varchar("warehouse_id", { length: 64 }).references(() => warehousesTable.id, { onDelete: "set null" }),
    batchId: varchar("batch_id", { length: 64 }).references(() => stockBatchesTable.id, { onDelete: "set null" }),
    stockMovementId: varchar("stock_movement_id", { length: 64 }).references(() => stockMovementsTable.id, { onDelete: "set null" }),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull().default("1"),
    unit: varchar("unit", { length: 32 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    totalCost: numeric("total_cost", { precision: 18, scale: 4 }).notNull(),
    settlementType: cropInputSettlementEnum("settlement_type").notNull(),
    creditAccountId: varchar("credit_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    vendorId: varchar("vendor_id", { length: 64 }).references(() => suppliersTable.id, { onDelete: "set null" }),
    labourHeadcount: integer("labour_headcount"),
    description: text("description").notNull(),
    isImmutable: boolean("is_immutable").notNull().default(false),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_crop_input_number").on(table.businessId, table.inputNumber),
    index("idx_crop_input_cycle").on(table.cropCycleId),
    check("chk_input_cost_positive", sql`${table.totalCost} >= 0`),
  ]
);

// 6. CROP HARVESTS TABLE (ফসল তোলা ও ইনভেন্টরি প্রাপ্তি)
export const cropHarvestsTable = pgTable(
  "crop_harvests",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    branchId: varchar("branch_id", { length: 64 })
      .notNull()
      .references(() => branchesTable.id, { onDelete: "restrict" }),
    cropCycleId: varchar("crop_cycle_id", { length: 64 })
      .notNull()
      .references(() => cropCyclesTable.id, { onDelete: "restrict" }),
    harvestNumber: varchar("harvest_number", { length: 64 }).notNull(),
    harvestDate: timestamp("harvest_date", { withTimezone: true }).notNull(),
    quantityHarvestedKg: numeric("qty_harvested_kg", { precision: 18, scale: 4 }).notNull(),
    wasteQuantityKg: numeric("waste_qty_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    netYieldQuantityKg: numeric("net_yield_qty_kg", { precision: 18, scale: 4 }).notNull(),
    qualityGrade: harvestQualityGradeEnum("quality_grade").notNull().default("GRADE_A"),
    destinationWarehouseId: varchar("destination_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    stockBatchId: varchar("stock_batch_id", { length: 64 }).references(() => stockBatchesTable.id, { onDelete: "set null" }),
    stockMovementId: varchar("stock_movement_id", { length: 64 }).references(() => stockMovementsTable.id, { onDelete: "set null" }),
    costTransferred: numeric("cost_transferred", { precision: 18, scale: 4 }).notNull(),
    unitCostPerKg: numeric("unit_cost_per_kg", { precision: 18, scale: 4 }).notNull(),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    status: harvestStatusEnum("status").notNull().default("DRAFT"),
    isImmutable: boolean("is_immutable").notNull().default(false),
    notes: text("notes"),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_harvest_business_number").on(table.businessId, table.harvestNumber),
    index("idx_harvest_cycle").on(table.cropCycleId),
    check("chk_harvest_net_positive", sql`${table.netYieldQuantityKg} > 0`),
  ]
);

export type FarmRecord = typeof farmsTable.$inferSelect;
export type InsertFarm = typeof farmsTable.$inferInsert;
export type FarmPlotRecord = typeof farmPlotsTable.$inferSelect;
export type InsertFarmPlot = typeof farmPlotsTable.$inferInsert;
export type CropTypeRecord = typeof cropTypesTable.$inferSelect;
export type InsertCropType = typeof cropTypesTable.$inferInsert;
export type CropCycleRecord = typeof cropCyclesTable.$inferSelect;
export type InsertCropCycle = typeof cropCyclesTable.$inferInsert;
export type CropInputRecord = typeof cropInputsTable.$inferSelect;
export type InsertCropInput = typeof cropInputsTable.$inferInsert;
export type CropHarvestRecord = typeof cropHarvestsTable.$inferSelect;
export type InsertCropHarvest = typeof cropHarvestsTable.$inferInsert;
