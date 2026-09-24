DO $$ BEGIN
 CREATE TYPE "public"."currency_pair_status" AS ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."exchange_rate_source" AS ENUM('CENTRAL_BANK', 'MANUAL', 'API_FEED', 'COMMERCIAL_BANK');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."revaluation_status" AS ENUM('DRAFT', 'POSTED', 'REVERSED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."forex_gain_loss_type" AS ENUM('REALIZED', 'UNREALIZED');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN IF NOT EXISTS "iso_numeric_code" varchar(3);
--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN IF NOT EXISTS "exchange_rate_rounding" integer DEFAULT 4 NOT NULL;
--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN IF NOT EXISTS "display_format" varchar(50) DEFAULT 'symbol_prefix' NOT NULL;
--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN IF NOT EXISTS "is_operating_currency" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "currencies" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
--> statement-breakpoint
ALTER TABLE "journal_entries" ADD COLUMN IF NOT EXISTS "exchange_rate" numeric(18, 8) DEFAULT '1.00000000' NOT NULL;
--> statement-breakpoint
ALTER TABLE "journal_entries" ADD COLUMN IF NOT EXISTS "base_currency" varchar(3) DEFAULT 'BDT' NOT NULL;
--> statement-breakpoint
ALTER TABLE "journal_entries" ADD COLUMN IF NOT EXISTS "base_amount" numeric(18, 4) DEFAULT '0' NOT NULL;
--> statement-breakpoint
ALTER TABLE "journal_lines" ADD COLUMN IF NOT EXISTS "foreign_amount" numeric(18, 4) DEFAULT '0' NOT NULL;
--> statement-breakpoint
ALTER TABLE "journal_lines" ADD COLUMN IF NOT EXISTS "base_amount" numeric(18, 4) DEFAULT '0' NOT NULL;
--> statement-breakpoint
ALTER TABLE "journal_lines" ADD COLUMN IF NOT EXISTS "exchange_rate" numeric(18, 8) DEFAULT '1.00000000' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD COLUMN IF NOT EXISTS "exchange_rate" numeric(18, 8) DEFAULT '1.00000000' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD COLUMN IF NOT EXISTS "base_currency" varchar(3) DEFAULT 'BDT' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD COLUMN IF NOT EXISTS "base_total_amount" numeric(18, 4) DEFAULT '0.0000' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD COLUMN IF NOT EXISTS "base_paid_amount" numeric(18, 4) DEFAULT '0.0000' NOT NULL;
--> statement-breakpoint
ALTER TABLE "sales_invoices" ADD COLUMN IF NOT EXISTS "base_balance_amount" numeric(18, 4) DEFAULT '0.0000' NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "exchange_rates" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL REFERENCES "organizations"("id") ON DELETE cascade,
	"business_id" varchar(64) REFERENCES "businesses"("id") ON DELETE cascade,
	"from_currency" varchar(3) NOT NULL REFERENCES "currencies"("code") ON DELETE restrict,
	"to_currency" varchar(3) NOT NULL REFERENCES "currencies"("code") ON DELETE restrict,
	"rate" numeric(18, 8) NOT NULL,
	"inverse_rate" numeric(18, 8) NOT NULL,
	"source" "exchange_rate_source" DEFAULT 'CENTRAL_BANK' NOT NULL,
	"source_reference" varchar(255),
	"effective_date" timestamp with time zone DEFAULT now() NOT NULL,
	"expiry_date" timestamp with time zone,
	"status" "currency_pair_status" DEFAULT 'ACTIVE' NOT NULL,
	"created_by" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "exchange_rates_org_pair_idx" ON "exchange_rates" ("organization_id","from_currency","to_currency");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "exchange_rates_effective_date_idx" ON "exchange_rates" ("effective_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "exchange_rates_status_idx" ON "exchange_rates" ("status");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "currency_conversions" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL REFERENCES "organizations"("id") ON DELETE cascade,
	"business_id" varchar(64) REFERENCES "businesses"("id") ON DELETE cascade,
	"branch_id" varchar(64) REFERENCES "branches"("id") ON DELETE set null,
	"source_entity_type" varchar(64) NOT NULL,
	"source_entity_id" varchar(64) NOT NULL,
	"from_currency" varchar(3) NOT NULL REFERENCES "currencies"("code") ON DELETE restrict,
	"to_currency" varchar(3) NOT NULL REFERENCES "currencies"("code") ON DELETE restrict,
	"from_amount" numeric(18, 4) NOT NULL,
	"exchange_rate" numeric(18, 8) NOT NULL,
	"converted_amount" numeric(18, 4) NOT NULL,
	"rate_source" "exchange_rate_source" DEFAULT 'CENTRAL_BANK' NOT NULL,
	"rate_date" timestamp with time zone DEFAULT now() NOT NULL,
	"conversion_purpose" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "currency_conversions_source_idx" ON "currency_conversions" ("source_entity_type","source_entity_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "currency_conversions_org_date_idx" ON "currency_conversions" ("organization_id","rate_date");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "currency_revaluations" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL REFERENCES "organizations"("id") ON DELETE cascade,
	"business_id" varchar(64) NOT NULL REFERENCES "businesses"("id") ON DELETE cascade,
	"revaluation_number" varchar(64) NOT NULL,
	"accounting_period_id" varchar(64) REFERENCES "accounting_periods"("id") ON DELETE restrict,
	"cutoff_date" timestamp with time zone NOT NULL,
	"status" "revaluation_status" DEFAULT 'DRAFT' NOT NULL,
	"total_accounts_revalued" integer DEFAULT 0 NOT NULL,
	"total_unrealized_gain_base" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"total_unrealized_loss_base" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"net_unrealized_gain_loss_base" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"journal_entry_id" varchar(64) REFERENCES "journal_entries"("id") ON DELETE set null,
	"reversal_journal_entry_id" varchar(64) REFERENCES "journal_entries"("id") ON DELETE set null,
	"revalued_by" varchar(64),
	"approved_by" varchar(64),
	"posted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "currency_revaluations_biz_num_idx" ON "currency_revaluations" ("business_id","revaluation_number");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "currency_revaluations_period_idx" ON "currency_revaluations" ("accounting_period_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "currency_revaluations_status_idx" ON "currency_revaluations" ("status");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "forex_gain_loss_entries" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL REFERENCES "organizations"("id") ON DELETE cascade,
	"business_id" varchar(64) NOT NULL REFERENCES "businesses"("id") ON DELETE cascade,
	"branch_id" varchar(64) REFERENCES "branches"("id") ON DELETE set null,
	"source_entity_type" varchar(64) NOT NULL,
	"source_entity_id" varchar(64) NOT NULL,
	"party_id" varchar(64),
	"party_type" varchar(32),
	"journal_entry_id" varchar(64) REFERENCES "journal_entries"("id") ON DELETE set null,
	"revaluation_id" varchar(64) REFERENCES "currency_revaluations"("id") ON DELETE set null,
	"gain_loss_type" "forex_gain_loss_type" DEFAULT 'REALIZED' NOT NULL,
	"foreign_currency" varchar(3) NOT NULL REFERENCES "currencies"("code") ON DELETE restrict,
	"foreign_amount" numeric(18, 4) NOT NULL,
	"booking_exchange_rate" numeric(18, 8) NOT NULL,
	"settlement_exchange_rate" numeric(18, 8) NOT NULL,
	"base_booked_amount" numeric(18, 4) NOT NULL,
	"base_settled_amount" numeric(18, 4) NOT NULL,
	"gain_loss_base_amount" numeric(18, 4) NOT NULL,
	"gl_account_id" varchar(64) REFERENCES "accounts"("id") ON DELETE restrict,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "forex_gain_loss_source_idx" ON "forex_gain_loss_entries" ("source_entity_type","source_entity_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "forex_gain_loss_org_type_idx" ON "forex_gain_loss_entries" ("organization_id","gain_loss_type");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "forex_gain_loss_journal_idx" ON "forex_gain_loss_entries" ("journal_entry_id");
