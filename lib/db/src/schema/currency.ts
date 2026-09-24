import { sql } from "drizzle-orm";
import {
  pgTable,
  varchar,
  integer,
  numeric,
  timestamp,
  pgEnum,
  text,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";
import {
  currenciesTable,
  accountsTable,
  journalEntriesTable,
  accountingPeriodsTable,
} from "./accounting";

// ============================================================================
// V10 MULTI-CURRENCY ENUMS
// ============================================================================
export const currencyPairStatusEnum = pgEnum("currency_pair_status", [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
]);

export const exchangeRateSourceEnum = pgEnum("exchange_rate_source", [
  "CENTRAL_BANK",
  "MANUAL",
  "API_FEED",
  "COMMERCIAL_BANK",
]);

export const revaluationStatusEnum = pgEnum("revaluation_status", [
  "DRAFT",
  "POSTED",
  "REVERSED",
]);

export const forexGainLossTypeEnum = pgEnum("forex_gain_loss_type", [
  "REALIZED",
  "UNREALIZED",
]);

// ============================================================================
// 1. EXCHANGE RATES (Daily / Hourly history for currency pairs)
// ============================================================================
export const exchangeRatesTable = pgTable(
  "exchange_rates",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 }).references(
      () => businessesTable.id,
      { onDelete: "cascade" }
    ),
    fromCurrency: varchar("from_currency", { length: 3 })
      .notNull()
      .references(() => currenciesTable.code, { onDelete: "restrict" }),
    toCurrency: varchar("to_currency", { length: 3 })
      .notNull()
      .references(() => currenciesTable.code, { onDelete: "restrict" }),
    rate: numeric("rate", { precision: 18, scale: 8 }).notNull(),
    inverseRate: numeric("inverse_rate", { precision: 18, scale: 8 }).notNull(),
    source: exchangeRateSourceEnum("source").notNull().default("CENTRAL_BANK"),
    sourceReference: varchar("source_reference", { length: 255 }),
    effectiveDate: timestamp("effective_date", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiryDate: timestamp("expiry_date", { withTimezone: true }),
    status: currencyPairStatusEnum("status").notNull().default("ACTIVE"),
    createdBy: varchar("created_by", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("exchange_rates_org_pair_idx").on(
      table.organizationId,
      table.fromCurrency,
      table.toCurrency
    ),
    index("exchange_rates_effective_date_idx").on(table.effectiveDate),
    index("exchange_rates_status_idx").on(table.status),
  ]
);

// ============================================================================
// 2. CURRENCY CONVERSIONS (Runtime transaction-level conversion logging)
// ============================================================================
export const currencyConversionsTable = pgTable(
  "currency_conversions",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 }).references(
      () => businessesTable.id,
      { onDelete: "cascade" }
    ),
    branchId: varchar("branch_id", { length: 64 }).references(
      () => branchesTable.id,
      { onDelete: "set null" }
    ),
    sourceEntityType: varchar("source_entity_type", { length: 64 }).notNull(),
    sourceEntityId: varchar("source_entity_id", { length: 64 }).notNull(),
    fromCurrency: varchar("from_currency", { length: 3 })
      .notNull()
      .references(() => currenciesTable.code, { onDelete: "restrict" }),
    toCurrency: varchar("to_currency", { length: 3 })
      .notNull()
      .references(() => currenciesTable.code, { onDelete: "restrict" }),
    fromAmount: numeric("from_amount", { precision: 18, scale: 4 }).notNull(),
    exchangeRate: numeric("exchange_rate", { precision: 18, scale: 8 }).notNull(),
    convertedAmount: numeric("converted_amount", { precision: 18, scale: 4 }).notNull(),
    rateSource: exchangeRateSourceEnum("rate_source")
      .notNull()
      .default("CENTRAL_BANK"),
    rateDate: timestamp("rate_date", { withTimezone: true })
      .notNull()
      .defaultNow(),
    conversionPurpose: varchar("conversion_purpose", { length: 255 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("currency_conversions_source_idx").on(
      table.sourceEntityType,
      table.sourceEntityId
    ),
    index("currency_conversions_org_date_idx").on(
      table.organizationId,
      table.rateDate
    ),
  ]
);

// ============================================================================
// 3. CURRENCY REVALUATIONS (Period-end balance sheet revaluation)
// ============================================================================
export const currencyRevaluationsTable = pgTable(
  "currency_revaluations",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    revaluationNumber: varchar("revaluation_number", { length: 64 }).notNull(),
    accountingPeriodId: varchar("accounting_period_id", { length: 64 }).references(
      () => accountingPeriodsTable.id,
      { onDelete: "restrict" }
    ),
    cutoffDate: timestamp("cutoff_date", { withTimezone: true }).notNull(),
    status: revaluationStatusEnum("status").notNull().default("DRAFT"),
    totalAccountsRevalued: integer("total_accounts_revalued").notNull().default(0),
    totalUnrealizedGainBase: numeric("total_unrealized_gain_base", {
      precision: 18,
      scale: 4,
    })
      .notNull()
      .default("0.0000"),
    totalUnrealizedLossBase: numeric("total_unrealized_loss_base", {
      precision: 18,
      scale: 4,
    })
      .notNull()
      .default("0.0000"),
    netUnrealizedGainLossBase: numeric("net_unrealized_gain_loss_base", {
      precision: 18,
      scale: 4,
    })
      .notNull()
      .default("0.0000"),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(
      () => journalEntriesTable.id,
      { onDelete: "set null" }
    ),
    reversalJournalEntryId: varchar("reversal_journal_entry_id", {
      length: 64,
    }).references(() => journalEntriesTable.id, { onDelete: "set null" }),
    revaluedBy: varchar("revalued_by", { length: 64 }),
    approvedBy: varchar("approved_by", { length: 64 }),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("currency_revaluations_biz_num_idx").on(
      table.businessId,
      table.revaluationNumber
    ),
    index("currency_revaluations_period_idx").on(table.accountingPeriodId),
    index("currency_revaluations_status_idx").on(table.status),
  ]
);

// ============================================================================
// 4. FOREX GAIN / LOSS ENTRIES (Realized & Unrealized Accounting Recognition)
// ============================================================================
export const forexGainLossEntriesTable = pgTable(
  "forex_gain_loss_entries",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    branchId: varchar("branch_id", { length: 64 }).references(
      () => branchesTable.id,
      { onDelete: "set null" }
    ),
    sourceEntityType: varchar("source_entity_type", { length: 64 }).notNull(),
    sourceEntityId: varchar("source_entity_id", { length: 64 }).notNull(),
    partyId: varchar("party_id", { length: 64 }),
    partyType: varchar("party_type", { length: 32 }), // 'CUSTOMER' | 'SUPPLIER'
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(
      () => journalEntriesTable.id,
      { onDelete: "set null" }
    ),
    revaluationId: varchar("revaluation_id", { length: 64 }).references(
      () => currencyRevaluationsTable.id,
      { onDelete: "set null" }
    ),
    gainLossType: forexGainLossTypeEnum("gain_loss_type")
      .notNull()
      .default("REALIZED"),
    foreignCurrency: varchar("foreign_currency", { length: 3 })
      .notNull()
      .references(() => currenciesTable.code, { onDelete: "restrict" }),
    foreignAmount: numeric("foreign_amount", { precision: 18, scale: 4 }).notNull(),
    bookingExchangeRate: numeric("booking_exchange_rate", {
      precision: 18,
      scale: 8,
    }).notNull(),
    settlementExchangeRate: numeric("settlement_exchange_rate", {
      precision: 18,
      scale: 8,
    }).notNull(),
    baseBookedAmount: numeric("base_booked_amount", {
      precision: 18,
      scale: 4,
    }).notNull(),
    baseSettledAmount: numeric("base_settled_amount", {
      precision: 18,
      scale: 4,
    }).notNull(),
    gainLossBaseAmount: numeric("gain_loss_base_amount", {
      precision: 18,
      scale: 4,
    }).notNull(),
    glAccountId: varchar("gl_account_id", { length: 64 }).references(
      () => accountsTable.id,
      { onDelete: "restrict" }
    ),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("forex_gain_loss_source_idx").on(
      table.sourceEntityType,
      table.sourceEntityId
    ),
    index("forex_gain_loss_org_type_idx").on(
      table.organizationId,
      table.gainLossType
    ),
    index("forex_gain_loss_journal_idx").on(table.journalEntryId),
  ]
);
