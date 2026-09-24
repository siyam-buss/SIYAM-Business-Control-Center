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
  isoNumericCode: varchar("iso_numeric_code", { length: 3 }),
  exchangeRateRounding: integer("exchange_rate_rounding").notNull().default(4),
  displayFormat: varchar("display_format", { length: 50 }).notNull().default("symbol_prefix"),
  isOperatingCurrency: boolean("is_operating_currency").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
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
    exchangeRate: numeric("exchange_rate", { precision: 18, scale: 8 }).notNull().default("1.00000000"),
    baseCurrency: varchar("base_currency", { length: 3 }).notNull().default("BDT"),
    baseAmount: numeric("base_amount", { precision: 18, scale: 4 }).notNull().default("0"),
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
    foreignAmount: numeric("foreign_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    baseAmount: numeric("base_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    exchangeRate: numeric("exchange_rate", { precision: 18, scale: 8 }).notNull().default("1.00000000"),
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

export const bankReconciliationStatusEnum = pgEnum("bank_reconciliation_status", [
  "DRAFT",
  "RECONCILED",
  "LOCKED",
  "CANCELLED",
]);

export const bankStatementStatusEnum = pgEnum("bank_statement_status", [
  "DRAFT",
  "IMPORTED",
  "RECONCILED",
  "CANCELLED",
]);

export const bankStatementLineMatchStatusEnum = pgEnum("bank_statement_line_match_status", [
  "UNMATCHED",
  "MATCHED",
  "MANUALLY_CLEARED",
]);

export const periodClosingTypeEnum = pgEnum("period_closing_type", [
  "MONTH_END",
  "QUARTER_END",
  "YEAR_END",
]);

export const periodClosingStatusEnum = pgEnum("period_closing_status", [
  "CLOSED",
  "LOCKED",
  "REOPENED",
]);

export const bankStatementsTable = pgTable(
  "bank_statements",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    bankAccountId: varchar("bank_account_id", { length: 64 })
      .notNull()
      .references(() => bankAccountsTable.id, { onDelete: "restrict" }),
    statementNumber: varchar("statement_number", { length: 64 }).notNull(),
    startDate: timestamp("start_date", { withTimezone: true }).notNull(),
    endDate: timestamp("end_date", { withTimezone: true }).notNull(),
    openingBalance: numeric("opening_balance", { precision: 18, scale: 4 }).notNull().default("0"),
    closingBalance: numeric("closing_balance", { precision: 18, scale: 4 }).notNull().default("0"),
    status: bankStatementStatusEnum("status").notNull().default("DRAFT"),
    createdBy: varchar("created_by", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("bank_statements_business_stmt_num_idx").on(table.businessId, table.bankAccountId, table.statementNumber),
    index("bank_statements_bank_account_idx").on(table.bankAccountId),
    index("bank_statements_date_idx").on(table.startDate, table.endDate),
  ]
);

export const bankReconciliationTable = pgTable(
  "bank_reconciliation",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    bankAccountId: varchar("bank_account_id", { length: 64 })
      .notNull()
      .references(() => bankAccountsTable.id, { onDelete: "restrict" }),
    statementId: varchar("statement_id", { length: 64 })
      .references(() => bankStatementsTable.id, { onDelete: "set null" }),
    reconciliationNumber: varchar("reconciliation_number", { length: 64 }).notNull(),
    statementDate: timestamp("statement_date", { withTimezone: true }).notNull(),
    statementEndingBalance: numeric("statement_ending_balance", { precision: 18, scale: 4 }).notNull().default("0"),
    glEndingBalance: numeric("gl_ending_balance", { precision: 18, scale: 4 }).notNull().default("0"),
    reconciledBalance: numeric("reconciled_balance", { precision: 18, scale: 4 }).notNull().default("0"),
    difference: numeric("difference", { precision: 18, scale: 4 }).notNull().default("0"),
    status: bankReconciliationStatusEnum("status").notNull().default("DRAFT"),
    reconciledBy: varchar("reconciled_by", { length: 64 }),
    reconciledAt: timestamp("reconciled_at", { withTimezone: true }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("bank_rec_business_number_idx").on(table.businessId, table.reconciliationNumber),
    index("bank_rec_bank_account_idx").on(table.bankAccountId),
    index("bank_rec_status_idx").on(table.status),
  ]
);

export const bankStatementLinesTable = pgTable(
  "bank_statement_lines",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    bankStatementId: varchar("bank_statement_id", { length: 64 })
      .notNull()
      .references(() => bankStatementsTable.id, { onDelete: "cascade" }),
    transactionDate: timestamp("transaction_date", { withTimezone: true }).notNull(),
    valueDate: timestamp("value_date", { withTimezone: true }),
    description: text("description").notNull(),
    reference: varchar("reference", { length: 128 }),
    amount: numeric("amount", { precision: 18, scale: 4 }).notNull(),
    matchStatus: bankStatementLineMatchStatusEnum("match_status").notNull().default("UNMATCHED"),
    matchedJournalLineId: varchar("matched_journal_line_id", { length: 64 })
      .references(() => journalLinesTable.id, { onDelete: "set null" }),
    reconciliationId: varchar("reconciliation_id", { length: 64 })
      .references(() => bankReconciliationTable.id, { onDelete: "set null" }),
    reconciledAt: timestamp("reconciled_at", { withTimezone: true }),
    lineOrder: integer("line_order").notNull().default(0),
  },
  (table) => [
    index("bank_statement_lines_stmt_idx").on(table.bankStatementId),
    index("bank_statement_lines_matched_journal_idx").on(table.matchedJournalLineId),
    index("bank_statement_lines_rec_idx").on(table.reconciliationId),
    index("bank_statement_lines_match_status_idx").on(table.matchStatus),
  ]
);

export const periodClosingSnapshotsTable = pgTable(
  "period_closing_snapshots",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    periodId: varchar("period_id", { length: 64 })
      .notNull()
      .references(() => accountingPeriodsTable.id, { onDelete: "restrict" }),
    closingType: periodClosingTypeEnum("closing_type").notNull().default("MONTH_END"),
    status: periodClosingStatusEnum("status").notNull().default("CLOSED"),
    totalRevenue: numeric("total_revenue", { precision: 18, scale: 4 }).notNull().default("0"),
    totalCogs: numeric("total_cogs", { precision: 18, scale: 4 }).notNull().default("0"),
    totalExpense: numeric("total_expense", { precision: 18, scale: 4 }).notNull().default("0"),
    netProfitLoss: numeric("net_profit_loss", { precision: 18, scale: 4 }).notNull().default("0"),
    retainedEarningsEntryId: varchar("retained_earnings_entry_id", { length: 64 })
      .references(() => journalEntriesTable.id, { onDelete: "set null" }),
    closedBy: varchar("closed_by", { length: 64 }).notNull(),
    closedAt: timestamp("closed_at", { withTimezone: true }).notNull().defaultNow(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("period_closing_biz_period_type_idx").on(table.businessId, table.periodId, table.closingType),
    index("period_closing_period_idx").on(table.periodId),
    index("period_closing_status_idx").on(table.status),
  ]
);

export const accountPeriodBalancesTable = pgTable(
  "account_period_balances",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    periodId: varchar("period_id", { length: 64 })
      .notNull()
      .references(() => accountingPeriodsTable.id, { onDelete: "cascade" }),
    accountId: varchar("account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id, { onDelete: "cascade" }),
    openingDebit: numeric("opening_debit", { precision: 18, scale: 4 }).notNull().default("0"),
    openingCredit: numeric("opening_credit", { precision: 18, scale: 4 }).notNull().default("0"),
    periodDebit: numeric("period_debit", { precision: 18, scale: 4 }).notNull().default("0"),
    periodCredit: numeric("period_credit", { precision: 18, scale: 4 }).notNull().default("0"),
    closingDebit: numeric("closing_debit", { precision: 18, scale: 4 }).notNull().default("0"),
    closingCredit: numeric("closing_credit", { precision: 18, scale: 4 }).notNull().default("0"),
    netBalance: numeric("net_balance", { precision: 18, scale: 4 }).notNull().default("0"),
    lastCalculatedAt: timestamp("last_calculated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("account_period_balances_biz_period_acc_idx").on(table.businessId, table.periodId, table.accountId),
    index("account_period_balances_period_idx").on(table.periodId),
    index("account_period_balances_account_idx").on(table.accountId),
  ]
);
