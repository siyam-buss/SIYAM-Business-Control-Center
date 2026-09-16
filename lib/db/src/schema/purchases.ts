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
import { accountsTable, taxRatesTable, accountingPeriodsTable, journalEntriesTable } from "./accounting";
import { productsTable, productVariantsTable, productUnitsTable } from "./catalog";
import { suppliersTable } from "./parties";

// Enums
export const purchaseOrderStatusEnum = pgEnum("purchase_order_status", [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "PARTIALLY_RECEIVED",
  "RECEIVED",
  "BILLED",
  "CANCELLED",
  "REJECTED",
]);

export const goodsReceiptStatusEnum = pgEnum("goods_receipt_status", [
  "DRAFT",
  "INSPECTED",
  "POSTED",
  "REVERSED",
  "CANCELLED",
]);

export const purchaseInvoiceStatusEnum = pgEnum("purchase_invoice_status", [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "POSTED",
  "PAID",
  "PARTIALLY_PAID",
  "REVERSED",
  "CANCELLED",
]);

export const purchasePaymentMethodEnum = pgEnum("purchase_payment_method", [
  "CASH",
  "BANK_TRANSFER",
  "CHEQUE",
  "MOBILE_MONEY",
]);

export const purchaseReturnStatusEnum = pgEnum("purchase_return_status", [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "POSTED",
  "REVERSED",
  "CANCELLED",
]);

// 1. Purchase Orders
export const purchaseOrdersTable = pgTable(
  "purchase_orders",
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
    supplierId: varchar("supplier_id", { length: 64 })
      .notNull()
      .references(() => suppliersTable.id, { onDelete: "restrict" }),
    poNumber: varchar("po_number", { length: 64 }).notNull(),
    orderDate: timestamp("order_date", { withTimezone: true }).notNull().defaultNow(),
    expectedDeliveryDate: timestamp("expected_delivery_date", { withTimezone: true }),
    status: purchaseOrderStatusEnum("status").notNull().default("DRAFT"),
    currency: varchar("currency", { length: 3 }).notNull().default("BDT"),
    subtotalAmount: numeric("subtotal_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    notes: text("notes"),
    metadata: jsonb("metadata").default({}),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    approvedBy: varchar("approved_by", { length: 64 }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_po_business_number").on(table.businessId, table.poNumber),
    index("idx_po_business_status").on(table.businessId, table.status),
    index("idx_po_supplier").on(table.supplierId),
  ]
);

// 2. Purchase Order Items
export const purchaseOrderItemsTable = pgTable(
  "purchase_order_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    purchaseOrderId: varchar("purchase_order_id", { length: 64 })
      .notNull()
      .references(() => purchaseOrdersTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    variantId: varchar("variant_id", { length: 64 }).references(() => productVariantsTable.id, { onDelete: "restrict" }),
    unitId: varchar("unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id, { onDelete: "restrict" }),
    orderedQuantity: numeric("ordered_quantity", { precision: 18, scale: 4 }).notNull(),
    receivedQuantity: numeric("received_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    billedQuantity: numeric("billed_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    unitPrice: numeric("unit_price", { precision: 18, scale: 4 }).notNull(),
    taxRateId: varchar("tax_rate_id", { length: 64 }).references(() => taxRatesTable.id, { onDelete: "set null" }),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    lineTotal: numeric("line_total", { precision: 18, scale: 4 }).notNull(),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    check("po_item_qty_positive", sql`${table.orderedQuantity} > 0`),
    check("po_item_price_non_neg", sql`${table.unitPrice} >= 0`),
    check("po_item_recv_non_neg", sql`${table.receivedQuantity} >= 0`),
    check("po_item_billed_non_neg", sql`${table.billedQuantity} >= 0`),
  ]
);

// Forward reference for stockBatchesTable imported or declared in inventory.ts
// 3. Goods Receipts
export const goodsReceiptsTable = pgTable(
  "goods_receipts",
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
    supplierId: varchar("supplier_id", { length: 64 })
      .notNull()
      .references(() => suppliersTable.id, { onDelete: "restrict" }),
    purchaseOrderId: varchar("purchase_order_id", { length: 64 }).references(() => purchaseOrdersTable.id, { onDelete: "set null" }),
    receiptNumber: varchar("receipt_number", { length: 64 }).notNull(),
    receivedDate: timestamp("received_date", { withTimezone: true }).notNull().defaultNow(),
    status: goodsReceiptStatusEnum("status").notNull().default("DRAFT"),
    challanNumber: varchar("challan_number", { length: 64 }),
    challanDate: timestamp("challan_date", { withTimezone: true }),
    vehicleNumber: varchar("vehicle_number", { length: 64 }),
    totalReceivedValue: numeric("total_received_value", { precision: 18, scale: 4 }).notNull().default("0"),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    isImmutable: boolean("is_immutable").notNull().default(false),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    postedBy: varchar("posted_by", { length: 64 }),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_grn_business_number").on(table.businessId, table.receiptNumber),
    index("idx_grn_business_status").on(table.businessId, table.status),
    index("idx_grn_warehouse").on(table.warehouseId),
  ]
);

// 4. Goods Receipt Items
export const goodsReceiptItemsTable = pgTable(
  "goods_receipt_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    goodsReceiptId: varchar("goods_receipt_id", { length: 64 })
      .notNull()
      .references(() => goodsReceiptsTable.id, { onDelete: "cascade" }),
    purchaseOrderItemId: varchar("purchase_order_item_id", { length: 64 }).references(() => purchaseOrderItemsTable.id, { onDelete: "set null" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    variantId: varchar("variant_id", { length: 64 }).references(() => productVariantsTable.id, { onDelete: "restrict" }),
    unitId: varchar("unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id, { onDelete: "restrict" }),
    batchId: varchar("batch_id", { length: 64 }),
    receivedQuantity: numeric("received_quantity", { precision: 18, scale: 4 }).notNull(),
    acceptedQuantity: numeric("accepted_quantity", { precision: 18, scale: 4 }).notNull(),
    rejectedQuantity: numeric("rejected_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    totalCost: numeric("total_cost", { precision: 18, scale: 4 }).notNull(),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    check("grn_item_received_pos", sql`${table.receivedQuantity} > 0`),
    check("grn_item_accepted_valid", sql`${table.acceptedQuantity} >= 0 AND ${table.acceptedQuantity} <= ${table.receivedQuantity}`),
    check("grn_item_rejected_non_neg", sql`${table.rejectedQuantity} >= 0`),
    check("grn_item_cost_non_neg", sql`${table.unitCost} >= 0`),
  ]
);

// 5. Purchase Invoices (Supplier Bills)
export const purchaseInvoicesTable = pgTable(
  "purchase_invoices",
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
    supplierId: varchar("supplier_id", { length: 64 })
      .notNull()
      .references(() => suppliersTable.id, { onDelete: "restrict" }),
    goodsReceiptId: varchar("goods_receipt_id", { length: 64 }).references(() => goodsReceiptsTable.id, { onDelete: "set null" }),
    purchaseOrderId: varchar("purchase_order_id", { length: 64 }).references(() => purchaseOrdersTable.id, { onDelete: "set null" }),
    invoiceNumber: varchar("invoice_number", { length: 64 }).notNull(),
    supplierInvoiceNumber: varchar("supplier_invoice_number", { length: 64 }),
    invoiceDate: timestamp("invoice_date", { withTimezone: true }).notNull().defaultNow(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    periodId: varchar("period_id", { length: 64 })
      .notNull()
      .references(() => accountingPeriodsTable.id, { onDelete: "restrict" }),
    status: purchaseInvoiceStatusEnum("status").notNull().default("DRAFT"),
    currency: varchar("currency", { length: 3 }).notNull().default("BDT"),
    subtotalAmount: numeric("subtotal_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    paidAmount: numeric("paid_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    balanceAmount: numeric("balance_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    isImmutable: boolean("is_immutable").notNull().default(false),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    postedBy: varchar("posted_by", { length: 64 }),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_pinv_business_number").on(table.businessId, table.invoiceNumber),
    index("idx_pinv_business_status").on(table.businessId, table.status),
    index("idx_pinv_supplier").on(table.supplierId),
  ]
);

// 6. Purchase Invoice Items
export const purchaseInvoiceItemsTable = pgTable(
  "purchase_invoice_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    purchaseInvoiceId: varchar("purchase_invoice_id", { length: 64 })
      .notNull()
      .references(() => purchaseInvoicesTable.id, { onDelete: "cascade" }),
    goodsReceiptItemId: varchar("goods_receipt_item_id", { length: 64 }).references(() => goodsReceiptItemsTable.id, { onDelete: "set null" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    variantId: varchar("variant_id", { length: 64 }).references(() => productVariantsTable.id, { onDelete: "restrict" }),
    unitId: varchar("unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id, { onDelete: "restrict" }),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 18, scale: 4 }).notNull(),
    taxRateId: varchar("tax_rate_id", { length: 64 }).references(() => taxRatesTable.id, { onDelete: "set null" }),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    lineTotal: numeric("line_total", { precision: 18, scale: 4 }).notNull(),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    check("pinv_item_qty_positive", sql`${table.quantity} > 0`),
    check("pinv_item_price_non_neg", sql`${table.unitPrice} >= 0`),
  ]
);

// 7. Purchase Payments
export const purchasePaymentsTable = pgTable(
  "purchase_payments",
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
    purchaseInvoiceId: varchar("purchase_invoice_id", { length: 64 })
      .notNull()
      .references(() => purchaseInvoicesTable.id, { onDelete: "restrict" }),
    supplierId: varchar("supplier_id", { length: 64 })
      .notNull()
      .references(() => suppliersTable.id, { onDelete: "restrict" }),
    paymentNumber: varchar("payment_number", { length: 64 }).notNull(),
    paymentMethod: purchasePaymentMethodEnum("payment_method").notNull().default("BANK_TRANSFER"),
    sourceAccountId: varchar("source_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    amount: numeric("amount", { precision: 18, scale: 4 }).notNull(),
    paymentDate: timestamp("payment_date", { withTimezone: true }).notNull().defaultNow(),
    referenceNumber: varchar("reference_number", { length: 128 }),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_payment_business_number").on(table.businessId, table.paymentNumber),
    check("payment_amount_positive", sql`${table.amount} > 0`),
  ]
);

// 8. Purchase Returns
export const purchaseReturnsTable = pgTable(
  "purchase_returns",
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
    supplierId: varchar("supplier_id", { length: 64 })
      .notNull()
      .references(() => suppliersTable.id, { onDelete: "restrict" }),
    purchaseInvoiceId: varchar("purchase_invoice_id", { length: 64 }).references(() => purchaseInvoicesTable.id, { onDelete: "set null" }),
    goodsReceiptId: varchar("goods_receipt_id", { length: 64 }).references(() => goodsReceiptsTable.id, { onDelete: "set null" }),
    returnNumber: varchar("return_number", { length: 64 }).notNull(),
    returnDate: timestamp("return_date", { withTimezone: true }).notNull().defaultNow(),
    status: purchaseReturnStatusEnum("status").notNull().default("DRAFT"),
    periodId: varchar("period_id", { length: 64 })
      .notNull()
      .references(() => accountingPeriodsTable.id, { onDelete: "restrict" }),
    reason: varchar("reason", { length: 255 }).notNull(),
    totalReturnAmount: numeric("total_return_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    isImmutable: boolean("is_immutable").notNull().default(false),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    approvedBy: varchar("approved_by", { length: 64 }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    postedBy: varchar("posted_by", { length: 64 }),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_preturn_business_number").on(table.businessId, table.returnNumber),
    index("idx_preturn_business_status").on(table.businessId, table.status),
  ]
);

// 9. Purchase Return Items
export const purchaseReturnItemsTable = pgTable(
  "purchase_return_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    purchaseReturnId: varchar("purchase_return_id", { length: 64 })
      .notNull()
      .references(() => purchaseReturnsTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    variantId: varchar("variant_id", { length: 64 }).references(() => productVariantsTable.id, { onDelete: "restrict" }),
    unitId: varchar("unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id, { onDelete: "restrict" }),
    batchId: varchar("batch_id", { length: 64 }),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    lineTotal: numeric("line_total", { precision: 18, scale: 4 }).notNull(),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    check("chk_preturn_qty_pos", sql`${table.quantity} > 0`),
    check("chk_preturn_cost_non_neg", sql`${table.unitCost} >= 0`),
  ]
);
