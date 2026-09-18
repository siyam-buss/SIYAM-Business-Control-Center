CREATE TYPE "public"."bank_reconciliation_status" AS ENUM('DRAFT', 'RECONCILED', 'LOCKED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."bank_statement_line_match_status" AS ENUM('UNMATCHED', 'MATCHED', 'MANUALLY_CLEARED');--> statement-breakpoint
CREATE TYPE "public"."bank_statement_status" AS ENUM('DRAFT', 'IMPORTED', 'RECONCILED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."period_closing_status" AS ENUM('CLOSED', 'LOCKED', 'REOPENED');--> statement-breakpoint
CREATE TYPE "public"."period_closing_type" AS ENUM('MONTH_END', 'QUARTER_END', 'YEAR_END');--> statement-breakpoint
CREATE TABLE "account_period_balances" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"period_id" varchar(64) NOT NULL,
	"account_id" varchar(64) NOT NULL,
	"opening_debit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"opening_credit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"period_debit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"period_credit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"closing_debit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"closing_credit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"net_balance" numeric(18, 4) DEFAULT '0' NOT NULL,
	"last_calculated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_reconciliation" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"bank_account_id" varchar(64) NOT NULL,
	"statement_id" varchar(64),
	"reconciliation_number" varchar(64) NOT NULL,
	"statement_date" timestamp with time zone NOT NULL,
	"statement_ending_balance" numeric(18, 4) DEFAULT '0' NOT NULL,
	"gl_ending_balance" numeric(18, 4) DEFAULT '0' NOT NULL,
	"reconciled_balance" numeric(18, 4) DEFAULT '0' NOT NULL,
	"difference" numeric(18, 4) DEFAULT '0' NOT NULL,
	"status" "bank_reconciliation_status" DEFAULT 'DRAFT' NOT NULL,
	"reconciled_by" varchar(64),
	"reconciled_at" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_statement_lines" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bank_statement_id" varchar(64) NOT NULL,
	"transaction_date" timestamp with time zone NOT NULL,
	"value_date" timestamp with time zone,
	"description" text NOT NULL,
	"reference" varchar(128),
	"amount" numeric(18, 4) NOT NULL,
	"match_status" "bank_statement_line_match_status" DEFAULT 'UNMATCHED' NOT NULL,
	"matched_journal_line_id" varchar(64),
	"reconciliation_id" varchar(64),
	"reconciled_at" timestamp with time zone,
	"line_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bank_statements" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"bank_account_id" varchar(64) NOT NULL,
	"statement_number" varchar(64) NOT NULL,
	"start_date" timestamp with time zone NOT NULL,
	"end_date" timestamp with time zone NOT NULL,
	"opening_balance" numeric(18, 4) DEFAULT '0' NOT NULL,
	"closing_balance" numeric(18, 4) DEFAULT '0' NOT NULL,
	"status" "bank_statement_status" DEFAULT 'DRAFT' NOT NULL,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "period_closing_snapshots" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"period_id" varchar(64) NOT NULL,
	"closing_type" "period_closing_type" DEFAULT 'MONTH_END' NOT NULL,
	"status" "period_closing_status" DEFAULT 'CLOSED' NOT NULL,
	"total_revenue" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_cogs" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_expense" numeric(18, 4) DEFAULT '0' NOT NULL,
	"net_profit_loss" numeric(18, 4) DEFAULT '0' NOT NULL,
	"retained_earnings_entry_id" varchar(64),
	"closed_by" varchar(64) NOT NULL,
	"closed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account_period_balances" ADD CONSTRAINT "account_period_balances_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_period_balances" ADD CONSTRAINT "account_period_balances_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_period_balances" ADD CONSTRAINT "account_period_balances_period_id_accounting_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."accounting_periods"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_period_balances" ADD CONSTRAINT "account_period_balances_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_reconciliation" ADD CONSTRAINT "bank_reconciliation_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_reconciliation" ADD CONSTRAINT "bank_reconciliation_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_reconciliation" ADD CONSTRAINT "bank_reconciliation_bank_account_id_bank_accounts_id_fk" FOREIGN KEY ("bank_account_id") REFERENCES "public"."bank_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_reconciliation" ADD CONSTRAINT "bank_reconciliation_statement_id_bank_statements_id_fk" FOREIGN KEY ("statement_id") REFERENCES "public"."bank_statements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_statement_lines" ADD CONSTRAINT "bank_statement_lines_bank_statement_id_bank_statements_id_fk" FOREIGN KEY ("bank_statement_id") REFERENCES "public"."bank_statements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_statement_lines" ADD CONSTRAINT "bank_statement_lines_matched_journal_line_id_journal_lines_id_fk" FOREIGN KEY ("matched_journal_line_id") REFERENCES "public"."journal_lines"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_statement_lines" ADD CONSTRAINT "bank_statement_lines_reconciliation_id_bank_reconciliation_id_fk" FOREIGN KEY ("reconciliation_id") REFERENCES "public"."bank_reconciliation"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_statements" ADD CONSTRAINT "bank_statements_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_statements" ADD CONSTRAINT "bank_statements_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank_statements" ADD CONSTRAINT "bank_statements_bank_account_id_bank_accounts_id_fk" FOREIGN KEY ("bank_account_id") REFERENCES "public"."bank_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "period_closing_snapshots" ADD CONSTRAINT "period_closing_snapshots_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "period_closing_snapshots" ADD CONSTRAINT "period_closing_snapshots_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "period_closing_snapshots" ADD CONSTRAINT "period_closing_snapshots_period_id_accounting_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."accounting_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "period_closing_snapshots" ADD CONSTRAINT "period_closing_snapshots_retained_earnings_entry_id_journal_entries_id_fk" FOREIGN KEY ("retained_earnings_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_period_balances_biz_period_acc_idx" ON "account_period_balances" USING btree ("business_id","period_id","account_id");--> statement-breakpoint
CREATE INDEX "account_period_balances_period_idx" ON "account_period_balances" USING btree ("period_id");--> statement-breakpoint
CREATE INDEX "account_period_balances_account_idx" ON "account_period_balances" USING btree ("account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "bank_rec_business_number_idx" ON "bank_reconciliation" USING btree ("business_id","reconciliation_number");--> statement-breakpoint
CREATE INDEX "bank_rec_bank_account_idx" ON "bank_reconciliation" USING btree ("bank_account_id");--> statement-breakpoint
CREATE INDEX "bank_rec_status_idx" ON "bank_reconciliation" USING btree ("status");--> statement-breakpoint
CREATE INDEX "bank_statement_lines_stmt_idx" ON "bank_statement_lines" USING btree ("bank_statement_id");--> statement-breakpoint
CREATE INDEX "bank_statement_lines_matched_journal_idx" ON "bank_statement_lines" USING btree ("matched_journal_line_id");--> statement-breakpoint
CREATE INDEX "bank_statement_lines_rec_idx" ON "bank_statement_lines" USING btree ("reconciliation_id");--> statement-breakpoint
CREATE INDEX "bank_statement_lines_match_status_idx" ON "bank_statement_lines" USING btree ("match_status");--> statement-breakpoint
CREATE UNIQUE INDEX "bank_statements_business_stmt_num_idx" ON "bank_statements" USING btree ("business_id","bank_account_id","statement_number");--> statement-breakpoint
CREATE INDEX "bank_statements_bank_account_idx" ON "bank_statements" USING btree ("bank_account_id");--> statement-breakpoint
CREATE INDEX "bank_statements_date_idx" ON "bank_statements" USING btree ("start_date","end_date");--> statement-breakpoint
CREATE UNIQUE INDEX "period_closing_biz_period_type_idx" ON "period_closing_snapshots" USING btree ("business_id","period_id","closing_type");--> statement-breakpoint
CREATE INDEX "period_closing_period_idx" ON "period_closing_snapshots" USING btree ("period_id");--> statement-breakpoint
CREATE INDEX "period_closing_status_idx" ON "period_closing_snapshots" USING btree ("status");