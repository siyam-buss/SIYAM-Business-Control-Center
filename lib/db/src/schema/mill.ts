import {
  pgTable,
  varchar,
  numeric,
  timestamp,
  boolean,
  integer,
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

// ============================================================================
// V7 MILL / PRODUCTION ENUMS (12 ENUMS)
// ============================================================================

export const millTypeEnum = pgEnum("mill_type", [
  "AUTO_RICE_MILL",
  "SEMI_AUTO_RICE_MILL",
  "FLOUR_MILL",
  "FEED_MILL",
  "CORN_MILL",
  "GENERAL_PROCESSING",
]);

export const millStatusEnum = pgEnum("mill_status", [
  "ACTIVE",
  "INACTIVE",
  "MAINTENANCE",
]);

export const productionLineStatusEnum = pgEnum("production_line_status", [
  "OPERATIONAL",
  "IDLE",
  "MAINTENANCE",
  "DECOMMISSIONED",
]);

export const productionStageEnum = pgEnum("production_stage", [
  // Rice Mill Stages
  "PRE_CLEANING",
  "SOAKING_PARBOILING",
  "DRYING",
  "HUSKING",
  "SEPARATION",
  "POLISHING_SORTING",
  // Flour Mill Stages
  "CLEANING_DESTONING",
  "TEMPERING_CONDITIONING",
  "BREAK_ROLLING",
  "REDUCTION_SIEVING",
  // Feed / Corn Mill Stages
  "HAMMER_MILLING",
  "BATCH_MIXING",
  "PELLETING_COOLING",
  // Universal Stages
  "PACKAGING",
  "COMPLETED",
]);

export const batchStatusEnum = pgEnum("batch_status", [
  "DRAFT",
  "ISSUED",
  "IN_PROCESS",
  "COMPLETED",
  "CANCELLED",
]);

export const batchInputTypeEnum = pgEnum("batch_input_type", [
  "RAW_MATERIAL",
  "PACKAGING_MATERIAL",
  "PROCESSING_AID",
  "ADDITIVE",
  "OTHER",
]);

export const batchCostTypeEnum = pgEnum("batch_cost_type", [
  "DIRECT_LABOUR",
  "ELECTRICITY",
  "PROCESSING_OVERHEAD",
  "PACKAGING_BAGS",
  "DRYING_FUEL",
  "MACHINE_MAINTENANCE",
  "TRANSPORT_INWARD",
  "OTHER",
]);

export const batchOutputTypeEnum = pgEnum("batch_output_type", [
  "MAIN_FINISHED_GOODS",
  "SECONDARY_FINISHED_GOODS",
  "REJECT_GRAIN",
]);

export const productQualityGradeEnum = pgEnum("product_quality_grade", [
  "GRADE_A",
  "GRADE_B",
  "GRADE_C",
  "STANDARD",
  "PREMIUM",
  "REJECT",
]);

export const batchByproductTypeEnum = pgEnum("batch_byproduct_type", [
  "BRAN",
  "HUSK",
  "BROKEN_GRAIN",
  "POWDER",
  "OIL_CAKE",
  "CHAFF",
  "OTHER",
]);

export const wastageTypeEnum = pgEnum("wastage_type", [
  "MOISTURE_EVAPORATION",
  "DUST_CHAFF",
  "HULL_LOSS",
  "SPILLAGE",
  "FOREIGN_MATTER",
  "GRINDING_LOSS",
  "OTHER",
]);

export const nrvSourceEnum = pgEnum("nrv_source", [
  "MARKET_PRICE",
  "STANDARD_RATE",
  "ZERO_VALUE",
  "MANUAL_OVERRIDE",
]);

// ============================================================================
// V7 MILL / PRODUCTION TABLES (9 TABLES)
// ============================================================================

// 1. MILLS TABLE (প্রক্রিয়াজাতকরণ মিল / কারখানা)
export const millsTable = pgTable(
  "mills",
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
    millType: millTypeEnum("mill_type").notNull().default("AUTO_RICE_MILL"),
    status: millStatusEnum("status").notNull().default("ACTIVE"),
    rawMaterialWarehouseId: varchar("raw_material_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    finishedGoodsWarehouseId: varchar("finished_goods_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    byproductWarehouseId: varchar("byproduct_warehouse_id", { length: 64 })
      .references(() => warehousesTable.id, { onDelete: "set null" }),
    capacityTonsPerDay: numeric("capacity_tons_per_day", { precision: 12, scale: 4 }).notNull().default("50.0000"),
    defaultNormalLossPercent: numeric("default_normal_loss_percent", { precision: 6, scale: 2 }).notNull().default("5.00"),
    defaultNrvSource: nrvSourceEnum("default_nrv_source").notNull().default("MARKET_PRICE"),
    notes: text("notes"),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_mill_business_code").on(table.businessId, table.code),
    index("idx_mill_business_branch").on(table.businessId, table.branchId),
    check("chk_mill_capacity_non_negative", sql`${table.capacityTonsPerDay} >= 0`),
  ]
);

// 2. PRODUCTION LINES TABLE (মেশিন / উৎপাদন লাইন)
export const productionLinesTable = pgTable(
  "production_lines",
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
    millId: varchar("mill_id", { length: 64 })
      .notNull()
      .references(() => millsTable.id, { onDelete: "restrict" }),
    code: varchar("code", { length: 64 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    stage: productionStageEnum("stage").notNull(),
    status: productionLineStatusEnum("status").notNull().default("OPERATIONAL"),
    hourlyPowerRatingKw: numeric("hourly_power_rating_kw", { precision: 10, scale: 2 }).notNull().default("0"),
    hourlyLabourCost: numeric("hourly_labour_cost", { precision: 14, scale: 4 }).notNull().default("0"),
    capacityKgPerHour: numeric("capacity_kg_per_hour", { precision: 12, scale: 4 }).notNull().default("0"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_line_mill_code").on(table.millId, table.code),
    index("idx_line_mill").on(table.millId),
  ]
);

// 3. PRODUCTION BATCHES TABLE (উৎপাদন ব্যাচ)
export const productionBatchesTable = pgTable(
  "production_batches",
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
    millId: varchar("mill_id", { length: 64 })
      .notNull()
      .references(() => millsTable.id, { onDelete: "restrict" }),
    productionLineId: varchar("production_line_id", { length: 64 })
      .references(() => productionLinesTable.id, { onDelete: "set null" }),
    batchNumber: varchar("batch_number", { length: 64 }).notNull(),
    status: batchStatusEnum("status").notNull().default("DRAFT"),
    currentStage: productionStageEnum("current_stage").notNull().default("PRE_CLEANING"),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    completionDate: timestamp("completion_date", { withTimezone: true }),
    wipAccountId: varchar("wip_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    
    // Weight Accounting (KG)
    totalRawMaterialInputKg: numeric("total_raw_material_input_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    totalFinishedGoodsKg: numeric("total_finished_goods_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    totalByproductsKg: numeric("total_byproducts_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    totalWastageKg: numeric("total_wastage_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    totalNormalLossKg: numeric("total_normal_loss_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    totalAbnormalLossKg: numeric("total_abnormal_loss_kg", { precision: 18, scale: 4 }).notNull().default("0"),
    yieldPercentage: numeric("yield_percentage", { precision: 8, scale: 4 }).notNull().default("0"),
    lossPercentage: numeric("loss_percentage", { precision: 8, scale: 4 }).notNull().default("0"),

    // Financial Accounting (BDT)
    rawMaterialCost: numeric("raw_material_cost", { precision: 18, scale: 4 }).notNull().default("0"),
    additionalCost: numeric("additional_cost", { precision: 18, scale: 4 }).notNull().default("0"),
    byproductCredit: numeric("byproduct_credit", { precision: 18, scale: 4 }).notNull().default("0"),
    abnormalLossExpense: numeric("abnormal_loss_expense", { precision: 18, scale: 4 }).notNull().default("0"),
    netFinishedGoodsCost: numeric("net_finished_goods_cost", { precision: 18, scale: 4 }).notNull().default("0"),
    costPerKgFinishedGoods: numeric("cost_per_kg_finished_goods", { precision: 18, scale: 4 }).notNull().default("0"),

    completionJournalEntryId: varchar("completion_journal_entry_id", { length: 64 })
      .references(() => journalEntriesTable.id, { onDelete: "set null" }),
    isImmutable: boolean("is_immutable").notNull().default(false),
    notes: text("notes"),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_batch_business_number").on(table.businessId, table.batchNumber),
    index("idx_batch_mill").on(table.millId),
    index("idx_batch_status").on(table.businessId, table.status),
  ]
);

// 4. BATCH INPUTS TABLE (কাঁচামাল ও উপকরণ সরবরাহ)
export const batchInputsTable = pgTable(
  "batch_inputs",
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
    batchId: varchar("batch_id", { length: 64 })
      .notNull()
      .references(() => productionBatchesTable.id, { onDelete: "restrict" }),
    inputNumber: varchar("input_number", { length: 64 }).notNull(),
    inputType: batchInputTypeEnum("input_type").notNull().default("RAW_MATERIAL"),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    sourceWarehouseId: varchar("source_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    stockBatchId: varchar("stock_batch_id", { length: 64 })
      .references(() => stockBatchesTable.id, { onDelete: "set null" }),
    stockMovementId: varchar("stock_movement_id", { length: 64 })
      .references(() => stockMovementsTable.id, { onDelete: "set null" }),
    journalEntryId: varchar("journal_entry_id", { length: 64 })
      .references(() => journalEntriesTable.id, { onDelete: "set null" }),
    quantityKg: numeric("quantity_kg", { precision: 18, scale: 4 }).notNull(),
    moisturePercentage: numeric("moisture_percentage", { precision: 6, scale: 2 }).default("0"),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    totalCost: numeric("total_cost", { precision: 18, scale: 4 }).notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    isImmutable: boolean("is_immutable").notNull().default(false),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_batch_input_number").on(table.batchId, table.inputNumber),
    index("idx_batch_input_batch").on(table.batchId),
    check("chk_batch_input_qty_positive", sql`${table.quantityKg} > 0`),
    check("chk_batch_input_cost_positive", sql`${table.totalCost} >= 0`),
  ]
);

// 5. BATCH ADDITIONAL COSTS TABLE (উৎপাদন ব্যয় / শ্রম / বিদ্যুৎ / প্যাকিং)
export const batchAdditionalCostsTable = pgTable(
  "batch_additional_costs",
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
    batchId: varchar("batch_id", { length: 64 })
      .notNull()
      .references(() => productionBatchesTable.id, { onDelete: "restrict" }),
    costType: batchCostTypeEnum("cost_type").notNull(),
    description: text("description").notNull(),
    amount: numeric("amount", { precision: 18, scale: 4 }).notNull(),
    debitAccountId: varchar("debit_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    creditAccountId: varchar("credit_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    journalEntryId: varchar("journal_entry_id", { length: 64 })
      .references(() => journalEntriesTable.id, { onDelete: "set null" }),
    productionLineId: varchar("production_line_id", { length: 64 })
      .references(() => productionLinesTable.id, { onDelete: "set null" }),
    incurredDate: timestamp("incurred_date", { withTimezone: true }).notNull().defaultNow(),
    isImmutable: boolean("is_immutable").notNull().default(false),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_batch_cost_batch").on(table.batchId),
    check("chk_batch_cost_amount_positive", sql`${table.amount} > 0`),
  ]
);

// 6. BATCH OUTPUTS TABLE (উৎপাদিত প্রধান পণ্য / চাল / আটা)
export const batchOutputsTable = pgTable(
  "batch_outputs",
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
    batchId: varchar("batch_id", { length: 64 })
      .notNull()
      .references(() => productionBatchesTable.id, { onDelete: "restrict" }),
    outputNumber: varchar("output_number", { length: 64 }).notNull(),
    outputType: batchOutputTypeEnum("output_type").notNull().default("MAIN_FINISHED_GOODS"),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    destinationWarehouseId: varchar("destination_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    stockBatchId: varchar("stock_batch_id", { length: 64 })
      .references(() => stockBatchesTable.id, { onDelete: "set null" }),
    stockMovementId: varchar("stock_movement_id", { length: 64 })
      .references(() => stockMovementsTable.id, { onDelete: "set null" }),
    quantityKg: numeric("quantity_kg", { precision: 18, scale: 4 }).notNull(),
    bagCount: integer("bag_count").default(0),
    bagSizeKg: numeric("bag_size_kg", { precision: 10, scale: 2 }).default("50.00"),
    qualityGrade: productQualityGradeEnum("quality_grade").notNull().default("GRADE_A"),
    allocatedCost: numeric("allocated_cost", { precision: 18, scale: 4 }).notNull(),
    unitCostPerKg: numeric("unit_cost_per_kg", { precision: 18, scale: 4 }).notNull(),
    isImmutable: boolean("is_immutable").notNull().default(false),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_batch_output_number").on(table.batchId, table.outputNumber),
    index("idx_batch_output_batch").on(table.batchId),
    check("chk_batch_output_qty_positive", sql`${table.quantityKg} > 0`),
    check("chk_batch_output_cost_positive", sql`${table.allocatedCost} >= 0`),
  ]
);

// 7. BATCH BYPRODUCTS TABLE (উপজাত পণ্য / কুঁড়া / তুষ)
export const batchByproductsTable = pgTable(
  "batch_byproducts",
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
    batchId: varchar("batch_id", { length: 64 })
      .notNull()
      .references(() => productionBatchesTable.id, { onDelete: "restrict" }),
    byproductNumber: varchar("byproduct_number", { length: 64 }).notNull(),
    byproductType: batchByproductTypeEnum("byproduct_type").notNull(),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    destinationWarehouseId: varchar("destination_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    stockBatchId: varchar("stock_batch_id", { length: 64 })
      .references(() => stockBatchesTable.id, { onDelete: "set null" }),
    stockMovementId: varchar("stock_movement_id", { length: 64 })
      .references(() => stockMovementsTable.id, { onDelete: "set null" }),
    journalEntryId: varchar("journal_entry_id", { length: 64 })
      .references(() => journalEntriesTable.id, { onDelete: "set null" }),
    quantityKg: numeric("quantity_kg", { precision: 18, scale: 4 }).notNull(),
    nrvSource: nrvSourceEnum("nrv_source").notNull().default("MARKET_PRICE"),
    unitPricePerKg: numeric("unit_price_per_kg", { precision: 18, scale: 4 }).notNull(),
    totalCreditValue: numeric("total_credit_value", { precision: 18, scale: 4 }).notNull(),
    usageIntent: varchar("usage_intent", { length: 64 }).notNull().default("COMMERCIAL_SALE"),
    isImmutable: boolean("is_immutable").notNull().default(false),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_batch_byproduct_number").on(table.batchId, table.byproductNumber),
    index("idx_batch_byproduct_batch").on(table.batchId),
    check("chk_batch_byproduct_qty_positive", sql`${table.quantityKg} > 0`),
    check("chk_batch_byproduct_credit_non_negative", sql`${table.totalCreditValue} >= 0`),
  ]
);

// 8. BATCH WASTAGE TABLE (প্রক্রিয়াজাতকরণ অপচয় ও ক্ষয়ক্ষতি)
export const batchWastageTable = pgTable(
  "batch_wastage",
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
    batchId: varchar("batch_id", { length: 64 })
      .notNull()
      .references(() => productionBatchesTable.id, { onDelete: "restrict" }),
    wastageType: wastageTypeEnum("wastage_type").notNull(),
    quantityKg: numeric("quantity_kg", { precision: 18, scale: 4 }).notNull(),
    isNormalLoss: boolean("is_normal_loss").notNull().default(true),
    abnormalLossExpense: numeric("abnormal_loss_expense", { precision: 18, scale: 4 }).notNull().default("0"),
    expenseAccountId: varchar("expense_account_id", { length: 64 })
      .references(() => accountsTable.id, { onDelete: "set null" }),
    journalEntryId: varchar("journal_entry_id", { length: 64 })
      .references(() => journalEntriesTable.id, { onDelete: "set null" }),
    notes: text("notes"),
    isImmutable: boolean("is_immutable").notNull().default(false),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_batch_wastage_batch").on(table.batchId),
    check("chk_batch_wastage_qty_positive", sql`${table.quantityKg} > 0`),
  ]
);

// 9. NORMAL LOSS THRESHOLDS TABLE (স্বাভাবিক অপচয় সীমা কনফিগারেশন)
export const normalLossThresholdsTable = pgTable(
  "normal_loss_thresholds",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    millType: millTypeEnum("mill_type").notNull(),
    productId: varchar("product_id", { length: 64 })
      .references(() => productsTable.id, { onDelete: "set null" }),
    maxNormalLossPercent: numeric("max_normal_loss_percent", { precision: 6, scale: 2 }).notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_loss_threshold_mill_product").on(table.businessId, table.millType, table.productId),
    check("chk_threshold_percent_valid", sql`${table.maxNormalLossPercent} >= 0 AND ${table.maxNormalLossPercent} <= 100`),
  ]
);

// Export Type Inferences
export type MillRecord = typeof millsTable.$inferSelect;
export type InsertMill = typeof millsTable.$inferInsert;
export type ProductionLineRecord = typeof productionLinesTable.$inferSelect;
export type InsertProductionLine = typeof productionLinesTable.$inferInsert;
export type ProductionBatchRecord = typeof productionBatchesTable.$inferSelect;
export type InsertProductionBatch = typeof productionBatchesTable.$inferInsert;
export type BatchInputRecord = typeof batchInputsTable.$inferSelect;
export type InsertBatchInput = typeof batchInputsTable.$inferInsert;
export type BatchAdditionalCostRecord = typeof batchAdditionalCostsTable.$inferSelect;
export type InsertBatchAdditionalCost = typeof batchAdditionalCostsTable.$inferInsert;
export type BatchOutputRecord = typeof batchOutputsTable.$inferSelect;
export type InsertBatchOutput = typeof batchOutputsTable.$inferInsert;
export type BatchByproductRecord = typeof batchByproductsTable.$inferSelect;
export type InsertBatchByproduct = typeof batchByproductsTable.$inferInsert;
export type BatchWastageRecord = typeof batchWastageTable.$inferSelect;
export type InsertBatchWastage = typeof batchWastageTable.$inferInsert;
export type NormalLossThresholdRecord = typeof normalLossThresholdsTable.$inferSelect;
export type InsertNormalLossThreshold = typeof normalLossThresholdsTable.$inferInsert;
