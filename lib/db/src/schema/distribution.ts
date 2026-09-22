import {
  pgTable,
  varchar,
  text,
  numeric,
  boolean,
  integer,
  timestamp,
  pgEnum,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";
import { warehousesTable } from "./warehouses";
import { customersTable } from "./parties";
import { productsTable, productVariantsTable, productUnitsTable } from "./catalog";
import { salesInvoicesTable } from "./sales";
import { accountsTable, journalEntriesTable } from "./accounting";

// ============================================================================
// V8 ENUMS
// ============================================================================

export const distributorStatusEnum = pgEnum("distributor_status", [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
  "TERMINATED",
]);

export const distributorCommissionTypeEnum = pgEnum("distributor_commission_type", [
  "PERCENTAGE",
  "FIXED_PER_UNIT",
  "TIERED_VOLUME",
  "NONE",
]);

export const routeStatusEnum = pgEnum("route_status", [
  "ACTIVE",
  "INACTIVE",
  "UNDER_REVIEW",
]);

export const routeStopStatusEnum = pgEnum("route_stop_status", [
  "ACTIVE",
  "SKIPPED",
  "SUSPENDED",
  "INACTIVE",
]);

export const salesOrderStatusEnum = pgEnum("sales_order_status", [
  "DRAFT",
  "PENDING_APPROVAL",
  "CREDIT_HOLD",
  "CONFIRMED",
  "PROCESSING",
  "PARTIALLY_DELIVERED",
  "DELIVERED",
  "CANCELLED",
]);

export const deliveryStatusEnum = pgEnum("delivery_status", [
  "PLANNED",
  "LOADING",
  "DISPATCHED",
  "IN_TRANSIT",
  "DELIVERED",
  "PARTIALLY_DELIVERED",
  "RETURNED",
  "CANCELLED",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "CASH",
  "BANK_TRANSFER",
  "CHEQUE",
  "MOBILE_MONEY",
]);

export const collectionStatusEnum = pgEnum("collection_status", [
  "PENDING",
  "CLEARED",
  "BOUNCED",
  "CANCELLED",
]);

// ============================================================================
// 1. DISTRIBUTORS TABLE
// ============================================================================
export const distributorsTable = pgTable(
  "distributors",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id),
    customerId: varchar("customer_id", { length: 64 })
      .notNull()
      .references(() => customersTable.id),
    distributorCode: varchar("distributor_code", { length: 32 }).notNull(),
    distributorName: varchar("distributor_name", { length: 255 }).notNull(),
    status: distributorStatusEnum("status").notNull().default("ACTIVE"),
    commissionType: distributorCommissionTypeEnum("commission_type")
      .notNull()
      .default("PERCENTAGE"),
    commissionRate: numeric("commission_rate", { precision: 8, scale: 4 })
      .notNull()
      .default("0.0000"),
    territoryZone: varchar("territory_zone", { length: 128 }).notNull(),
    assignedWarehouseId: varchar("assigned_warehouse_id", { length: 64 }).references(
      () => warehousesTable.id
    ),
    contactPerson: varchar("contact_person", { length: 128 }),
    contactPhone: varchar("contact_phone", { length: 32 }),
    contactEmail: varchar("contact_email", { length: 128 }),
    contractStartDate: timestamp("contract_start_date", { withTimezone: true }),
    contractEndDate: timestamp("contract_end_date", { withTimezone: true }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    distributorCodeIdx: uniqueIndex("distributors_business_code_idx").on(
      table.businessId,
      table.distributorCode
    ),
    distributorCustomerIdx: uniqueIndex("distributors_business_customer_idx").on(
      table.businessId,
      table.customerId
    ),
  })
);

// ============================================================================
// 2. DISTRIBUTION ROUTES TABLE
// ============================================================================
export const distributionRoutesTable = pgTable(
  "distribution_routes",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id),
    originWarehouseId: varchar("origin_warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id),
    routeCode: varchar("route_code", { length: 32 }).notNull(),
    routeName: varchar("route_name", { length: 128 }).notNull(),
    description: text("description"),
    status: routeStatusEnum("status").notNull().default("ACTIVE"),
    startLocationName: varchar("start_location_name", { length: 128 }),
    endLocationName: varchar("end_location_name", { length: 128 }),
    estimatedDistanceKm: numeric("estimated_distance_km", { precision: 8, scale: 2 }),
    estimatedDurationHours: numeric("estimated_duration_hours", { precision: 6, scale: 2 }),
    scheduleFrequency: varchar("schedule_frequency", { length: 64 }).default("DAILY"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    routeCodeIdx: uniqueIndex("distribution_routes_business_code_idx").on(
      table.businessId,
      table.routeCode
    ),
  })
);

// ============================================================================
// 3. ROUTE STOPS TABLE (Discrete drop-off points with GPS coordinates)
// ============================================================================
export const routeStopsTable = pgTable(
  "route_stops",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    routeId: varchar("route_id", { length: 64 })
      .notNull()
      .references(() => distributionRoutesTable.id, { onDelete: "cascade" }),
    customerId: varchar("customer_id", { length: 64 })
      .notNull()
      .references(() => customersTable.id),
    stopSequence: integer("stop_sequence").notNull().default(1),
    status: routeStopStatusEnum("status").notNull().default("ACTIVE"),
    estimatedDropDurationMinutes: integer("estimated_drop_duration_minutes").default(20),
    deliveryLatitude: numeric("delivery_latitude", { precision: 10, scale: 7 }),
    deliveryLongitude: numeric("delivery_longitude", { precision: 10, scale: 7 }),
    geofenceRadiusMeters: integer("geofence_radius_meters").default(100),
    specialDeliveryInstructions: text("special_delivery_instructions"),
    contactPerson: varchar("contact_person", { length: 128 }),
    contactPhone: varchar("contact_phone", { length: 32 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    routeCustomerSequenceIdx: uniqueIndex("route_stops_route_sequence_idx").on(
      table.routeId,
      table.stopSequence
    ),
  })
);

// ============================================================================
// 4. ROUTE ASSIGNMENTS TABLE (Assigning Drivers, Staff, Vehicle String to Route)
// ============================================================================
export const routeAssignmentsTable = pgTable(
  "route_assignments",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id),
    routeId: varchar("route_id", { length: 64 })
      .notNull()
      .references(() => distributionRoutesTable.id, { onDelete: "cascade" }),
    driverName: varchar("driver_name", { length: 128 }).notNull(),
    driverPhone: varchar("driver_phone", { length: 32 }),
    vehiclePlateNumber: varchar("vehicle_plate_number", { length: 64 }).notNull(), // String field in V8, upgrades to FK in V10
    assignedStaffUserId: varchar("assigned_staff_user_id", { length: 64 }),
    effectiveDate: timestamp("effective_date", { withTimezone: true }).notNull().defaultNow(),
    endDate: timestamp("end_date", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  }
);

// ============================================================================
// 5. WHOLESALE SALES ORDERS TABLE
// ============================================================================
export const wholesaleSalesOrdersTable = pgTable(
  "wholesale_sales_orders",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .notNull()
      .references(() => branchesTable.id),
    warehouseId: varchar("warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id),
    orderNumber: varchar("order_number", { length: 64 }).notNull(),
    customerId: varchar("customer_id", { length: 64 })
      .notNull()
      .references(() => customersTable.id),
    distributorId: varchar("distributor_id", { length: 64 }).references(
      () => distributorsTable.id
    ),
    routeId: varchar("route_id", { length: 64 }).references(
      () => distributionRoutesTable.id
    ),
    status: salesOrderStatusEnum("status").notNull().default("DRAFT"),
    orderDate: timestamp("order_date", { withTimezone: true }).notNull().defaultNow(),
    expectedDeliveryDate: timestamp("expected_delivery_date", { withTimezone: true }),
    currency: varchar("currency", { length: 3 }).notNull().default("BDT"),
    subtotalAmount: numeric("subtotal_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    discountAmount: numeric("discount_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    taxAmount: numeric("tax_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    totalAmount: numeric("total_amount", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    totalWeightKg: numeric("total_weight_kg", { precision: 18, scale: 4 }).default(
      "0.0000"
    ),
    creditLimitChecked: boolean("credit_limit_checked").notNull().default(false),
    creditHoldReason: text("credit_hold_reason"),
    overrideCreditLimit: boolean("override_credit_limit").notNull().default(false),
    overrideReason: text("override_reason"),
    commissionAmount: numeric("commission_amount", { precision: 18, scale: 4 }).default("0.0000"),
    generatedInvoiceId: varchar("generated_invoice_id", { length: 64 }).references(
      () => salesInvoicesTable.id
    ),
    commissionJournalEntryId: varchar("commission_journal_entry_id", {
      length: 64,
    }).references(() => journalEntriesTable.id),
    notes: text("notes"),
    createdBy: varchar("created_by", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    wholesaleOrderNumIdx: uniqueIndex("wholesale_orders_business_number_idx").on(
      table.businessId,
      table.orderNumber
    ),
  })
);

// ============================================================================
// 6. WHOLESALE ORDER ITEMS TABLE
// ============================================================================
export const wholesaleOrderItemsTable = pgTable(
  "wholesale_order_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    salesOrderId: varchar("sales_order_id", { length: 64 })
      .notNull()
      .references(() => wholesaleSalesOrdersTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id),
    variantId: varchar("variant_id", { length: 64 }).references(
      () => productVariantsTable.id
    ),
    unitId: varchar("unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id),
    orderedQuantity: numeric("ordered_quantity", { precision: 18, scale: 4 }).notNull(),
    deliveredQuantity: numeric("delivered_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    unitPrice: numeric("unit_price", { precision: 18, scale: 4 }).notNull(),
    unitCostEstimate: numeric("unit_cost_estimate", { precision: 18, scale: 4 }).default(
      "0.0000"
    ),
    discountAmount: numeric("discount_amount", { precision: 18, scale: 4 }).default(
      "0.0000"
    ),
    lineTotal: numeric("line_total", { precision: 18, scale: 4 }).notNull(),
  }
);

// ============================================================================
// 7. DELIVERIES TABLE (Delivery Execution Manifest / Trip / Dispatch)
// ============================================================================
export const deliveriesTable = pgTable(
  "deliveries",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .notNull()
      .references(() => branchesTable.id),
    warehouseId: varchar("warehouse_id", { length: 64 })
      .notNull()
      .references(() => warehousesTable.id),
    deliveryNumber: varchar("delivery_number", { length: 64 }).notNull(),
    salesOrderId: varchar("sales_order_id", { length: 64 })
      .notNull()
      .references(() => wholesaleSalesOrdersTable.id),
    routeId: varchar("route_id", { length: 64 }).references(
      () => distributionRoutesTable.id
    ),
    status: deliveryStatusEnum("status").notNull().default("PLANNED"),
    scheduledDate: timestamp("scheduled_date", { withTimezone: true }).notNull().defaultNow(),
    dispatchedAt: timestamp("dispatched_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    driverName: varchar("driver_name", { length: 128 }),
    driverPhone: varchar("driver_phone", { length: 32 }),
    vehiclePlateNumber: varchar("vehicle_plate_number", { length: 64 }), // String in V8, FK in V10
    totalWeightKg: numeric("total_weight_kg", { precision: 18, scale: 4 }).default(
      "0.0000"
    ),
    proofOfDeliveryRef: varchar("proof_of_delivery_ref", { length: 128 }),
    receiverName: varchar("receiver_name", { length: 128 }),
    receiverPhone: varchar("receiver_phone", { length: 32 }),
    actualLatitude: numeric("actual_latitude", { precision: 10, scale: 7 }),
    actualLongitude: numeric("actual_longitude", { precision: 10, scale: 7 }),
    deliveryRemarks: text("delivery_remarks"),
    stockMovementId: varchar("stock_movement_id", { length: 64 }),
    salesInvoiceId: varchar("sales_invoice_id", { length: 64 }).references(
      () => salesInvoicesTable.id
    ),
    createdBy: varchar("created_by", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    deliveryNumberIdx: uniqueIndex("deliveries_business_number_idx").on(
      table.businessId,
      table.deliveryNumber
    ),
  })
);

// ============================================================================
// 8. DELIVERY ITEMS TABLE
// ============================================================================
export const deliveryItemsTable = pgTable(
  "delivery_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    deliveryId: varchar("delivery_id", { length: 64 })
      .notNull()
      .references(() => deliveriesTable.id, { onDelete: "cascade" }),
    orderItemId: varchar("order_item_id", { length: 64 })
      .notNull()
      .references(() => wholesaleOrderItemsTable.id),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id),
    dispatchedQuantity: numeric("dispatched_quantity", { precision: 18, scale: 4 }).notNull(),
    deliveredQuantity: numeric("delivered_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    returnedQuantity: numeric("returned_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    damagedQuantity: numeric("damaged_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    returnReason: text("return_reason"),
  }
);

// ============================================================================
// 9. DELIVERY COLLECTIONS TABLE
// ============================================================================
export const deliveryCollectionsTable = pgTable(
  "delivery_collections",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .notNull()
      .references(() => branchesTable.id),
    collectionNumber: varchar("collection_number", { length: 64 }).notNull(),
    deliveryId: varchar("delivery_id", { length: 64 }).references(() => deliveriesTable.id),
    salesOrderId: varchar("sales_order_id", { length: 64 }).references(
      () => wholesaleSalesOrdersTable.id
    ),
    salesInvoiceId: varchar("sales_invoice_id", { length: 64 }).references(
      () => salesInvoicesTable.id
    ),
    customerId: varchar("customer_id", { length: 64 })
      .notNull()
      .references(() => customersTable.id),
    status: collectionStatusEnum("status").notNull().default("CLEARED"),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    amount: numeric("amount", { precision: 18, scale: 4 }).notNull(),
    destinationAccountId: varchar("destination_account_id", { length: 64 })
      .notNull()
      .references(() => accountsTable.id),
    referenceNumber: varchar("reference_number", { length: 128 }),
    chequeNumber: varchar("cheque_number", { length: 64 }),
    chequeDate: timestamp("cheque_date", { withTimezone: true }),
    collectionDate: timestamp("collection_date", { withTimezone: true })
      .notNull()
      .defaultNow(),
    journalEntryId: varchar("journal_entry_id", { length: 64 }).references(
      () => journalEntriesTable.id
    ),
    collectedBy: varchar("collected_by", { length: 64 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    collectionNumIdx: uniqueIndex("delivery_collections_business_number_idx").on(
      table.businessId,
      table.collectionNumber
    ),
  })
);
