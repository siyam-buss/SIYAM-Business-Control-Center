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
import { documentStatusEnum } from "./documents";
import {
  accountsTable,
  taxRatesTable,
  accountingPeriodsTable,
  journalEntriesTable,
} from "./accounting";
import {
  productsTable,
  productVariantsTable,
  productUnitsTable,
} from "./catalog";
import { customersTable } from "./parties";

export const salesInvoiceTypeEnum = pgEnum("sales_invoice_type", [
  "CASH_SALE",
  "CREDIT_SALE",
  "POS_TICKET",
  "WHOLESALE",
]);

export const salesPaymentMethodEnum = pgEnum("sales_payment_method", [
  "CASH",
  "BANK_TRANSFER",
  "MOBILE_MONEY",
  "CARD",
  "ON_ACCOUNT",
]);

export const salesReturnTypeEnum = pgEnum("sales_return_type", [
  "FULL_REFUND",
  "PARTIAL_REFUND",
  "CREDIT_NOTE",
]);

export const salesInvoicesTable = pgTable(
  "sales_invoices",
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
    invoiceNumber: varchar("invoice_number", { length: 64 }).notNull(),
    invoiceType: salesInvoiceTypeEnum("invoice_type").notNull().default("POS_TICKET"),
    status: documentStatusEnum("status").notNull().default("DRAFT"),
    invoiceDate: timestamp("invoice_date", { withTimezone: true })
      .notNull()
      .defaultNow(),
    dueDate: timestamp("due_date", { withTimezone: true }),
    periodId: varchar("period_id", { length: 64 })
      .notNull()
      .references(() => accountingPeriodsTable.id, { onDelete: "restrict" }),
    customerId: varchar("customer_id", { length: 64 }).references(
      () => customersTable.id,
      { onDelete: "restrict" }
    ),
    currency: varchar("currency", { length: 3 }).notNull().default("BDT"),
    exchangeRate: numeric("exchange_rate", { precision: 18, scale: 8 })
      .notNull()
      .default("1.00000000"),
    baseCurrency: varchar("base_currency", { length: 3 }).notNull().default("BDT"),
    subtotalAmount: numeric("subtotal_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    discountAmount: numeric("discount_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    totalAmount: numeric("total_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    paidAmount: numeric("paid_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    balanceAmount: numeric("balance_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    baseTotalAmount: numeric("base_total_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    basePaidAmount: numeric("base_paid_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    baseBalanceAmount: numeric("base_balance_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    totalCogsAmount: numeric("total_cogs_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(
      () => journalEntriesTable.id,
      { onDelete: "restrict" }
    ),
    cogsJournalEntryId: varchar("cogs_journal_entry_id", { length: 64 }).references(
      () => journalEntriesTable.id,
      { onDelete: "restrict" }
    ),
    isImmutable: boolean("is_immutable").notNull().default(false),
    overrideCreditLimit: boolean("override_credit_limit").notNull().default(false),
    overrideReason: text("override_reason"),
    notes: text("notes"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    postedBy: varchar("posted_by", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("sales_invoices_biz_number_idx").on(
      table.businessId,
      table.invoiceNumber
    ),
    index("sales_invoices_biz_date_idx").on(
      table.businessId,
      table.invoiceDate
    ),
    index("sales_invoices_biz_cust_idx").on(
      table.businessId,
      table.customerId
    ),
    index("sales_invoices_biz_status_idx").on(
      table.businessId,
      table.status
    ),
    check(
      "sales_invoices_total_amount_check",
      sql`${table.totalAmount} >= 0`
    ),
    check(
      "sales_invoices_balance_amount_check",
      sql`${table.balanceAmount} >= 0`
    ),
  ]
);

export const salesInvoiceItemsTable = pgTable(
  "sales_invoice_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    salesInvoiceId: varchar("sales_invoice_id", { length: 64 })
      .notNull()
      .references(() => salesInvoicesTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    variantId: varchar("variant_id", { length: 64 }).references(
      () => productVariantsTable.id,
      { onDelete: "set null" }
    ),
    unitId: varchar("unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id, { onDelete: "restrict" }),
    taxRateId: varchar("tax_rate_id", { length: 64 }).references(
      () => taxRatesTable.id,
      { onDelete: "set null" }
    ),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 18, scale: 4 }).notNull(),
    discountPercentage: numeric("discount_percentage", { precision: 5, scale: 2 })
      .notNull()
      .default("0.00"),
    discountAmount: numeric("discount_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    netAmount: numeric("net_amount", { precision: 18, scale: 4 }).notNull(),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    lineTotal: numeric("line_total", { precision: 18, scale: 4 }).notNull(),
    lineCogs: numeric("line_cogs", { precision: 18, scale: 4 }).notNull(),
    incomeAccountId: varchar("income_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    cogsAccountId: varchar("cogs_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    check("sales_invoice_items_quantity_check", sql`${table.quantity} > 0`),
    check("sales_invoice_items_unit_price_check", sql`${table.unitPrice} >= 0`),
    check("sales_invoice_items_unit_cost_check", sql`${table.unitCost} >= 0`),
  ]
);

export const salesReceiptsTable = pgTable(
  "sales_receipts",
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
    salesInvoiceId: varchar("sales_invoice_id", { length: 64 })
      .notNull()
      .references(() => salesInvoicesTable.id, { onDelete: "restrict" }),
    customerId: varchar("customer_id", { length: 64 }).references(
      () => customersTable.id,
      { onDelete: "restrict" }
    ),
    receiptNumber: varchar("receipt_number", { length: 64 }).notNull(),
    paymentMethod: salesPaymentMethodEnum("payment_method").notNull(),
    destinationAccountId: varchar("destination_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    amount: numeric("amount", { precision: 18, scale: 4 }).notNull(),
    tenderedAmount: numeric("tendered_amount", { precision: 18, scale: 4 }),
    changeAmount: numeric("change_amount", { precision: 18, scale: 4 }),
    referenceNumber: varchar("reference_number", { length: 100 }),
    receiptDate: timestamp("receipt_date", { withTimezone: true })
      .notNull()
      .defaultNow(),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(
      () => journalEntriesTable.id,
      { onDelete: "restrict" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("sales_receipts_biz_number_idx").on(
      table.businessId,
      table.receiptNumber
    ),
    check("sales_receipts_amount_check", sql`${table.amount} > 0`),
  ]
);

export const salesReturnsTable = pgTable(
  "sales_returns",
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
    salesInvoiceId: varchar("sales_invoice_id", { length: 64 })
      .notNull()
      .references(() => salesInvoicesTable.id, { onDelete: "restrict" }),
    customerId: varchar("customer_id", { length: 64 }).references(
      () => customersTable.id,
      { onDelete: "restrict" }
    ),
    returnNumber: varchar("return_number", { length: 64 }).notNull(),
    returnType: salesReturnTypeEnum("return_type").notNull(),
    status: documentStatusEnum("status").notNull().default("DRAFT"),
    periodId: varchar("period_id", { length: 64 })
      .notNull()
      .references(() => accountingPeriodsTable.id, { onDelete: "restrict" }),
    subtotalAmount: numeric("subtotal_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    totalRefundAmount: numeric("total_refund_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    restockedCogsAmount: numeric("restocked_cogs_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(
      () => journalEntriesTable.id,
      { onDelete: "restrict" }
    ),
    restockJournalEntryId: varchar("restock_journal_entry_id", { length: 64 }).references(
      () => journalEntriesTable.id,
      { onDelete: "restrict" }
    ),
    reason: text("reason").notNull(),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    postedBy: varchar("posted_by", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("sales_returns_biz_number_idx").on(
      table.businessId,
      table.returnNumber
    ),
    check(
      "sales_returns_total_refund_amount_check",
      sql`${table.totalRefundAmount} >= 0`
    ),
  ]
);

export const salesReturnItemsTable = pgTable(
  "sales_return_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    salesReturnId: varchar("sales_return_id", { length: 64 })
      .notNull()
      .references(() => salesReturnsTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 18, scale: 4 }).notNull(),
    lineTotal: numeric("line_total", { precision: 18, scale: 4 }).notNull(),
    restockInventory: boolean("restock_inventory").notNull().default(true),
  },
  (table) => [
    check("sales_return_items_quantity_check", sql`${table.quantity} > 0`),
    check("sales_return_items_unit_price_check", sql`${table.unitPrice} >= 0`),
    check("sales_return_items_unit_cost_check", sql`${table.unitCost} >= 0`),
  ]
);
