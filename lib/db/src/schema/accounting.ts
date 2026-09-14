import { pgTable, varchar, timestamp, text, boolean, numeric, integer, pgEnum, uniqueIndex, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";
import { warehousesTable } from "./warehouses";

export const accountTypeEnum = pgEnum("account_type", [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "REVENUE",
  "COGS",
  "EXPENSE",
  "OTHER",
]);

export const normalBalanceEnum = pgEnum("normal_balance", ["DEBIT", "CREDIT"]);
export const accountingPeriodStatusEnum = pgEnum("accounting_period_status", ["OPEN", "CLOSED"]);
export const journalEntryStatusEnum = pgEnum("journal_entry_status", ["DRAFT", "POSTED", "REVERSED"]);
export const taxRateTreatmentEnum = pgEnum("tax_rate_treatment", ["INCLUSIVE", "EXCLUSIVE"]);
export const taxRateDirectionEnum = pgEnum("tax_rate_direction", ["OUTPUT", "INPUT", "BOTH"]);

export const currenciesTable = pgTable("currencies", {
  code: varchar("code", { length: 3 }).primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  minorUnit: integer("minor_unit").notNull().default(2),
  symbol: varchar("symbol", { length: 10 }).notNull().default("৳"),
  isBase: boolean("is_base").notNull().default(false),
  active: boolean("active").notNull().default(true),
});

export const taxRatesTable = pgTable("tax_rates", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id", { length: 64 })
    .notNull()
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  businessId: varchar("business_id", { length: 64 })
    .notNull()
    .references(() => businessesTable.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  rate: numeric("rate", { precision: 5, scale: 2 }).notNull(),
  treatment: taxRateTreatmentEnum("treatment").notNull().default("EXCLUSIVE"),
  direction: taxRateDirectionEnum("direction").notNull().default("OUTPUT"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const accountingPeriodsTable = pgTable("accounting_periods", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  businessId: varchar("business_id", { length: 64 })
    .notNull()
    .references(() => businessesTable.id, { onDelete: "cascade" }),
  periodName: varchar("period_name", { length: 100 }).notNull(),
  startsOn: timestamp("starts_on", { withTimezone: true }).notNull(),
  endsOn: timestamp("ends_on", { withTimezone: true }).notNull(),
  status: accountingPeriodStatusEnum("status").notNull().default("OPEN"),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  closedBy: varchar("closed_by", { length: 64 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const accountsTable = pgTable(
  "accounts",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    parentId: varchar("parent_id", { length: 64 }),
    code: varchar("code", { length: 32 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    accountType: accountTypeEnum("account_type").notNull(),
    normalBalance: normalBalanceEnum("normal_balance").notNull(),
    active: boolean("active").notNull().default(true),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("accounts_business_code_idx").on(table.businessId, table.code),
    index("accounts_business_idx").on(table.businessId),
  ]
);

export const journalEntriesTable = pgTable(
  "journal_entries",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    branchId: varchar("branch_id", { length: 64 }).references(() => branchesTable.id, { onDelete: "set null" }),
    entryNumber: varchar("entry_number", { length: 64 }).notNull(),
    entryDate: timestamp("entry_date", { withTimezone: true }).notNull(),
    periodId: varchar("period_id", { length: 64 })
      .notNull()
      .references(() => accountingPeriodsTable.id, { onDelete: "restrict" }),
    status: journalEntryStatusEnum("status").notNull().default("DRAFT"),
    description: text("description").notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("BDT"),
    totalDebit: numeric("total_debit", { precision: 18, scale: 4 }).notNull().default("0"),
    totalCredit: numeric("total_credit", { precision: 18, scale: 4 }).notNull().default("0"),
    isImmutable: boolean("is_immutable").notNull().default(false),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    postedBy: varchar("posted_by", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("journal_entries_business_number_idx").on(table.businessId, table.entryNumber),
    index("journal_entries_business_idx").on(table.businessId),
    index("journal_entries_date_idx").on(table.entryDate),
    index("journal_entries_status_idx").on(table.status),
    check("journal_entries_posted_balance_check", sql`"status" != 'POSTED' OR "total_debit" = "total_credit"`),
  ]
);

export const journalLinesTable = pgTable(
  "journal_lines",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    journalEntryId: varchar("journal_entry_id", { length: 64 })
      .notNull()
      .references(() => journalEntriesTable.id, { onDelete: "cascade" }),
    accountId: varchar("account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "restrict" }),
    branchId: varchar("branch_id", { length: 64 }).references(() => branchesTable.id, { onDelete: "set null" }),
    warehouseId: varchar("warehouse_id", { length: 64 }).references(() => warehousesTable.id, { onDelete: "set null" }),
    debit: numeric("debit", { precision: 18, scale: 4 }).notNull().default("0"),
    credit: numeric("credit", { precision: 18, scale: 4 }).notNull().default("0"),
    description: text("description"),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    index("journal_lines_entry_idx").on(table.journalEntryId),
    index("journal_lines_account_idx").on(table.accountId),
  ]
);

export const cashAccountsTable = pgTable("cash_accounts", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  accountId: varchar("account_id", { length: 64 })
    .notNull()
    .references(() => accountsTable.id, { onDelete: "cascade" }),
  businessId: varchar("business_id", { length: 64 })
    .notNull()
    .references(() => businessesTable.id, { onDelete: "cascade" }),
  branchId: varchar("branch_id", { length: 64 })
    .notNull()
    .references(() => branchesTable.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull().default("BDT"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bankAccountsTable = pgTable("bank_accounts", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  accountId: varchar("account_id", { length: 64 })
    .notNull()
    .references(() => accountsTable.id, { onDelete: "cascade" }),
  businessId: varchar("business_id", { length: 64 })
    .notNull()
    .references(() => businessesTable.id, { onDelete: "cascade" }),
  bankName: varchar("bank_name", { length: 150 }).notNull(),
  accountNumber: varchar("account_number", { length: 100 }).notNull(),
  routingNumber: varchar("routing_number", { length: 50 }),
  swiftCode: varchar("swift_code", { length: 50 }),
  branchName: varchar("branch_name", { length: 100 }),
  currency: varchar("currency", { length: 3 }).notNull().default("BDT"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
