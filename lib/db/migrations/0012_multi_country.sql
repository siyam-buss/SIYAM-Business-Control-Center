DO $$ BEGIN
 CREATE TYPE "public"."accounting_standard_type" AS ENUM('BFRS', 'IFRS', 'US_GAAP', 'UK_GAAP', 'SFRS');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."tax_framework_type" AS ENUM('VAT', 'GST', 'SALES_TAX', 'NONE');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."number_system_type" AS ENUM('LAKH_CRORE', 'MILLION_BILLION');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."date_format_type" AS ENUM('DD_MM_YYYY', 'MM_DD_YYYY', 'YYYY_MM_DD');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."subdivision_type" AS ENUM('DIVISION', 'DISTRICT', 'STATE', 'PROVINCE', 'EMIRATE');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "countries" (
	"code" varchar(2) PRIMARY KEY NOT NULL,
	"alpha3_code" varchar(3) NOT NULL UNIQUE,
	"numeric_code" varchar(3),
	"name" varchar(100) NOT NULL UNIQUE,
	"official_name" varchar(200),
	"default_currency_code" varchar(3) NOT NULL REFERENCES "currencies"("code") ON DELETE restrict,
	"default_timezone" varchar(100) NOT NULL,
	"default_language_code" varchar(10) NOT NULL,
	"phone_country_code" varchar(10),
	"is_operating_country" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "countries_is_operating_idx" ON "countries" ("is_operating_country");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "countries_currency_idx" ON "countries" ("default_currency_code");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "country_localization_rules" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_code" varchar(2) NOT NULL UNIQUE REFERENCES "countries"("code") ON DELETE cascade,
	"date_format" "date_format_type" DEFAULT 'DD_MM_YYYY' NOT NULL,
	"time_format" varchar(10) DEFAULT '24H' NOT NULL,
	"number_system" "number_system_type" DEFAULT 'MILLION_BILLION' NOT NULL,
	"decimal_separator" varchar(1) DEFAULT '.' NOT NULL,
	"thousand_separator" varchar(1) DEFAULT ',' NOT NULL,
	"address_format" varchar(64) NOT NULL,
	"weekends" text DEFAULT '["SATURDAY","SUNDAY"]' NOT NULL,
	"working_hours_per_week" numeric(5, 2) DEFAULT '48.00' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "country_localization_country_idx" ON "country_localization_rules" ("country_code");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "country_accounting_standards" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_code" varchar(2) NOT NULL UNIQUE REFERENCES "countries"("code") ON DELETE cascade,
	"primary_standard" "accounting_standard_type" NOT NULL,
	"local_standard_name" varchar(150),
	"statutory_fiscal_year_start_month" integer DEFAULT 1 NOT NULL,
	"statutory_fiscal_year_start_day" integer DEFAULT 1 NOT NULL,
	"fiscal_year_naming" varchar(20) DEFAULT 'CALENDAR' NOT NULL,
	"mandatory_statement_types" text,
	"mandatory_inventory_valuation" varchar(30) DEFAULT 'FIFO' NOT NULL,
	"depreciation_method_default" varchar(30) DEFAULT 'STRAIGHT_LINE' NOT NULL,
	"statutory_retention_years" integer DEFAULT 7 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "country_accounting_standard_idx" ON "country_accounting_standards" ("primary_standard");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "country_tax_frameworks" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_code" varchar(2) NOT NULL UNIQUE REFERENCES "countries"("code") ON DELETE cascade,
	"tax_system_type" "tax_framework_type" DEFAULT 'VAT' NOT NULL,
	"tax_authority_name" varchar(150) NOT NULL,
	"tax_authority_code" varchar(30) NOT NULL,
	"tax_identification_label" varchar(50) NOT NULL,
	"tax_identification_regex" varchar(255),
	"standard_tax_rate" numeric(7, 4) DEFAULT '0.0000' NOT NULL,
	"withholding_tax_applicable" boolean DEFAULT false NOT NULL,
	"electronic_invoicing_mandate" boolean DEFAULT false NOT NULL,
	"invoice_naming_convention" varchar(100),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "country_tax_system_idx" ON "country_tax_frameworks" ("tax_system_type");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "country_subdivisions" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_code" varchar(2) NOT NULL REFERENCES "countries"("code") ON DELETE cascade,
	"code" varchar(20) NOT NULL,
	"name" varchar(100) NOT NULL,
	"type" "subdivision_type" NOT NULL,
	"parent_subdivision_id" varchar(64) REFERENCES "country_subdivisions"("id") ON DELETE cascade,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "country_subdivisions_code_idx" ON "country_subdivisions" ("country_code", "code");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "country_subdivisions_parent_idx" ON "country_subdivisions" ("parent_subdivision_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "country_subdivisions_type_idx" ON "country_subdivisions" ("type");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "organization_country_settings" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL REFERENCES "organizations"("id") ON DELETE cascade,
	"country_code" varchar(2) NOT NULL REFERENCES "countries"("code") ON DELETE cascade,
	"is_primary_country" boolean DEFAULT false NOT NULL,
	"local_registration_number" varchar(100),
	"local_tax_identifier" varchar(100),
	"custom_fiscal_year_start_month" integer,
	"custom_accounting_standard" "accounting_standard_type",
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "org_country_settings_unique_idx" ON "organization_country_settings" ("organization_id", "country_code");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "org_country_settings_primary_idx" ON "organization_country_settings" ("organization_id", "is_primary_country");
--> statement-breakpoint
-- Ensure operating currencies exist in currencies table for foreign key integrity
INSERT INTO "currencies" ("code", "name", "minor_unit", "symbol", "is_base", "active", "iso_numeric_code", "is_operating_currency")
VALUES
  ('BDT', 'Bangladeshi Taka', 2, '৳', true, true, '050', true),
  ('USD', 'United States Dollar', 2, '$', false, true, '840', true),
  ('GBP', 'British Pound Sterling', 2, '£', false, true, '826', true),
  ('AED', 'United Arab Emirates Dirham', 2, 'د.إ', false, true, '784', true),
  ('SGD', 'Singapore Dollar', 2, 'S$', false, true, '702', true)
ON CONFLICT ("code") DO UPDATE SET
  "is_operating_currency" = true;
--> statement-breakpoint
-- Seed the 5 initial countries with full compliance specifications
INSERT INTO "countries" ("code", "alpha3_code", "numeric_code", "name", "official_name", "default_currency_code", "default_timezone", "default_language_code", "phone_country_code", "is_operating_country", "is_active")
VALUES
  ('BD', 'BGD', '050', 'Bangladesh', 'People''s Republic of Bangladesh', 'BDT', 'Asia/Dhaka', 'bn', '+880', true, true),
  ('US', 'USA', '840', 'United States', 'United States of America', 'USD', 'America/New_York', 'en-US', '+1', true, true),
  ('GB', 'GBR', '826', 'United Kingdom', 'United Kingdom of Great Britain and Northern Ireland', 'GBP', 'Europe/London', 'en-GB', '+44', true, true),
  ('AE', 'ARE', '784', 'United Arab Emirates', 'United Arab Emirates', 'AED', 'Asia/Dubai', 'ar-AE', '+971', true, true),
  ('SG', 'SGP', '702', 'Singapore', 'Republic of Singapore', 'SGD', 'Asia/Singapore', 'en-SG', '+65', true, true)
ON CONFLICT ("code") DO UPDATE SET
  "alpha3_code" = EXCLUDED."alpha3_code",
  "numeric_code" = EXCLUDED."numeric_code",
  "name" = EXCLUDED."name",
  "official_name" = EXCLUDED."official_name",
  "default_currency_code" = EXCLUDED."default_currency_code",
  "default_timezone" = EXCLUDED."default_timezone",
  "default_language_code" = EXCLUDED."default_language_code",
  "phone_country_code" = EXCLUDED."phone_country_code",
  "is_operating_country" = EXCLUDED."is_operating_country",
  "is_active" = EXCLUDED."is_active",
  "updated_at" = now();
--> statement-breakpoint
-- Seed Localization Rules
INSERT INTO "country_localization_rules" ("country_code", "date_format", "time_format", "number_system", "decimal_separator", "thousand_separator", "address_format", "weekends", "working_hours_per_week")
VALUES
  ('BD', 'DD_MM_YYYY', '12H', 'LAKH_CRORE', '.', ',', 'VILLAGE_THANA_DISTRICT_DIVISION', '["FRIDAY", "SATURDAY"]', 48.00),
  ('US', 'MM_DD_YYYY', '12H', 'MILLION_BILLION', '.', ',', 'STREET_CITY_STATE_ZIP', '["SATURDAY", "SUNDAY"]', 40.00),
  ('GB', 'DD_MM_YYYY', '24H', 'MILLION_BILLION', '.', ',', 'STREET_TOWN_COUNTY_POSTCODE', '["SATURDAY", "SUNDAY"]', 37.50),
  ('AE', 'DD_MM_YYYY', '12H', 'MILLION_BILLION', '.', ',', 'BUILDING_STREET_EMIRATE', '["SATURDAY", "SUNDAY"]', 48.00),
  ('SG', 'DD_MM_YYYY', '24H', 'MILLION_BILLION', '.', ',', 'POSTAL_BLOCK_STREET', '["SATURDAY", "SUNDAY"]', 44.00)
ON CONFLICT ("country_code") DO UPDATE SET
  "date_format" = EXCLUDED."date_format",
  "time_format" = EXCLUDED."time_format",
  "number_system" = EXCLUDED."number_system",
  "decimal_separator" = EXCLUDED."decimal_separator",
  "thousand_separator" = EXCLUDED."thousand_separator",
  "address_format" = EXCLUDED."address_format",
  "weekends" = EXCLUDED."weekends",
  "working_hours_per_week" = EXCLUDED."working_hours_per_week",
  "updated_at" = now();
--> statement-breakpoint
-- Seed Accounting Standards
INSERT INTO "country_accounting_standards" ("country_code", "primary_standard", "local_standard_name", "statutory_fiscal_year_start_month", "statutory_fiscal_year_start_day", "fiscal_year_naming", "mandatory_statement_types", "mandatory_inventory_valuation", "depreciation_method_default", "statutory_retention_years")
VALUES
  ('BD', 'BFRS', 'Bangladesh Financial Reporting Standards (BFRS / BAS)', 7, 1, 'SPLIT_YEAR', '["BALANCE_SHEET", "PROFIT_LOSS", "CASH_FLOW", "CHANGES_IN_EQUITY"]', 'FIFO', 'STRAIGHT_LINE', 7),
  ('US', 'US_GAAP', 'US Generally Accepted Accounting Principles (US GAAP)', 1, 1, 'CALENDAR', '["BALANCE_SHEET", "INCOME_STATEMENT", "CASH_FLOW", "STOCKHOLDERS_EQUITY"]', 'FIFO', 'MACRS_STRAIGHT_LINE', 7),
  ('GB', 'UK_GAAP', 'UK GAAP (FRS 102)', 4, 6, 'SPLIT_YEAR', '["BALANCE_SHEET", "PROFIT_LOSS", "CASH_FLOW", "CHANGES_IN_EQUITY"]', 'FIFO', 'STRAIGHT_LINE', 6),
  ('AE', 'IFRS', 'International Financial Reporting Standards (IFRS)', 1, 1, 'CALENDAR', '["BALANCE_SHEET", "STATEMENT_OF_COMPREHENSIVE_INCOME", "CASH_FLOW", "CHANGES_IN_EQUITY"]', 'WEIGHTED_AVERAGE', 'STRAIGHT_LINE', 5),
  ('SG', 'SFRS', 'Singapore Financial Reporting Standards (SFRS)', 1, 1, 'CALENDAR', '["BALANCE_SHEET", "PROFIT_LOSS", "CASH_FLOW", "CHANGES_IN_EQUITY"]', 'FIFO', 'STRAIGHT_LINE', 5)
ON CONFLICT ("country_code") DO UPDATE SET
  "primary_standard" = EXCLUDED."primary_standard",
  "local_standard_name" = EXCLUDED."local_standard_name",
  "statutory_fiscal_year_start_month" = EXCLUDED."statutory_fiscal_year_start_month",
  "statutory_fiscal_year_start_day" = EXCLUDED."statutory_fiscal_year_start_day",
  "fiscal_year_naming" = EXCLUDED."fiscal_year_naming",
  "mandatory_statement_types" = EXCLUDED."mandatory_statement_types",
  "mandatory_inventory_valuation" = EXCLUDED."mandatory_inventory_valuation",
  "depreciation_method_default" = EXCLUDED."depreciation_method_default",
  "statutory_retention_years" = EXCLUDED."statutory_retention_years",
  "updated_at" = now();
--> statement-breakpoint
-- Seed Tax Frameworks
INSERT INTO "country_tax_frameworks" ("country_code", "tax_system_type", "tax_authority_name", "tax_authority_code", "tax_identification_label", "tax_identification_regex", "standard_tax_rate", "withholding_tax_applicable", "electronic_invoicing_mandate", "invoice_naming_convention")
VALUES
  ('BD', 'VAT', 'National Board of Revenue (NBR)', 'NBR', 'BIN / TIN', '^[0-9]{9,13}$', 15.0000, true, true, 'Mushak 6.3'),
  ('US', 'SALES_TAX', 'Internal Revenue Service (IRS) & State Revenue Departments', 'IRS', 'EIN / SSN', '^[0-9]{2}-[0-9]{7}$', 0.0000, true, false, 'Sales Tax Invoice'),
  ('GB', 'VAT', 'HM Revenue & Customs (HMRC)', 'HMRC', 'VAT Registration Number', '^GB[0-9]{9}$', 20.0000, false, true, 'VAT Invoice'),
  ('AE', 'VAT', 'Federal Tax Authority (FTA)', 'FTA', 'TRN (Tax Registration Number)', '^[0-9]{15}$', 5.0000, false, true, 'Tax Invoice'),
  ('SG', 'GST', 'Inland Revenue Authority of Singapore (IRAS)', 'IRAS', 'UEN / GST Registration Number', '^[0-9]{8,9}[A-Z]$', 9.0000, true, true, 'Tax Invoice')
ON CONFLICT ("country_code") DO UPDATE SET
  "tax_system_type" = EXCLUDED."tax_system_type",
  "tax_authority_name" = EXCLUDED."tax_authority_name",
  "tax_authority_code" = EXCLUDED."tax_authority_code",
  "tax_identification_label" = EXCLUDED."tax_identification_label",
  "tax_identification_regex" = EXCLUDED."tax_identification_regex",
  "standard_tax_rate" = EXCLUDED."standard_tax_rate",
  "withholding_tax_applicable" = EXCLUDED."withholding_tax_applicable",
  "electronic_invoicing_mandate" = EXCLUDED."electronic_invoicing_mandate",
  "invoice_naming_convention" = EXCLUDED."invoice_naming_convention",
  "updated_at" = now();
--> statement-breakpoint
-- Seed Bangladesh 8 Administrative Divisions
INSERT INTO "country_subdivisions" ("id", "country_code", "code", "name", "type")
VALUES
  ('subdiv-bd-dha', 'BD', 'BD-DHA', 'Dhaka Division', 'DIVISION'),
  ('subdiv-bd-ctg', 'BD', 'BD-CTG', 'Chattogram Division', 'DIVISION'),
  ('subdiv-bd-raj', 'BD', 'BD-RAJ', 'Rajshahi Division', 'DIVISION'),
  ('subdiv-bd-khu', 'BD', 'BD-KHU', 'Khulna Division', 'DIVISION'),
  ('subdiv-bd-bar', 'BD', 'BD-BAR', 'Barishal Division', 'DIVISION'),
  ('subdiv-bd-syl', 'BD', 'BD-SYL', 'Sylhet Division', 'DIVISION'),
  ('subdiv-bd-ran', 'BD', 'BD-RAN', 'Rangpur Division', 'DIVISION'),
  ('subdiv-bd-mym', 'BD', 'BD-MYM', 'Mymensingh Division', 'DIVISION')
ON CONFLICT ("country_code", "code") DO UPDATE SET
  "name" = EXCLUDED."name",
  "type" = EXCLUDED."type";
--> statement-breakpoint
-- Seed Key Bangladesh Districts under Parent Divisions
INSERT INTO "country_subdivisions" ("id", "country_code", "code", "name", "type", "parent_subdivision_id")
VALUES
  ('subdiv-bd-dist-dha', 'BD', 'BD-13', 'Dhaka District', 'DISTRICT', 'subdiv-bd-dha'),
  ('subdiv-bd-dist-gaz', 'BD', 'BD-18', 'Gazipur District', 'DISTRICT', 'subdiv-bd-dha'),
  ('subdiv-bd-dist-nar', 'BD', 'BD-40', 'Narayanganj District', 'DISTRICT', 'subdiv-bd-dha'),
  ('subdiv-bd-dist-ctg', 'BD', 'BD-10', 'Chattogram District', 'DISTRICT', 'subdiv-bd-ctg'),
  ('subdiv-bd-dist-cox', 'BD', 'BD-11', 'Cox''s Bazar District', 'DISTRICT', 'subdiv-bd-ctg'),
  ('subdiv-bd-dist-raj', 'BD', 'BD-54', 'Rajshahi District', 'DISTRICT', 'subdiv-bd-raj'),
  ('subdiv-bd-dist-bog', 'BD', 'BD-03', 'Bogura District', 'DISTRICT', 'subdiv-bd-raj'),
  ('subdiv-bd-dist-din', 'BD', 'BD-14', 'Dinajpur District', 'DISTRICT', 'subdiv-bd-ran'),
  ('subdiv-bd-dist-ran', 'BD', 'BD-55', 'Rangpur District', 'DISTRICT', 'subdiv-bd-ran'),
  ('subdiv-bd-dist-khu', 'BD', 'BD-27', 'Khulna District', 'DISTRICT', 'subdiv-bd-khu'),
  ('subdiv-bd-dist-jes', 'BD', 'BD-23', 'Jashore District', 'DISTRICT', 'subdiv-bd-khu'),
  ('subdiv-bd-dist-syl', 'BD', 'BD-60', 'Sylhet District', 'DISTRICT', 'subdiv-bd-syl'),
  ('subdiv-bd-dist-bar', 'BD', 'BD-06', 'Barishal District', 'DISTRICT', 'subdiv-bd-bar'),
  ('subdiv-bd-dist-mym', 'BD', 'BD-39', 'Mymensingh District', 'DISTRICT', 'subdiv-bd-mym')
ON CONFLICT ("country_code", "code") DO UPDATE SET
  "name" = EXCLUDED."name",
  "type" = EXCLUDED."type",
  "parent_subdivision_id" = EXCLUDED."parent_subdivision_id";
--> statement-breakpoint
-- Extend businesses table with country_code (Default 'BD' for backward compatibility)
ALTER TABLE "businesses" ADD COLUMN IF NOT EXISTS "country_code" varchar(2) DEFAULT 'BD' NOT NULL REFERENCES "countries"("code") ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "businesses_country_idx" ON "businesses" ("country_code");
--> statement-breakpoint
-- Extend branches table with country_code (Default 'BD' for backward compatibility)
ALTER TABLE "branches" ADD COLUMN IF NOT EXISTS "country_code" varchar(2) DEFAULT 'BD' NOT NULL REFERENCES "countries"("code") ON DELETE restrict;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "branches_country_idx" ON "branches" ("country_code");
--> statement-breakpoint
-- Ensure existing businesses and branches have country_code set to 'BD'
UPDATE "businesses" SET "country_code" = 'BD' WHERE "country_code" IS NULL;
--> statement-breakpoint
UPDATE "branches" SET "country_code" = 'BD' WHERE "country_code" IS NULL;
--> statement-breakpoint
-- Seed primary organization country setting for SIYAM Group
INSERT INTO "organization_country_settings" ("organization_id", "country_code", "is_primary_country", "local_registration_number", "local_tax_identifier")
SELECT "id", 'BD', true, 'REG-BD-SIYAM-001', 'BIN-1002938471'
FROM "organizations"
WHERE "id" = '00000000-0000-4000-8000-000000000001'
ON CONFLICT ("organization_id", "country_code") DO UPDATE SET
  "is_primary_country" = EXCLUDED."is_primary_country",
  "local_registration_number" = EXCLUDED."local_registration_number",
  "local_tax_identifier" = EXCLUDED."local_tax_identifier",
  "updated_at" = now();
