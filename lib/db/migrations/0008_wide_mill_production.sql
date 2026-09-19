CREATE TYPE "public"."batch_byproduct_type" AS ENUM('BRAN', 'HUSK', 'BROKEN_GRAIN', 'POWDER', 'OIL_CAKE', 'CHAFF', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."batch_cost_type" AS ENUM('DIRECT_LABOUR', 'ELECTRICITY', 'PROCESSING_OVERHEAD', 'PACKAGING_BAGS', 'DRYING_FUEL', 'MACHINE_MAINTENANCE', 'TRANSPORT_INWARD', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."batch_input_type" AS ENUM('RAW_MATERIAL', 'PACKAGING_MATERIAL', 'PROCESSING_AID', 'ADDITIVE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."batch_output_type" AS ENUM('MAIN_FINISHED_GOODS', 'SECONDARY_FINISHED_GOODS', 'REJECT_GRAIN');--> statement-breakpoint
CREATE TYPE "public"."batch_status" AS ENUM('DRAFT', 'ISSUED', 'IN_PROCESS', 'COMPLETED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."mill_status" AS ENUM('ACTIVE', 'INACTIVE', 'MAINTENANCE');--> statement-breakpoint
CREATE TYPE "public"."mill_type" AS ENUM('AUTO_RICE_MILL', 'SEMI_AUTO_RICE_MILL', 'FLOUR_MILL', 'FEED_MILL', 'CORN_MILL', 'GENERAL_PROCESSING');--> statement-breakpoint
CREATE TYPE "public"."nrv_source" AS ENUM('MARKET_PRICE', 'STANDARD_RATE', 'ZERO_VALUE', 'MANUAL_OVERRIDE');--> statement-breakpoint
CREATE TYPE "public"."product_quality_grade" AS ENUM('GRADE_A', 'GRADE_B', 'GRADE_C', 'STANDARD', 'PREMIUM', 'REJECT');--> statement-breakpoint
CREATE TYPE "public"."production_line_status" AS ENUM('OPERATIONAL', 'IDLE', 'MAINTENANCE', 'DECOMMISSIONED');--> statement-breakpoint
CREATE TYPE "public"."production_stage" AS ENUM('PRE_CLEANING', 'SOAKING_PARBOILING', 'DRYING', 'HUSKING', 'SEPARATION', 'POLISHING_SORTING', 'CLEANING_DESTONING', 'TEMPERING_CONDITIONING', 'BREAK_ROLLING', 'REDUCTION_SIEVING', 'HAMMER_MILLING', 'BATCH_MIXING', 'PELLETING_COOLING', 'PACKAGING', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."wastage_type" AS ENUM('MOISTURE_EVAPORATION', 'DUST_CHAFF', 'HULL_LOSS', 'SPILLAGE', 'FOREIGN_MATTER', 'GRINDING_LOSS', 'OTHER');--> statement-breakpoint
CREATE TABLE "batch_additional_costs" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"batch_id" varchar(64) NOT NULL,
	"cost_type" "batch_cost_type" NOT NULL,
	"description" text NOT NULL,
	"amount" numeric(18, 4) NOT NULL,
	"debit_account_id" varchar(64) NOT NULL,
	"credit_account_id" varchar(64) NOT NULL,
	"journal_entry_id" varchar(64),
	"production_line_id" varchar(64),
	"incurred_date" timestamp with time zone DEFAULT now() NOT NULL,
	"is_immutable" boolean DEFAULT false NOT NULL,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_batch_cost_amount_positive" CHECK ("batch_additional_costs"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "batch_byproducts" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"batch_id" varchar(64) NOT NULL,
	"byproduct_number" varchar(64) NOT NULL,
	"byproduct_type" "batch_byproduct_type" NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"destination_warehouse_id" varchar(64) NOT NULL,
	"stock_batch_id" varchar(64),
	"stock_movement_id" varchar(64),
	"journal_entry_id" varchar(64),
	"quantity_kg" numeric(18, 4) NOT NULL,
	"nrv_source" "nrv_source" DEFAULT 'MARKET_PRICE' NOT NULL,
	"unit_price_per_kg" numeric(18, 4) NOT NULL,
	"total_credit_value" numeric(18, 4) NOT NULL,
	"usage_intent" varchar(64) DEFAULT 'COMMERCIAL_SALE' NOT NULL,
	"is_immutable" boolean DEFAULT false NOT NULL,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_batch_byproduct_qty_positive" CHECK ("batch_byproducts"."quantity_kg" > 0),
	CONSTRAINT "chk_batch_byproduct_credit_non_negative" CHECK ("batch_byproducts"."total_credit_value" >= 0)
);
--> statement-breakpoint
CREATE TABLE "batch_inputs" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"batch_id" varchar(64) NOT NULL,
	"input_number" varchar(64) NOT NULL,
	"input_type" "batch_input_type" DEFAULT 'RAW_MATERIAL' NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"source_warehouse_id" varchar(64) NOT NULL,
	"stock_batch_id" varchar(64),
	"stock_movement_id" varchar(64),
	"journal_entry_id" varchar(64),
	"quantity_kg" numeric(18, 4) NOT NULL,
	"moisture_percentage" numeric(6, 2) DEFAULT '0',
	"unit_cost" numeric(18, 4) NOT NULL,
	"total_cost" numeric(18, 4) NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_immutable" boolean DEFAULT false NOT NULL,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_batch_input_qty_positive" CHECK ("batch_inputs"."quantity_kg" > 0),
	CONSTRAINT "chk_batch_input_cost_positive" CHECK ("batch_inputs"."total_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "batch_outputs" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"batch_id" varchar(64) NOT NULL,
	"output_number" varchar(64) NOT NULL,
	"output_type" "batch_output_type" DEFAULT 'MAIN_FINISHED_GOODS' NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"destination_warehouse_id" varchar(64) NOT NULL,
	"stock_batch_id" varchar(64),
	"stock_movement_id" varchar(64),
	"quantity_kg" numeric(18, 4) NOT NULL,
	"bag_count" integer DEFAULT 0,
	"bag_size_kg" numeric(10, 2) DEFAULT '50.00',
	"quality_grade" "product_quality_grade" DEFAULT 'GRADE_A' NOT NULL,
	"allocated_cost" numeric(18, 4) NOT NULL,
	"unit_cost_per_kg" numeric(18, 4) NOT NULL,
	"is_immutable" boolean DEFAULT false NOT NULL,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_batch_output_qty_positive" CHECK ("batch_outputs"."quantity_kg" > 0),
	CONSTRAINT "chk_batch_output_cost_positive" CHECK ("batch_outputs"."allocated_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "batch_wastage" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"batch_id" varchar(64) NOT NULL,
	"wastage_type" "wastage_type" NOT NULL,
	"quantity_kg" numeric(18, 4) NOT NULL,
	"is_normal_loss" boolean DEFAULT true NOT NULL,
	"abnormal_loss_expense" numeric(18, 4) DEFAULT '0' NOT NULL,
	"expense_account_id" varchar(64),
	"journal_entry_id" varchar(64),
	"notes" text,
	"is_immutable" boolean DEFAULT false NOT NULL,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_batch_wastage_qty_positive" CHECK ("batch_wastage"."quantity_kg" > 0)
);
--> statement-breakpoint
CREATE TABLE "mills" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"mill_type" "mill_type" DEFAULT 'AUTO_RICE_MILL' NOT NULL,
	"status" "mill_status" DEFAULT 'ACTIVE' NOT NULL,
	"raw_material_warehouse_id" varchar(64) NOT NULL,
	"finished_goods_warehouse_id" varchar(64) NOT NULL,
	"byproduct_warehouse_id" varchar(64),
	"capacity_tons_per_day" numeric(12, 4) DEFAULT '50.0000' NOT NULL,
	"default_normal_loss_percent" numeric(6, 2) DEFAULT '5.00' NOT NULL,
	"default_nrv_source" "nrv_source" DEFAULT 'MARKET_PRICE' NOT NULL,
	"notes" text,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_mill_capacity_non_negative" CHECK ("mills"."capacity_tons_per_day" >= 0)
);
--> statement-breakpoint
CREATE TABLE "normal_loss_thresholds" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"mill_type" "mill_type" NOT NULL,
	"product_id" varchar(64),
	"max_normal_loss_percent" numeric(6, 2) NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_threshold_percent_valid" CHECK ("normal_loss_thresholds"."max_normal_loss_percent" >= 0 AND "normal_loss_thresholds"."max_normal_loss_percent" <= 100)
);
--> statement-breakpoint
CREATE TABLE "production_batches" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"mill_id" varchar(64) NOT NULL,
	"production_line_id" varchar(64),
	"batch_number" varchar(64) NOT NULL,
	"status" "batch_status" DEFAULT 'DRAFT' NOT NULL,
	"current_stage" "production_stage" DEFAULT 'PRE_CLEANING' NOT NULL,
	"start_date" timestamp with time zone NOT NULL,
	"completion_date" timestamp with time zone,
	"wip_account_id" varchar(64) NOT NULL,
	"total_raw_material_input_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_finished_goods_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_byproducts_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_wastage_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_normal_loss_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_abnormal_loss_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"yield_percentage" numeric(8, 4) DEFAULT '0' NOT NULL,
	"loss_percentage" numeric(8, 4) DEFAULT '0' NOT NULL,
	"raw_material_cost" numeric(18, 4) DEFAULT '0' NOT NULL,
	"additional_cost" numeric(18, 4) DEFAULT '0' NOT NULL,
	"byproduct_credit" numeric(18, 4) DEFAULT '0' NOT NULL,
	"abnormal_loss_expense" numeric(18, 4) DEFAULT '0' NOT NULL,
	"net_finished_goods_cost" numeric(18, 4) DEFAULT '0' NOT NULL,
	"cost_per_kg_finished_goods" numeric(18, 4) DEFAULT '0' NOT NULL,
	"completion_journal_entry_id" varchar(64),
	"is_immutable" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "production_lines" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"mill_id" varchar(64) NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"stage" "production_stage" NOT NULL,
	"status" "production_line_status" DEFAULT 'OPERATIONAL' NOT NULL,
	"hourly_power_rating_kw" numeric(10, 2) DEFAULT '0' NOT NULL,
	"hourly_labour_cost" numeric(14, 4) DEFAULT '0' NOT NULL,
	"capacity_kg_per_hour" numeric(12, 4) DEFAULT '0' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "batch_additional_costs" ADD CONSTRAINT "batch_additional_costs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_additional_costs" ADD CONSTRAINT "batch_additional_costs_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_additional_costs" ADD CONSTRAINT "batch_additional_costs_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_additional_costs" ADD CONSTRAINT "batch_additional_costs_batch_id_production_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."production_batches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_additional_costs" ADD CONSTRAINT "batch_additional_costs_debit_account_id_accounts_id_fk" FOREIGN KEY ("debit_account_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_additional_costs" ADD CONSTRAINT "batch_additional_costs_credit_account_id_accounts_id_fk" FOREIGN KEY ("credit_account_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_additional_costs" ADD CONSTRAINT "batch_additional_costs_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_additional_costs" ADD CONSTRAINT "batch_additional_costs_production_line_id_production_lines_id_fk" FOREIGN KEY ("production_line_id") REFERENCES "public"."production_lines"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_batch_id_production_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."production_batches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_destination_warehouse_id_warehouses_id_fk" FOREIGN KEY ("destination_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_stock_batch_id_stock_batches_id_fk" FOREIGN KEY ("stock_batch_id") REFERENCES "public"."stock_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_stock_movement_id_stock_movements_id_fk" FOREIGN KEY ("stock_movement_id") REFERENCES "public"."stock_movements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_byproducts" ADD CONSTRAINT "batch_byproducts_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_batch_id_production_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."production_batches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_source_warehouse_id_warehouses_id_fk" FOREIGN KEY ("source_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_stock_batch_id_stock_batches_id_fk" FOREIGN KEY ("stock_batch_id") REFERENCES "public"."stock_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_stock_movement_id_stock_movements_id_fk" FOREIGN KEY ("stock_movement_id") REFERENCES "public"."stock_movements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_inputs" ADD CONSTRAINT "batch_inputs_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_outputs" ADD CONSTRAINT "batch_outputs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_outputs" ADD CONSTRAINT "batch_outputs_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_outputs" ADD CONSTRAINT "batch_outputs_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_outputs" ADD CONSTRAINT "batch_outputs_batch_id_production_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."production_batches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_outputs" ADD CONSTRAINT "batch_outputs_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_outputs" ADD CONSTRAINT "batch_outputs_destination_warehouse_id_warehouses_id_fk" FOREIGN KEY ("destination_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_outputs" ADD CONSTRAINT "batch_outputs_stock_batch_id_stock_batches_id_fk" FOREIGN KEY ("stock_batch_id") REFERENCES "public"."stock_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_outputs" ADD CONSTRAINT "batch_outputs_stock_movement_id_stock_movements_id_fk" FOREIGN KEY ("stock_movement_id") REFERENCES "public"."stock_movements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_wastage" ADD CONSTRAINT "batch_wastage_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_wastage" ADD CONSTRAINT "batch_wastage_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_wastage" ADD CONSTRAINT "batch_wastage_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_wastage" ADD CONSTRAINT "batch_wastage_batch_id_production_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."production_batches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_wastage" ADD CONSTRAINT "batch_wastage_expense_account_id_accounts_id_fk" FOREIGN KEY ("expense_account_id") REFERENCES "public"."accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_wastage" ADD CONSTRAINT "batch_wastage_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mills" ADD CONSTRAINT "mills_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mills" ADD CONSTRAINT "mills_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mills" ADD CONSTRAINT "mills_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mills" ADD CONSTRAINT "mills_raw_material_warehouse_id_warehouses_id_fk" FOREIGN KEY ("raw_material_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mills" ADD CONSTRAINT "mills_finished_goods_warehouse_id_warehouses_id_fk" FOREIGN KEY ("finished_goods_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mills" ADD CONSTRAINT "mills_byproduct_warehouse_id_warehouses_id_fk" FOREIGN KEY ("byproduct_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "normal_loss_thresholds" ADD CONSTRAINT "normal_loss_thresholds_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "normal_loss_thresholds" ADD CONSTRAINT "normal_loss_thresholds_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "normal_loss_thresholds" ADD CONSTRAINT "normal_loss_thresholds_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_batches" ADD CONSTRAINT "production_batches_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_batches" ADD CONSTRAINT "production_batches_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_batches" ADD CONSTRAINT "production_batches_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_batches" ADD CONSTRAINT "production_batches_mill_id_mills_id_fk" FOREIGN KEY ("mill_id") REFERENCES "public"."mills"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_batches" ADD CONSTRAINT "production_batches_production_line_id_production_lines_id_fk" FOREIGN KEY ("production_line_id") REFERENCES "public"."production_lines"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_batches" ADD CONSTRAINT "production_batches_wip_account_id_accounts_id_fk" FOREIGN KEY ("wip_account_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_batches" ADD CONSTRAINT "production_batches_completion_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("completion_journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_lines" ADD CONSTRAINT "production_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_lines" ADD CONSTRAINT "production_lines_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_lines" ADD CONSTRAINT "production_lines_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_lines" ADD CONSTRAINT "production_lines_mill_id_mills_id_fk" FOREIGN KEY ("mill_id") REFERENCES "public"."mills"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_batch_cost_batch" ON "batch_additional_costs" USING btree ("batch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_batch_byproduct_number" ON "batch_byproducts" USING btree ("batch_id","byproduct_number");--> statement-breakpoint
CREATE INDEX "idx_batch_byproduct_batch" ON "batch_byproducts" USING btree ("batch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_batch_input_number" ON "batch_inputs" USING btree ("batch_id","input_number");--> statement-breakpoint
CREATE INDEX "idx_batch_input_batch" ON "batch_inputs" USING btree ("batch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_batch_output_number" ON "batch_outputs" USING btree ("batch_id","output_number");--> statement-breakpoint
CREATE INDEX "idx_batch_output_batch" ON "batch_outputs" USING btree ("batch_id");--> statement-breakpoint
CREATE INDEX "idx_batch_wastage_batch" ON "batch_wastage" USING btree ("batch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_mill_business_code" ON "mills" USING btree ("business_id","code");--> statement-breakpoint
CREATE INDEX "idx_mill_business_branch" ON "mills" USING btree ("business_id","branch_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_loss_threshold_mill_product" ON "normal_loss_thresholds" USING btree ("business_id","mill_type","product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_batch_business_number" ON "production_batches" USING btree ("business_id","batch_number");--> statement-breakpoint
CREATE INDEX "idx_batch_mill" ON "production_batches" USING btree ("mill_id");--> statement-breakpoint
CREATE INDEX "idx_batch_status" ON "production_batches" USING btree ("business_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_line_mill_code" ON "production_lines" USING btree ("mill_id","code");--> statement-breakpoint
CREATE INDEX "idx_line_mill" ON "production_lines" USING btree ("mill_id");
