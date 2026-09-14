CREATE TYPE "public"."journal_entry_status" AS ENUM('DRAFT', 'POSTED', 'REVERSED');--> statement-breakpoint
CREATE TABLE "journal_entries" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64),
	"entry_number" varchar(64) NOT NULL,
	"entry_date" timestamp with time zone NOT NULL,
	"period_id" varchar(64) NOT NULL,
	"status" "journal_entry_status" DEFAULT 'DRAFT' NOT NULL,
	"description" text NOT NULL,
	"currency" varchar(3) DEFAULT 'BDT' NOT NULL,
	"total_debit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_credit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"is_immutable" boolean DEFAULT false NOT NULL,
	"posted_at" timestamp with time zone,
	"posted_by" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journal_lines" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"journal_entry_id" varchar(64) NOT NULL,
	"account_id" varchar(64) NOT NULL,
	"branch_id" varchar(64),
	"warehouse_id" varchar(64),
	"debit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"credit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"description" text,
	"line_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_period_id_accounting_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."accounting_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_lines" ADD CONSTRAINT "journal_lines_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "journal_entries_business_number_idx" ON "journal_entries" USING btree ("business_id","entry_number");--> statement-breakpoint
CREATE INDEX "journal_entries_business_idx" ON "journal_entries" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "journal_entries_date_idx" ON "journal_entries" USING btree ("entry_date");--> statement-breakpoint
CREATE INDEX "journal_entries_status_idx" ON "journal_entries" USING btree ("status");--> statement-breakpoint
CREATE INDEX "journal_lines_entry_idx" ON "journal_lines" USING btree ("journal_entry_id");--> statement-breakpoint
CREATE INDEX "journal_lines_account_idx" ON "journal_lines" USING btree ("account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_business_code_idx" ON "accounts" USING btree ("business_id","code");--> statement-breakpoint
CREATE INDEX "accounts_business_idx" ON "accounts" USING btree ("business_id");--> statement-breakpoint
CREATE UNIQUE INDEX "business_documents_business_number_idx" ON "business_documents" USING btree ("business_id","document_number");--> statement-breakpoint
CREATE INDEX "business_documents_business_idx" ON "business_documents" USING btree ("business_id");--> statement-breakpoint
CREATE INDEX "business_documents_status_idx" ON "business_documents" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "numbering_sequences_biz_doc_year_idx" ON "numbering_sequences" USING btree ("business_id","document_type","fiscal_year");