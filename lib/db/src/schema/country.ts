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
import { currenciesTable } from "./accounting";

// ============================================================================
// V10 MULTI-COUNTRY ENUMS
// ============================================================================
export const accountingStandardTypeEnum = pgEnum("accounting_standard_type", [
  "BFRS",
  "IFRS",
  "US_GAAP",
  "UK_GAAP",
  "SFRS",
]);

export const taxFrameworkTypeEnum = pgEnum("tax_framework_type", [
  "VAT",
  "GST",
  "SALES_TAX",
  "NONE",
]);

export const numberSystemTypeEnum = pgEnum("number_system_type", [
  "LAKH_CRORE",
  "MILLION_BILLION",
]);

export const dateFormatTypeEnum = pgEnum("date_format_type", [
  "DD_MM_YYYY",
  "MM_DD_YYYY",
  "YYYY_MM_DD",
]);

export const subdivisionTypeEnum = pgEnum("subdivision_type", [
  "DIVISION",
  "DISTRICT",
  "STATE",
  "PROVINCE",
  "EMIRATE",
]);

// ============================================================================
// 1. COUNTRIES TABLE
// ============================================================================
export const countriesTable = pgTable(
  "countries",
  {
    code: varchar("code", { length: 2 }).primaryKey(), // ISO 3166-1 alpha-2 e.g. 'BD'
    alpha3Code: varchar("alpha3_code", { length: 3 }).notNull().unique(), // e.g. 'BGD'
    numericCode: varchar("numeric_code", { length: 3 }), // e.g. '050'
    name: varchar("name", { length: 100 }).notNull().unique(), // e.g. 'Bangladesh'
    officialName: varchar("official_name", { length: 200 }),
    defaultCurrencyCode: varchar("default_currency_code", { length: 3 })
      .notNull()
      .references(() => currenciesTable.code, { onDelete: "restrict" }),
    defaultTimezone: varchar("default_timezone", { length: 100 }).notNull(),
    defaultLanguageCode: varchar("default_language_code", { length: 10 }).notNull(),
    phoneCountryCode: varchar("phone_country_code", { length: 10 }),
    isOperatingCountry: boolean("is_operating_country").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("countries_is_operating_idx").on(table.isOperatingCountry),
    index("countries_currency_idx").on(table.defaultCurrencyCode),
  ]
);

// ============================================================================
// 2. COUNTRY LOCALIZATION RULES
// ============================================================================
export const countryLocalizationRulesTable = pgTable(
  "country_localization_rules",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    countryCode: varchar("country_code", { length: 2 })
      .notNull()
      .unique()
      .references(() => countriesTable.code, { onDelete: "cascade" }),
    dateFormat: dateFormatTypeEnum("date_format").notNull().default("DD_MM_YYYY"),
    timeFormat: varchar("time_format", { length: 10 }).notNull().default("24H"),
    numberSystem: numberSystemTypeEnum("number_system").notNull().default("MILLION_BILLION"),
    decimalSeparator: varchar("decimal_separator", { length: 1 }).notNull().default("."),
    thousandSeparator: varchar("thousand_separator", { length: 1 }).notNull().default(","),
    addressFormat: varchar("address_format", { length: 64 }).notNull(),
    weekends: text("weekends").notNull().default('["SATURDAY","SUNDAY"]'),
    workingHoursPerWeek: numeric("working_hours_per_week", { precision: 5, scale: 2 })
      .notNull()
      .default("48.00"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("country_localization_country_idx").on(table.countryCode),
  ]
);

// ============================================================================
// 3. COUNTRY ACCOUNTING STANDARDS
// ============================================================================
export const countryAccountingStandardsTable = pgTable(
  "country_accounting_standards",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    countryCode: varchar("country_code", { length: 2 })
      .notNull()
      .unique()
      .references(() => countriesTable.code, { onDelete: "cascade" }),
    primaryStandard: accountingStandardTypeEnum("primary_standard").notNull(),
    localStandardName: varchar("local_standard_name", { length: 150 }),
    statutoryFiscalYearStartMonth: integer("statutory_fiscal_year_start_month").notNull().default(1),
    statutoryFiscalYearStartDay: integer("statutory_fiscal_year_start_day").notNull().default(1),
    fiscalYearNaming: varchar("fiscal_year_naming", { length: 20 }).notNull().default("CALENDAR"),
    mandatoryStatementTypes: text("mandatory_statement_types"),
    mandatoryInventoryValuation: varchar("mandatory_inventory_valuation", { length: 30 })
      .notNull()
      .default("FIFO"),
    depreciationMethodDefault: varchar("depreciation_method_default", { length: 30 })
      .notNull()
      .default("STRAIGHT_LINE"),
    statutoryRetentionYears: integer("statutory_retention_years").notNull().default(7),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("country_accounting_standard_idx").on(table.primaryStandard),
  ]
);

// ============================================================================
// 4. COUNTRY TAX FRAMEWORKS
// ============================================================================
export const countryTaxFrameworksTable = pgTable(
  "country_tax_frameworks",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    countryCode: varchar("country_code", { length: 2 })
      .notNull()
      .unique()
      .references(() => countriesTable.code, { onDelete: "cascade" }),
    taxSystemType: taxFrameworkTypeEnum("tax_system_type").notNull().default("VAT"),
    taxAuthorityName: varchar("tax_authority_name", { length: 150 }).notNull(),
    taxAuthorityCode: varchar("tax_authority_code", { length: 30 }).notNull(),
    taxIdentificationLabel: varchar("tax_identification_label", { length: 50 }).notNull(),
    taxIdentificationRegex: varchar("tax_identification_regex", { length: 255 }),
    standardTaxRate: numeric("standard_tax_rate", { precision: 7, scale: 4 })
      .notNull()
      .default("0.0000"),
    withholdingTaxApplicable: boolean("withholding_tax_applicable").notNull().default(false),
    electronicInvoicingMandate: boolean("electronic_invoicing_mandate").notNull().default(false),
    invoiceNamingConvention: varchar("invoice_naming_convention", { length: 100 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("country_tax_system_idx").on(table.taxSystemType),
  ]
);

// ============================================================================
// 5. COUNTRY SUBDIVISIONS (Divisions, Districts, States, Emirates, Provinces)
// ============================================================================
export const countrySubdivisionsTable = pgTable(
  "country_subdivisions",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    countryCode: varchar("country_code", { length: 2 })
      .notNull()
      .references(() => countriesTable.code, { onDelete: "cascade" }),
    code: varchar("code", { length: 20 }).notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    type: subdivisionTypeEnum("type").notNull(),
    parentSubdivisionId: varchar("parent_subdivision_id", { length: 64 }).references(
      (): any => countrySubdivisionsTable.id,
      { onDelete: "cascade" }
    ),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("country_subdivisions_code_idx").on(table.countryCode, table.code),
    index("country_subdivisions_parent_idx").on(table.parentSubdivisionId),
    index("country_subdivisions_type_idx").on(table.type),
  ]
);

// ============================================================================
// 6. ORGANIZATION COUNTRY SETTINGS
// ============================================================================
export const organizationCountrySettingsTable = pgTable(
  "organization_country_settings",
  {
    id: varchar("id", { length: 64 })
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    countryCode: varchar("country_code", { length: 2 })
      .notNull()
      .references(() => countriesTable.code, { onDelete: "cascade" }),
    isPrimaryCountry: boolean("is_primary_country").notNull().default(false),
    localRegistrationNumber: varchar("local_registration_number", { length: 100 }),
    localTaxIdentifier: varchar("local_tax_identifier", { length: 100 }),
    customFiscalYearStartMonth: integer("custom_fiscal_year_start_month"),
    customAccountingStandard: accountingStandardTypeEnum("custom_accounting_standard"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("org_country_settings_unique_idx").on(table.organizationId, table.countryCode),
    index("org_country_settings_primary_idx").on(table.organizationId, table.isPrimaryCountry),
  ]
);

export type CountryRecord = typeof countriesTable.$inferSelect;
export type InsertCountry = typeof countriesTable.$inferInsert;
export type CountryLocalizationRecord = typeof countryLocalizationRulesTable.$inferSelect;
export type CountryAccountingStandardRecord = typeof countryAccountingStandardsTable.$inferSelect;
export type CountryTaxFrameworkRecord = typeof countryTaxFrameworksTable.$inferSelect;
export type CountrySubdivisionRecord = typeof countrySubdivisionsTable.$inferSelect;
export type OrganizationCountrySettingsRecord = typeof organizationCountrySettingsTable.$inferSelect;
