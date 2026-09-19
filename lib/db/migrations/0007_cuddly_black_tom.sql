CREATE TYPE "public"."crop_category" AS ENUM('TUBER', 'VEGETABLE', 'FRUIT_VEGETABLE', 'LEAFY_GREENS', 'SPICE', 'GRAIN', 'PULSE', 'OILSEED');--> statement-breakpoint
CREATE TYPE "public"."crop_cycle_status" AS ENUM('PLANNED', 'ACTIVE', 'HARVESTING', 'COMPLETED', 'ABANDONED');--> statement-breakpoint
CREATE TYPE "public"."crop_input_settlement" AS ENUM('INVENTORY_ISSUE', 'CASH', 'BANK', 'ACCOUNTS_PAYABLE', 'ACCRUED_LABOUR');--> statement-breakpoint
CREATE TYPE "public"."crop_input_type" AS ENUM('SEEDS', 'FERTILIZER', 'PESTICIDE', 'IRRIGATION', 'LABOUR', 'LAND_PREPARATION', 'TRANSPORT', 'FUEL_MACHINERY', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."crop_season" AS ENUM('RABI', 'KHARIF_1', 'KHARIF_2', 'YEAR_ROUND');--> statement-breakpoint
CREATE TYPE "public"."farm_ownership_type" AS ENUM('OWNED', 'LEASED', 'SHARECROPPING');--> statement-breakpoint
CREATE TYPE "public"."farm_status" AS ENUM('ACTIVE', 'FALLOW', 'INACTIVE');--> statement-breakpoint
CREATE TYPE "public"."harvest_quality_grade" AS ENUM('GRADE_A', 'GRADE_B', 'GRADE_C', 'REJECT');--> statement-breakpoint
CREATE TYPE "public"."harvest_status" AS ENUM('DRAFT', 'POSTED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."plot_irrigation_type" AS ENUM('DEEP_TUBEWELL', 'SHALLOW_TUBEWELL', 'CANAL_RIVER', 'DRIP', 'SPRINKLER', 'RAIN_FED');--> statement-breakpoint
CREATE TYPE "public"."plot_soil_type" AS ENUM('CLAY', 'LOAMY', 'SANDY', 'SILTY', 'CLAY_LOAM', 'SANDY_LOAM', 'ALLUVIAL');--> statement-breakpoint
CREATE TYPE "public"."plot_status" AS ENUM('AVAILABLE', 'CULTIVATING', 'FALLOW', 'PREPARATION');--> statement-breakpoint
CREATE TABLE "crop_cycles" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"cycle_number" varchar(64) NOT NULL,
	"crop_type_id" varchar(64) NOT NULL,
	"farm_id" varchar(64) NOT NULL,
	"plot_id" varchar(64) NOT NULL,
	"season" "crop_season" NOT NULL,
	"planting_date" timestamp with time zone NOT NULL,
	"expected_harvest_date" timestamp with time zone NOT NULL,
	"actual_harvest_start_date" timestamp with time zone,
	"actual_harvest_end_date" timestamp with time zone,
	"status" "crop_cycle_status" DEFAULT 'PLANNED' NOT NULL,
	"planted_area" numeric(14, 4) NOT NULL,
	"area_unit" varchar(32) DEFAULT 'DECIMAL' NOT NULL,
	"target_yield_qty_kg" numeric(18, 4) NOT NULL,
	"actual_yield_qty_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_accumulated_cost" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_cost_transferred" numeric(18, 4) DEFAULT '0' NOT NULL,
	"cost_per_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"wip_account_id" varchar(64) NOT NULL,
	"default_warehouse_id" varchar(64),
	"closed_at" timestamp with time zone,
	"closed_by" varchar(64),
	"notes" text,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crop_harvests" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"crop_cycle_id" varchar(64) NOT NULL,
	"harvest_number" varchar(64) NOT NULL,
	"harvest_date" timestamp with time zone NOT NULL,
	"qty_harvested_kg" numeric(18, 4) NOT NULL,
	"waste_qty_kg" numeric(18, 4) DEFAULT '0' NOT NULL,
	"net_yield_qty_kg" numeric(18, 4) NOT NULL,
	"quality_grade" "harvest_quality_grade" DEFAULT 'GRADE_A' NOT NULL,
	"destination_warehouse_id" varchar(64) NOT NULL,
	"stock_batch_id" varchar(64),
	"stock_movement_id" varchar(64),
	"cost_transferred" numeric(18, 4) NOT NULL,
	"unit_cost_per_kg" numeric(18, 4) NOT NULL,
	"journal_entry_id" varchar(64),
	"status" "harvest_status" DEFAULT 'DRAFT' NOT NULL,
	"is_immutable" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_harvest_net_positive" CHECK ("crop_harvests"."net_yield_qty_kg" > 0)
);
--> statement-breakpoint
CREATE TABLE "crop_inputs" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"crop_cycle_id" varchar(64) NOT NULL,
	"input_number" varchar(64) NOT NULL,
	"input_type" "crop_input_type" NOT NULL,
	"application_date" timestamp with time zone NOT NULL,
	"product_id" varchar(64),
	"warehouse_id" varchar(64),
	"batch_id" varchar(64),
	"stock_movement_id" varchar(64),
	"quantity" numeric(18, 4) DEFAULT '1' NOT NULL,
	"unit" varchar(32) NOT NULL,
	"unit_cost" numeric(18, 4) NOT NULL,
	"total_cost" numeric(18, 4) NOT NULL,
	"settlement_type" "crop_input_settlement" NOT NULL,
	"credit_account_id" varchar(64) NOT NULL,
	"journal_entry_id" varchar(64),
	"vendor_id" varchar(64),
	"labour_headcount" integer,
	"description" text NOT NULL,
	"is_immutable" boolean DEFAULT false NOT NULL,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_input_cost_positive" CHECK ("crop_inputs"."total_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "crop_types" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"category" "crop_category" NOT NULL,
	"variety" varchar(128) NOT NULL,
	"default_maturity_days" integer DEFAULT 90 NOT NULL,
	"std_yield_per_decimal_kg" numeric(14, 4),
	"product_id" varchar(64),
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farm_plots" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"farm_id" varchar(64) NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"area" numeric(14, 4) NOT NULL,
	"area_unit" varchar(32) DEFAULT 'DECIMAL' NOT NULL,
	"soil_type" "plot_soil_type" DEFAULT 'LOAMY' NOT NULL,
	"irrigation_type" "plot_irrigation_type" DEFAULT 'SHALLOW_TUBEWELL' NOT NULL,
	"ph_level" numeric(4, 2),
	"status" "plot_status" DEFAULT 'AVAILABLE' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_plot_area_positive" CHECK ("farm_plots"."area" > 0)
);
--> statement-breakpoint
CREATE TABLE "farms" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"code" varchar(64) NOT NULL,
	"name" varchar(255) NOT NULL,
	"location" varchar(255) NOT NULL,
	"gps_coordinates" jsonb,
	"total_area" numeric(14, 4) NOT NULL,
	"area_unit" varchar(32) DEFAULT 'DECIMAL' NOT NULL,
	"ownership_type" "farm_ownership_type" DEFAULT 'OWNED' NOT NULL,
	"lease_start_date" timestamp with time zone,
	"lease_end_date" timestamp with time zone,
	"lease_annual_cost" numeric(18, 4) DEFAULT '0',
	"owner_lessor_name" varchar(255),
	"owner_lessor_contact" varchar(64),
	"status" "farm_status" DEFAULT 'ACTIVE' NOT NULL,
	"notes" text,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "crop_cycles" ADD CONSTRAINT "crop_cycles_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_cycles" ADD CONSTRAINT "crop_cycles_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_cycles" ADD CONSTRAINT "crop_cycles_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_cycles" ADD CONSTRAINT "crop_cycles_crop_type_id_crop_types_id_fk" FOREIGN KEY ("crop_type_id") REFERENCES "public"."crop_types"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_cycles" ADD CONSTRAINT "crop_cycles_farm_id_farms_id_fk" FOREIGN KEY ("farm_id") REFERENCES "public"."farms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_cycles" ADD CONSTRAINT "crop_cycles_plot_id_farm_plots_id_fk" FOREIGN KEY ("plot_id") REFERENCES "public"."farm_plots"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_cycles" ADD CONSTRAINT "crop_cycles_wip_account_id_accounts_id_fk" FOREIGN KEY ("wip_account_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_cycles" ADD CONSTRAINT "crop_cycles_default_warehouse_id_warehouses_id_fk" FOREIGN KEY ("default_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_harvests" ADD CONSTRAINT "crop_harvests_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_harvests" ADD CONSTRAINT "crop_harvests_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_harvests" ADD CONSTRAINT "crop_harvests_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_harvests" ADD CONSTRAINT "crop_harvests_crop_cycle_id_crop_cycles_id_fk" FOREIGN KEY ("crop_cycle_id") REFERENCES "public"."crop_cycles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_harvests" ADD CONSTRAINT "crop_harvests_destination_warehouse_id_warehouses_id_fk" FOREIGN KEY ("destination_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_harvests" ADD CONSTRAINT "crop_harvests_stock_batch_id_stock_batches_id_fk" FOREIGN KEY ("stock_batch_id") REFERENCES "public"."stock_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_harvests" ADD CONSTRAINT "crop_harvests_stock_movement_id_stock_movements_id_fk" FOREIGN KEY ("stock_movement_id") REFERENCES "public"."stock_movements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_harvests" ADD CONSTRAINT "crop_harvests_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_crop_cycle_id_crop_cycles_id_fk" FOREIGN KEY ("crop_cycle_id") REFERENCES "public"."crop_cycles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_batch_id_stock_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."stock_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_stock_movement_id_stock_movements_id_fk" FOREIGN KEY ("stock_movement_id") REFERENCES "public"."stock_movements"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_credit_account_id_accounts_id_fk" FOREIGN KEY ("credit_account_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_inputs" ADD CONSTRAINT "crop_inputs_vendor_id_suppliers_id_fk" FOREIGN KEY ("vendor_id") REFERENCES "public"."suppliers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_types" ADD CONSTRAINT "crop_types_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_types" ADD CONSTRAINT "crop_types_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crop_types" ADD CONSTRAINT "crop_types_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farm_plots" ADD CONSTRAINT "farm_plots_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farm_plots" ADD CONSTRAINT "farm_plots_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farm_plots" ADD CONSTRAINT "farm_plots_farm_id_farms_id_fk" FOREIGN KEY ("farm_id") REFERENCES "public"."farms"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farms" ADD CONSTRAINT "farms_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farms" ADD CONSTRAINT "farms_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farms" ADD CONSTRAINT "farms_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_crop_cycle_business_number" ON "crop_cycles" USING btree ("business_id","cycle_number");--> statement-breakpoint
CREATE INDEX "idx_crop_cycle_status" ON "crop_cycles" USING btree ("business_id","status");--> statement-breakpoint
CREATE INDEX "idx_crop_cycle_plot" ON "crop_cycles" USING btree ("plot_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_harvest_business_number" ON "crop_harvests" USING btree ("business_id","harvest_number");--> statement-breakpoint
CREATE INDEX "idx_harvest_cycle" ON "crop_harvests" USING btree ("crop_cycle_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_crop_input_number" ON "crop_inputs" USING btree ("business_id","input_number");--> statement-breakpoint
CREATE INDEX "idx_crop_input_cycle" ON "crop_inputs" USING btree ("crop_cycle_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_crop_type_business_code" ON "crop_types" USING btree ("business_id","code");--> statement-breakpoint
CREATE INDEX "idx_crop_type_business" ON "crop_types" USING btree ("business_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_plot_farm_code" ON "farm_plots" USING btree ("farm_id","code");--> statement-breakpoint
CREATE INDEX "idx_plot_farm" ON "farm_plots" USING btree ("farm_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_farm_business_code" ON "farms" USING btree ("business_id","code");--> statement-breakpoint
CREATE INDEX "idx_farm_business_branch" ON "farms" USING btree ("business_id","branch_id");