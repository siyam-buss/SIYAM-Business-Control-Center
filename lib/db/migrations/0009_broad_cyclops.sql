CREATE TYPE "public"."collection_status" AS ENUM('PENDING', 'CLEARED', 'BOUNCED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."delivery_status" AS ENUM('PLANNED', 'LOADING', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'PARTIALLY_DELIVERED', 'RETURNED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."distributor_commission_type" AS ENUM('PERCENTAGE', 'FIXED_PER_UNIT', 'TIERED_VOLUME', 'NONE');--> statement-breakpoint
CREATE TYPE "public"."distributor_status" AS ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED', 'TERMINATED');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('CASH', 'BANK_TRANSFER', 'CHEQUE', 'MOBILE_MONEY');--> statement-breakpoint
CREATE TYPE "public"."route_status" AS ENUM('ACTIVE', 'INACTIVE', 'UNDER_REVIEW');--> statement-breakpoint
CREATE TYPE "public"."route_stop_status" AS ENUM('ACTIVE', 'SKIPPED', 'SUSPENDED', 'INACTIVE');--> statement-breakpoint
CREATE TYPE "public"."sales_order_status" AS ENUM('DRAFT', 'PENDING_APPROVAL', 'CREDIT_HOLD', 'CONFIRMED', 'PROCESSING', 'PARTIALLY_DELIVERED', 'DELIVERED', 'CANCELLED');--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"warehouse_id" varchar(64) NOT NULL,
	"delivery_number" varchar(64) NOT NULL,
	"sales_order_id" varchar(64) NOT NULL,
	"route_id" varchar(64),
	"status" "delivery_status" DEFAULT 'PLANNED' NOT NULL,
	"scheduled_date" timestamp with time zone DEFAULT now() NOT NULL,
	"dispatched_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"driver_name" varchar(128),
	"driver_phone" varchar(32),
	"vehicle_plate_number" varchar(64),
	"total_weight_kg" numeric(18, 4) DEFAULT '0.0000',
	"proof_of_delivery_ref" varchar(128),
	"receiver_name" varchar(128),
	"receiver_phone" varchar(32),
	"actual_latitude" numeric(10, 7),
	"actual_longitude" numeric(10, 7),
	"delivery_remarks" text,
	"stock_movement_id" varchar(64),
	"sales_invoice_id" varchar(64),
	"created_by" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "delivery_collections" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"collection_number" varchar(64) NOT NULL,
	"delivery_id" varchar(64),
	"sales_order_id" varchar(64),
	"sales_invoice_id" varchar(64),
	"customer_id" varchar(64) NOT NULL,
	"status" "collection_status" DEFAULT 'CLEARED' NOT NULL,
	"payment_method" "payment_method" NOT NULL,
	"amount" numeric(18, 4) NOT NULL,
	"destination_account_id" varchar(64) NOT NULL,
	"reference_number" varchar(128),
	"cheque_number" varchar(64),
	"cheque_date" timestamp with time zone,
	"collection_date" timestamp with time zone DEFAULT now() NOT NULL,
	"journal_entry_id" varchar(64),
	"collected_by" varchar(64),
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "delivery_items" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"delivery_id" varchar(64) NOT NULL,
	"order_item_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"dispatched_quantity" numeric(18, 4) NOT NULL,
	"delivered_quantity" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"returned_quantity" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"damaged_quantity" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"return_reason" text
);
--> statement-breakpoint
CREATE TABLE "distribution_routes" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"origin_warehouse_id" varchar(64) NOT NULL,
	"route_code" varchar(32) NOT NULL,
	"route_name" varchar(128) NOT NULL,
	"description" text,
	"status" "route_status" DEFAULT 'ACTIVE' NOT NULL,
	"start_location_name" varchar(128),
	"end_location_name" varchar(128),
	"estimated_distance_km" numeric(8, 2),
	"estimated_duration_hours" numeric(6, 2),
	"schedule_frequency" varchar(64) DEFAULT 'DAILY',
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "distributors" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"customer_id" varchar(64) NOT NULL,
	"distributor_code" varchar(32) NOT NULL,
	"distributor_name" varchar(255) NOT NULL,
	"status" "distributor_status" DEFAULT 'ACTIVE' NOT NULL,
	"commission_type" "distributor_commission_type" DEFAULT 'PERCENTAGE' NOT NULL,
	"commission_rate" numeric(8, 4) DEFAULT '0.0000' NOT NULL,
	"territory_zone" varchar(128) NOT NULL,
	"assigned_warehouse_id" varchar(64),
	"contact_person" varchar(128),
	"contact_phone" varchar(32),
	"contact_email" varchar(128),
	"contract_start_date" timestamp with time zone,
	"contract_end_date" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "route_assignments" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"route_id" varchar(64) NOT NULL,
	"driver_name" varchar(128) NOT NULL,
	"driver_phone" varchar(32),
	"vehicle_plate_number" varchar(64) NOT NULL,
	"assigned_staff_user_id" varchar(64),
	"effective_date" timestamp with time zone DEFAULT now() NOT NULL,
	"end_date" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "route_stops" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"route_id" varchar(64) NOT NULL,
	"customer_id" varchar(64) NOT NULL,
	"stop_sequence" integer DEFAULT 1 NOT NULL,
	"status" "route_stop_status" DEFAULT 'ACTIVE' NOT NULL,
	"estimated_drop_duration_minutes" integer DEFAULT 20,
	"delivery_latitude" numeric(10, 7),
	"delivery_longitude" numeric(10, 7),
	"geofence_radius_meters" integer DEFAULT 100,
	"special_delivery_instructions" text,
	"contact_person" varchar(128),
	"contact_phone" varchar(32),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wholesale_order_items" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sales_order_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"variant_id" varchar(64),
	"unit_id" varchar(64) NOT NULL,
	"ordered_quantity" numeric(18, 4) NOT NULL,
	"delivered_quantity" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"unit_price" numeric(18, 4) NOT NULL,
	"unit_cost_estimate" numeric(18, 4) DEFAULT '0.0000',
	"discount_amount" numeric(18, 4) DEFAULT '0.0000',
	"line_total" numeric(18, 4) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wholesale_sales_orders" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"warehouse_id" varchar(64) NOT NULL,
	"order_number" varchar(64) NOT NULL,
	"customer_id" varchar(64) NOT NULL,
	"distributor_id" varchar(64),
	"route_id" varchar(64),
	"status" "sales_order_status" DEFAULT 'DRAFT' NOT NULL,
	"order_date" timestamp with time zone DEFAULT now() NOT NULL,
	"expected_delivery_date" timestamp with time zone,
	"currency" varchar(3) DEFAULT 'BDT' NOT NULL,
	"subtotal_amount" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"discount_amount" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"tax_amount" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"total_amount" numeric(18, 4) DEFAULT '0.0000' NOT NULL,
	"total_weight_kg" numeric(18, 4) DEFAULT '0.0000',
	"credit_limit_checked" boolean DEFAULT false NOT NULL,
	"credit_hold_reason" text,
	"override_credit_limit" boolean DEFAULT false NOT NULL,
	"override_reason" text,
	"commission_amount" numeric(18, 4) DEFAULT '0.0000',
	"generated_invoice_id" varchar(64),
	"commission_journal_entry_id" varchar(64),
	"notes" text,
	"created_by" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_sales_order_id_wholesale_sales_orders_id_fk" FOREIGN KEY ("sales_order_id") REFERENCES "public"."wholesale_sales_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_route_id_distribution_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."distribution_routes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_sales_invoice_id_sales_invoices_id_fk" FOREIGN KEY ("sales_invoice_id") REFERENCES "public"."sales_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_delivery_id_deliveries_id_fk" FOREIGN KEY ("delivery_id") REFERENCES "public"."deliveries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_sales_order_id_wholesale_sales_orders_id_fk" FOREIGN KEY ("sales_order_id") REFERENCES "public"."wholesale_sales_orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_sales_invoice_id_sales_invoices_id_fk" FOREIGN KEY ("sales_invoice_id") REFERENCES "public"."sales_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_destination_account_id_accounts_id_fk" FOREIGN KEY ("destination_account_id") REFERENCES "public"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_collections" ADD CONSTRAINT "delivery_collections_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_items" ADD CONSTRAINT "delivery_items_delivery_id_deliveries_id_fk" FOREIGN KEY ("delivery_id") REFERENCES "public"."deliveries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_items" ADD CONSTRAINT "delivery_items_order_item_id_wholesale_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."wholesale_order_items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "delivery_items" ADD CONSTRAINT "delivery_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distribution_routes" ADD CONSTRAINT "distribution_routes_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distribution_routes" ADD CONSTRAINT "distribution_routes_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distribution_routes" ADD CONSTRAINT "distribution_routes_origin_warehouse_id_warehouses_id_fk" FOREIGN KEY ("origin_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "distributors" ADD CONSTRAINT "distributors_assigned_warehouse_id_warehouses_id_fk" FOREIGN KEY ("assigned_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_assignments" ADD CONSTRAINT "route_assignments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_assignments" ADD CONSTRAINT "route_assignments_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_assignments" ADD CONSTRAINT "route_assignments_route_id_distribution_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."distribution_routes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_route_id_distribution_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."distribution_routes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "route_stops" ADD CONSTRAINT "route_stops_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_order_items" ADD CONSTRAINT "wholesale_order_items_sales_order_id_wholesale_sales_orders_id_fk" FOREIGN KEY ("sales_order_id") REFERENCES "public"."wholesale_sales_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_order_items" ADD CONSTRAINT "wholesale_order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_order_items" ADD CONSTRAINT "wholesale_order_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_order_items" ADD CONSTRAINT "wholesale_order_items_unit_id_product_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."product_units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_distributor_id_distributors_id_fk" FOREIGN KEY ("distributor_id") REFERENCES "public"."distributors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_route_id_distribution_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."distribution_routes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_generated_invoice_id_sales_invoices_id_fk" FOREIGN KEY ("generated_invoice_id") REFERENCES "public"."sales_invoices"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wholesale_sales_orders" ADD CONSTRAINT "wholesale_sales_orders_commission_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("commission_journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "deliveries_business_number_idx" ON "deliveries" USING btree ("business_id","delivery_number");--> statement-breakpoint
CREATE UNIQUE INDEX "delivery_collections_business_number_idx" ON "delivery_collections" USING btree ("business_id","collection_number");--> statement-breakpoint
CREATE UNIQUE INDEX "distribution_routes_business_code_idx" ON "distribution_routes" USING btree ("business_id","route_code");--> statement-breakpoint
CREATE UNIQUE INDEX "distributors_business_code_idx" ON "distributors" USING btree ("business_id","distributor_code");--> statement-breakpoint
CREATE UNIQUE INDEX "distributors_business_customer_idx" ON "distributors" USING btree ("business_id","customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "route_stops_route_sequence_idx" ON "route_stops" USING btree ("route_id","stop_sequence");--> statement-breakpoint
CREATE UNIQUE INDEX "wholesale_orders_business_number_idx" ON "wholesale_sales_orders" USING btree ("business_id","order_number");
