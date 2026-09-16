import {
  pgTable,
  varchar,
  timestamp,
  text,
  boolean,
  numeric,
  integer,
  pgEnum,
  uniqueIndex,
  index,
  check,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";
import { warehousesTable } from "./warehouses";
import { accountingPeriodsTable, journalEntriesTable } from "./accounting";
import { productsTable, productVariantsTable, productUnitsTable } from "./catalog";
import { approvalRequestsTable } from "./approvals";

// Enums
export const stockMovementTypeEnum = pgEnum("stock_movement_type", [
  "PURCHASE_RECEIPT",
  "PURCHASE_RETURN",
  "SALES_DISPATCH",
  "SALES_RETURN",
  "TRANSFER_OUT",
  "TRANSFER_IN",
  "ADJUSTMENT_UP",
  "ADJUSTMENT_DOWN",
  "OPENING_BALANCE",
]);

export const stockTransferStatusEnum = pgEnum("stock_transfer_status", [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "DISPATCHED",
  "PARTIALLY_RECEIVED",
  "RECEIVED",
  "REJECTED",
  "CANCELLED",
]);

export const stockAdjustmentStatusEnum = pgEnum("stock_adjustment_status", [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "POSTED",
  "REJECTED",
  "CANCELLED",
]);

// 1. Stock Batches (Structure only for Agriculture & Mill future support)
export const stockBatchesTable = pgTable(
  "stock_batches",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    batchNumber: varchar("batch_number", { length: 64 }).notNull(),
    supplierLotNumber: varchar("supplier_lot_number", { length: 64 }),
    manufactureDate: timestamp("manufacture_date", { withTimezone: true }),
    expiryDate: timestamp("expiry_date", { withTimezone: true }),
    status: varchar("status", { length: 32 }).notNull().default("ACTIVE"),
    metadata: jsonb("metadata").default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_batch_business_product").on(table.businessId, table.productId, table.batchNumber),
    index("idx_batch_product").on(table.productId),
  ]
);

// 2. Stock Movements (Immutable append-only Stock Ledger)
export const stockMovementsTable = pgTable(
  "stock_movements",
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
    warehouseId: varchar("warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    variantId: varchar("variant_id", { length: 64 }).references(() => productVariantsTable.id, { onDelete: "restrict" }),
    batchId: varchar("batch_id", { length: 64 }).references(() => stockBatchesTable.id, { onDelete: "set null" }),
    movementType: stockMovementTypeEnum("movement_type").notNull(),
    direction: varchar("direction", { length: 3 }).notNull(), // 'IN' or 'OUT'
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    totalValue: numeric("total_value", { precision: 18, scale: 4 }).notNull(),
    balanceQtyAfter: numeric("balance_qty_after", { precision: 18, scale: 4 }).notNull(),
    movingAvgCostAfter: numeric("moving_avg_cost_after", { precision: 18, scale: 4 }).notNull(),
    sourceDocumentType: varchar("source_document_type", { length: 64 }).notNull(),
    sourceDocumentId: varchar("source_document_id", { length: 64 }).notNull(),
    sourceDocumentNumber: varchar("source_document_number", { length: 64 }).notNull(),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    notes: text("notes"),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_stock_mvmt_biz_wh_prod").on(table.businessId, table.warehouseId, table.productId, table.createdAt),
    index("idx_stock_mvmt_doc").on(table.sourceDocumentType, table.sourceDocumentId),
    check("chk_stock_direction", sql`${table.direction} IN ('IN', 'OUT')`),
    check("chk_stock_qty_positive", sql`${table.quantity} > 0`),
    check("chk_stock_cost_non_neg", sql`${table.unitCost} >= 0`),
    check("chk_balance_non_neg", sql`${table.balanceQtyAfter} >= 0`),
  ]
);

// 3. Stock Transfers (Warehouse Transfers)
export const stockTransfersTable = pgTable(
  "stock_transfers",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    transferNumber: varchar("transfer_number", { length: 64 }).notNull(),
    sourceWarehouseId: varchar("source_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    destinationWarehouseId: varchar("destination_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    status: stockTransferStatusEnum("status").notNull().default("DRAFT"),
    transferDate: timestamp("transfer_date", { withTimezone: true }).notNull().defaultNow(),
    expectedArrivalDate: timestamp("expected_arrival_date", { withTimezone: true }),
    totalValue: numeric("total_value", { precision: 18, scale: 4 }).notNull().default("0"),
    requiresApproval: boolean("requires_approval").notNull().default(false),
    approvalRequestId: varchar("approval_request_id", { length: 64 }).references(() => approvalRequestsTable.id, { onDelete: "set null" }),
    dispatchedAt: timestamp("dispatched_at", { withTimezone: true }),
    dispatchedBy: varchar("dispatched_by", { length: 64 }),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    receivedBy: varchar("received_by", { length: 64 }),
    dispatchJournalId: varchar("dispatch_journal_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    receiptJournalId: varchar("receipt_journal_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    notes: text("notes"),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_transfer_business_number").on(table.businessId, table.transferNumber),
    check("chk_transfer_diff_wh", sql`${table.sourceWarehouseId} <> ${table.destinationWarehouseId}`),
  ]
);

// 4. Stock Transfer Items
export const stockTransferItemsTable = pgTable(
  "stock_transfer_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    stockTransferId: varchar("stock_transfer_id", { length: 64 })
      .notNull()
      .references(() => stockTransfersTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    variantId: varchar("variant_id", { length: 64 }).references(() => productVariantsTable.id, { onDelete: "restrict" }),
    unitId: varchar("unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id, { onDelete: "restrict" }),
    batchId: varchar("batch_id", { length: 64 }).references(() => stockBatchesTable.id, { onDelete: "set null" }),
    dispatchedQuantity: numeric("dispatched_quantity", { precision: 18, scale: 4 }).notNull(),
    receivedQuantity: numeric("received_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    totalCost: numeric("total_cost", { precision: 18, scale: 4 }).notNull(),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    check("chk_trans_disp_pos", sql`${table.dispatchedQuantity} > 0`),
    check("chk_trans_recv_valid", sql`${table.receivedQuantity} >= 0 AND ${table.receivedQuantity} <= ${table.dispatchedQuantity}`),
    check("chk_trans_cost_non_neg", sql`${table.unitCost} >= 0`),
  ]
);

// 5. Stock Adjustments (Cycle Counts, Breakage, Audits)
export const stockAdjustmentsTable = pgTable(
  "stock_adjustments",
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
    warehouseId: varchar("warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id, { onDelete: "restrict" }),
    adjustmentNumber: varchar("adjustment_number", { length: 64 }).notNull(),
    adjustmentDate: timestamp("adjustment_date", { withTimezone: true }).notNull().defaultNow(),
    status: stockAdjustmentStatusEnum("status").notNull().default("DRAFT"),
    reason: varchar("reason", { length: 255 }).notNull(),
    periodId: varchar("period_id", { length: 64 })
      .notNull()
      .references(() => accountingPeriodsTable.id, { onDelete: "restrict" }),
    totalNetVarianceValue: numeric("total_net_variance_value", { precision: 18, scale: 4 }).notNull().default("0"),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    requestedBy: varchar("requested_by", { length: 64 }).notNull(),
    approvedBy: varchar("approved_by", { length: 64 }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    approvalRequestId: varchar("approval_request_id", { length: 64 }).references(() => approvalRequestsTable.id, { onDelete: "set null" }),
    isImmutable: boolean("is_immutable").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_adj_business_number").on(table.businessId, table.adjustmentNumber),
    index("idx_adj_business_status").on(table.businessId, table.status),
  ]
);

// 6. Stock Adjustment Items
export const stockAdjustmentItemsTable = pgTable(
  "stock_adjustment_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    stockAdjustmentId: varchar("stock_adjustment_id", { length: 64 })
      .notNull()
      .references(() => stockAdjustmentsTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    variantId: varchar("variant_id", { length: 64 }).references(() => productVariantsTable.id, { onDelete: "restrict" }),
    unitId: varchar("unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id, { onDelete: "restrict" }),
    batchId: varchar("batch_id", { length: 64 }).references(() => stockBatchesTable.id, { onDelete: "set null" }),
    bookQuantity: numeric("book_quantity", { precision: 18, scale: 4 }).notNull(),
    physicalQuantity: numeric("physical_quantity", { precision: 18, scale: 4 }).notNull(),
    varianceQuantity: numeric("variance_quantity", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    varianceValue: numeric("variance_value", { precision: 18, scale: 4 }).notNull(),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    check("chk_adj_book_non_neg", sql`${table.bookQuantity} >= 0`),
    check("chk_adj_phys_non_neg", sql`${table.physicalQuantity} >= 0`),
    check("chk_adj_cost_non_neg", sql`${table.unitCost} >= 0`),
  ]
);
