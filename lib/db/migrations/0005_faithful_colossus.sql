CREATE TYPE "public"."goods_receipt_status" AS ENUM('DRAFT', 'INSPECTED', 'POSTED', 'REVERSED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."purchase_invoice_status" AS ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'POSTED', 'PAID', 'PARTIALLY_PAID', 'REVERSED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."purchase_order_status" AS ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'BILLED', 'CANCELLED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."purchase_payment_method" AS ENUM('CASH', 'BANK_TRANSFER', 'CHEQUE', 'MOBILE_MONEY');--> statement-breakpoint
CREATE TYPE "public"."purchase_return_status" AS ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'POSTED', 'REVERSED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."stock_adjustment_status" AS ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'POSTED', 'REJECTED', 'CANCELLED');--> statement-breakpoint
CREATE TYPE "public"."stock_movement_type" AS ENUM('PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'SALES_DISPATCH', 'SALES_RETURN', 'TRANSFER_OUT', 'TRANSFER_IN', 'ADJUSTMENT_UP', 'ADJUSTMENT_DOWN', 'OPENING_BALANCE');--> statement-breakpoint
CREATE TYPE "public"."stock_transfer_status" AS ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'DISPATCHED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'REJECTED', 'CANCELLED');--> statement-breakpoint
CREATE TABLE "goods_receipt_items" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"goods_receipt_id" varchar(64) NOT NULL,
	"purchase_order_item_id" varchar(64),
	"product_id" varchar(64) NOT NULL,
	"variant_id" varchar(64),
	"unit_id" varchar(64) NOT NULL,
	"batch_id" varchar(64),
	"received_quantity" numeric(18, 4) NOT NULL,
	"accepted_quantity" numeric(18, 4) NOT NULL,
	"rejected_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"unit_cost" numeric(18, 4) NOT NULL,
	"total_cost" numeric(18, 4) NOT NULL,
	"line_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "grn_item_received_pos" CHECK ("goods_receipt_items"."received_quantity" > 0),
	CONSTRAINT "grn_item_accepted_valid" CHECK ("goods_receipt_items"."accepted_quantity" >= 0 AND "goods_receipt_items"."accepted_quantity" <= "goods_receipt_items"."received_quantity"),
	CONSTRAINT "grn_item_rejected_non_neg" CHECK ("goods_receipt_items"."rejected_quantity" >= 0),
	CONSTRAINT "grn_item_cost_non_neg" CHECK ("goods_receipt_items"."unit_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "goods_receipts" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"warehouse_id" varchar(64) NOT NULL,
	"supplier_id" varchar(64) NOT NULL,
	"purchase_order_id" varchar(64),
	"receipt_number" varchar(64) NOT NULL,
	"received_date" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "goods_receipt_status" DEFAULT 'DRAFT' NOT NULL,
	"challan_number" varchar(64),
	"challan_date" timestamp with time zone,
	"vehicle_number" varchar(64),
	"total_received_value" numeric(18, 4) DEFAULT '0' NOT NULL,
	"journal_entry_id" varchar(64),
	"is_immutable" boolean DEFAULT false NOT NULL,
	"posted_at" timestamp with time zone,
	"posted_by" varchar(64),
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_invoice_items" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"purchase_invoice_id" varchar(64) NOT NULL,
	"goods_receipt_item_id" varchar(64),
	"product_id" varchar(64) NOT NULL,
	"variant_id" varchar(64),
	"unit_id" varchar(64) NOT NULL,
	"quantity" numeric(18, 4) NOT NULL,
	"unit_price" numeric(18, 4) NOT NULL,
	"tax_rate_id" varchar(64),
	"tax_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"line_total" numeric(18, 4) NOT NULL,
	"line_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "pinv_item_qty_positive" CHECK ("purchase_invoice_items"."quantity" > 0),
	CONSTRAINT "pinv_item_price_non_neg" CHECK ("purchase_invoice_items"."unit_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "purchase_invoices" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"supplier_id" varchar(64) NOT NULL,
	"goods_receipt_id" varchar(64),
	"purchase_order_id" varchar(64),
	"invoice_number" varchar(64) NOT NULL,
	"supplier_invoice_number" varchar(64),
	"invoice_date" timestamp with time zone DEFAULT now() NOT NULL,
	"due_date" timestamp with time zone,
	"period_id" varchar(64) NOT NULL,
	"status" "purchase_invoice_status" DEFAULT 'DRAFT' NOT NULL,
	"currency" varchar(3) DEFAULT 'BDT' NOT NULL,
	"subtotal_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"paid_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"balance_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"journal_entry_id" varchar(64),
	"is_immutable" boolean DEFAULT false NOT NULL,
	"posted_at" timestamp with time zone,
	"posted_by" varchar(64),
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_order_items" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"purchase_order_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"variant_id" varchar(64),
	"unit_id" varchar(64) NOT NULL,
	"ordered_quantity" numeric(18, 4) NOT NULL,
	"received_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"billed_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"unit_price" numeric(18, 4) NOT NULL,
	"tax_rate_id" varchar(64),
	"tax_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"line_total" numeric(18, 4) NOT NULL,
	"line_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "po_item_qty_positive" CHECK ("purchase_order_items"."ordered_quantity" > 0),
	CONSTRAINT "po_item_price_non_neg" CHECK ("purchase_order_items"."unit_price" >= 0),
	CONSTRAINT "po_item_recv_non_neg" CHECK ("purchase_order_items"."received_quantity" >= 0),
	CONSTRAINT "po_item_billed_non_neg" CHECK ("purchase_order_items"."billed_quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "purchase_orders" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"warehouse_id" varchar(64) NOT NULL,
	"supplier_id" varchar(64) NOT NULL,
	"po_number" varchar(64) NOT NULL,
	"order_date" timestamp with time zone DEFAULT now() NOT NULL,
	"expected_delivery_date" timestamp with time zone,
	"status" "purchase_order_status" DEFAULT 'DRAFT' NOT NULL,
	"currency" varchar(3) DEFAULT 'BDT' NOT NULL,
	"subtotal_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"total_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"notes" text,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"created_by" varchar(64) NOT NULL,
	"approved_by" varchar(64),
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "purchase_payments" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"purchase_invoice_id" varchar(64) NOT NULL,
	"supplier_id" varchar(64) NOT NULL,
	"payment_number" varchar(64) NOT NULL,
	"payment_method" "purchase_payment_method" DEFAULT 'BANK_TRANSFER' NOT NULL,
	"source_account_id" varchar(64) NOT NULL,
	"amount" numeric(18, 4) NOT NULL,
	"payment_date" timestamp with time zone DEFAULT now() NOT NULL,
	"reference_number" varchar(128),
	"journal_entry_id" varchar(64),
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_amount_positive" CHECK ("purchase_payments"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "purchase_return_items" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"purchase_return_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"variant_id" varchar(64),
	"unit_id" varchar(64) NOT NULL,
	"batch_id" varchar(64),
	"quantity" numeric(18, 4) NOT NULL,
	"unit_cost" numeric(18, 4) NOT NULL,
	"tax_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"line_total" numeric(18, 4) NOT NULL,
	"line_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "chk_preturn_qty_pos" CHECK ("purchase_return_items"."quantity" > 0),
	CONSTRAINT "chk_preturn_cost_non_neg" CHECK ("purchase_return_items"."unit_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "purchase_returns" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"warehouse_id" varchar(64) NOT NULL,
	"supplier_id" varchar(64) NOT NULL,
	"purchase_invoice_id" varchar(64),
	"goods_receipt_id" varchar(64),
	"return_number" varchar(64) NOT NULL,
	"return_date" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "purchase_return_status" DEFAULT 'DRAFT' NOT NULL,
	"period_id" varchar(64) NOT NULL,
	"reason" varchar(255) NOT NULL,
	"total_return_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(18, 4) DEFAULT '0' NOT NULL,
	"journal_entry_id" varchar(64),
	"is_immutable" boolean DEFAULT false NOT NULL,
	"created_by" varchar(64) NOT NULL,
	"approved_by" varchar(64),
	"approved_at" timestamp with time zone,
	"posted_by" varchar(64),
	"posted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_adjustment_items" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stock_adjustment_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"variant_id" varchar(64),
	"unit_id" varchar(64) NOT NULL,
	"batch_id" varchar(64),
	"book_quantity" numeric(18, 4) NOT NULL,
	"physical_quantity" numeric(18, 4) NOT NULL,
	"variance_quantity" numeric(18, 4) NOT NULL,
	"unit_cost" numeric(18, 4) NOT NULL,
	"variance_value" numeric(18, 4) NOT NULL,
	"line_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "chk_adj_book_non_neg" CHECK ("stock_adjustment_items"."book_quantity" >= 0),
	CONSTRAINT "chk_adj_phys_non_neg" CHECK ("stock_adjustment_items"."physical_quantity" >= 0),
	CONSTRAINT "chk_adj_cost_non_neg" CHECK ("stock_adjustment_items"."unit_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "stock_adjustments" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"warehouse_id" varchar(64) NOT NULL,
	"adjustment_number" varchar(64) NOT NULL,
	"adjustment_date" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "stock_adjustment_status" DEFAULT 'DRAFT' NOT NULL,
	"reason" varchar(255) NOT NULL,
	"period_id" varchar(64) NOT NULL,
	"total_net_variance_value" numeric(18, 4) DEFAULT '0' NOT NULL,
	"journal_entry_id" varchar(64),
	"requested_by" varchar(64) NOT NULL,
	"approved_by" varchar(64),
	"approved_at" timestamp with time zone,
	"approval_request_id" varchar(64),
	"is_immutable" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_batches" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"batch_number" varchar(64) NOT NULL,
	"supplier_lot_number" varchar(64),
	"manufacture_date" timestamp with time zone,
	"expiry_date" timestamp with time zone,
	"status" varchar(32) DEFAULT 'ACTIVE' NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"branch_id" varchar(64) NOT NULL,
	"warehouse_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"variant_id" varchar(64),
	"batch_id" varchar(64),
	"movement_type" "stock_movement_type" NOT NULL,
	"direction" varchar(3) NOT NULL,
	"quantity" numeric(18, 4) NOT NULL,
	"unit_cost" numeric(18, 4) NOT NULL,
	"total_value" numeric(18, 4) NOT NULL,
	"balance_qty_after" numeric(18, 4) NOT NULL,
	"moving_avg_cost_after" numeric(18, 4) NOT NULL,
	"source_document_type" varchar(64) NOT NULL,
	"source_document_id" varchar(64) NOT NULL,
	"source_document_number" varchar(64) NOT NULL,
	"journal_entry_id" varchar(64),
	"notes" text,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_stock_direction" CHECK ("stock_movements"."direction" IN ('IN', 'OUT')),
	CONSTRAINT "chk_stock_qty_positive" CHECK ("stock_movements"."quantity" > 0),
	CONSTRAINT "chk_stock_cost_non_neg" CHECK ("stock_movements"."unit_cost" >= 0),
	CONSTRAINT "chk_balance_non_neg" CHECK ("stock_movements"."balance_qty_after" >= 0)
);
--> statement-breakpoint
CREATE TABLE "stock_transfer_items" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stock_transfer_id" varchar(64) NOT NULL,
	"product_id" varchar(64) NOT NULL,
	"variant_id" varchar(64),
	"unit_id" varchar(64) NOT NULL,
	"batch_id" varchar(64),
	"dispatched_quantity" numeric(18, 4) NOT NULL,
	"received_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"unit_cost" numeric(18, 4) NOT NULL,
	"total_cost" numeric(18, 4) NOT NULL,
	"line_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "chk_trans_disp_pos" CHECK ("stock_transfer_items"."dispatched_quantity" > 0),
	CONSTRAINT "chk_trans_recv_valid" CHECK ("stock_transfer_items"."received_quantity" >= 0 AND "stock_transfer_items"."received_quantity" <= "stock_transfer_items"."dispatched_quantity"),
	CONSTRAINT "chk_trans_cost_non_neg" CHECK ("stock_transfer_items"."unit_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "stock_transfers" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64) NOT NULL,
	"transfer_number" varchar(64) NOT NULL,
	"source_warehouse_id" varchar(64) NOT NULL,
	"destination_warehouse_id" varchar(64) NOT NULL,
	"status" "stock_transfer_status" DEFAULT 'DRAFT' NOT NULL,
	"transfer_date" timestamp with time zone DEFAULT now() NOT NULL,
	"expected_arrival_date" timestamp with time zone,
	"total_value" numeric(18, 4) DEFAULT '0' NOT NULL,
	"requires_approval" boolean DEFAULT false NOT NULL,
	"approval_request_id" varchar(64),
	"dispatched_at" timestamp with time zone,
	"dispatched_by" varchar(64),
	"received_at" timestamp with time zone,
	"received_by" varchar(64),
	"dispatch_journal_id" varchar(64),
	"receipt_journal_id" varchar(64),
	"notes" text,
	"created_by" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_transfer_diff_wh" CHECK ("stock_transfers"."source_warehouse_id" <> "stock_transfers"."destination_warehouse_id")
);
--> statement-breakpoint
ALTER TABLE "goods_receipt_items" ADD CONSTRAINT "goods_receipt_items_goods_receipt_id_goods_receipts_id_fk" FOREIGN KEY ("goods_receipt_id") REFERENCES "public"."goods_receipts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipt_items" ADD CONSTRAINT "goods_receipt_items_purchase_order_item_id_purchase_order_items_id_fk" FOREIGN KEY ("purchase_order_item_id") REFERENCES "public"."purchase_order_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipt_items" ADD CONSTRAINT "goods_receipt_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipt_items" ADD CONSTRAINT "goods_receipt_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipt_items" ADD CONSTRAINT "goods_receipt_items_unit_id_product_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."product_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "public"."purchase_orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_purchase_invoice_id_purchase_invoices_id_fk" FOREIGN KEY ("purchase_invoice_id") REFERENCES "public"."purchase_invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_goods_receipt_item_id_goods_receipt_items_id_fk" FOREIGN KEY ("goods_receipt_item_id") REFERENCES "public"."goods_receipt_items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_unit_id_product_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."product_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_tax_rate_id_tax_rates_id_fk" FOREIGN KEY ("tax_rate_id") REFERENCES "public"."tax_rates"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_goods_receipt_id_goods_receipts_id_fk" FOREIGN KEY ("goods_receipt_id") REFERENCES "public"."goods_receipts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "public"."purchase_orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_period_id_accounting_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."accounting_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "public"."purchase_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_unit_id_product_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."product_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_order_items" ADD CONSTRAINT "purchase_order_items_tax_rate_id_tax_rates_id_fk" FOREIGN KEY ("tax_rate_id") REFERENCES "public"."tax_rates"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_payments" ADD CONSTRAINT "purchase_payments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_payments" ADD CONSTRAINT "purchase_payments_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_payments" ADD CONSTRAINT "purchase_payments_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_payments" ADD CONSTRAINT "purchase_payments_purchase_invoice_id_purchase_invoices_id_fk" FOREIGN KEY ("purchase_invoice_id") REFERENCES "public"."purchase_invoices"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_payments" ADD CONSTRAINT "purchase_payments_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_payments" ADD CONSTRAINT "purchase_payments_source_account_id_accounts_id_fk" FOREIGN KEY ("source_account_id") REFERENCES "public"."accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_payments" ADD CONSTRAINT "purchase_payments_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_purchase_return_id_purchase_returns_id_fk" FOREIGN KEY ("purchase_return_id") REFERENCES "public"."purchase_returns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_return_items" ADD CONSTRAINT "purchase_return_items_unit_id_product_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."product_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_purchase_invoice_id_purchase_invoices_id_fk" FOREIGN KEY ("purchase_invoice_id") REFERENCES "public"."purchase_invoices"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_goods_receipt_id_goods_receipts_id_fk" FOREIGN KEY ("goods_receipt_id") REFERENCES "public"."goods_receipts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_period_id_accounting_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."accounting_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_returns" ADD CONSTRAINT "purchase_returns_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_stock_adjustment_id_stock_adjustments_id_fk" FOREIGN KEY ("stock_adjustment_id") REFERENCES "public"."stock_adjustments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_unit_id_product_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."product_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustment_items" ADD CONSTRAINT "stock_adjustment_items_batch_id_stock_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."stock_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_period_id_accounting_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."accounting_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_approval_request_id_approval_requests_id_fk" FOREIGN KEY ("approval_request_id") REFERENCES "public"."approval_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_batches" ADD CONSTRAINT "stock_batches_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_batches" ADD CONSTRAINT "stock_batches_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_batches" ADD CONSTRAINT "stock_batches_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_batch_id_stock_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."stock_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfer_items" ADD CONSTRAINT "stock_transfer_items_stock_transfer_id_stock_transfers_id_fk" FOREIGN KEY ("stock_transfer_id") REFERENCES "public"."stock_transfers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfer_items" ADD CONSTRAINT "stock_transfer_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfer_items" ADD CONSTRAINT "stock_transfer_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfer_items" ADD CONSTRAINT "stock_transfer_items_unit_id_product_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."product_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfer_items" ADD CONSTRAINT "stock_transfer_items_batch_id_stock_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."stock_batches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_source_warehouse_id_warehouses_id_fk" FOREIGN KEY ("source_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_destination_warehouse_id_warehouses_id_fk" FOREIGN KEY ("destination_warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_approval_request_id_approval_requests_id_fk" FOREIGN KEY ("approval_request_id") REFERENCES "public"."approval_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_dispatch_journal_id_journal_entries_id_fk" FOREIGN KEY ("dispatch_journal_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_receipt_journal_id_journal_entries_id_fk" FOREIGN KEY ("receipt_journal_id") REFERENCES "public"."journal_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_grn_business_number" ON "goods_receipts" USING btree ("business_id","receipt_number");--> statement-breakpoint
CREATE INDEX "idx_grn_business_status" ON "goods_receipts" USING btree ("business_id","status");--> statement-breakpoint
CREATE INDEX "idx_grn_warehouse" ON "goods_receipts" USING btree ("warehouse_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_pinv_business_number" ON "purchase_invoices" USING btree ("business_id","invoice_number");--> statement-breakpoint
CREATE INDEX "idx_pinv_business_status" ON "purchase_invoices" USING btree ("business_id","status");--> statement-breakpoint
CREATE INDEX "idx_pinv_supplier" ON "purchase_invoices" USING btree ("supplier_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_po_business_number" ON "purchase_orders" USING btree ("business_id","po_number");--> statement-breakpoint
CREATE INDEX "idx_po_business_status" ON "purchase_orders" USING btree ("business_id","status");--> statement-breakpoint
CREATE INDEX "idx_po_supplier" ON "purchase_orders" USING btree ("supplier_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_payment_business_number" ON "purchase_payments" USING btree ("business_id","payment_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_preturn_business_number" ON "purchase_returns" USING btree ("business_id","return_number");--> statement-breakpoint
CREATE INDEX "idx_preturn_business_status" ON "purchase_returns" USING btree ("business_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_adj_business_number" ON "stock_adjustments" USING btree ("business_id","adjustment_number");--> statement-breakpoint
CREATE INDEX "idx_adj_business_status" ON "stock_adjustments" USING btree ("business_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_batch_business_product" ON "stock_batches" USING btree ("business_id","product_id","batch_number");--> statement-breakpoint
CREATE INDEX "idx_batch_product" ON "stock_batches" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "idx_stock_mvmt_biz_wh_prod" ON "stock_movements" USING btree ("business_id","warehouse_id","product_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_stock_mvmt_doc" ON "stock_movements" USING btree ("source_document_type","source_document_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_transfer_business_number" ON "stock_transfers" USING btree ("business_id","transfer_number");