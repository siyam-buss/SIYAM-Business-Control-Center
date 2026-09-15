import {
  pgTable,
  varchar,
  timestamp,
  text,
  boolean,
  numeric,
  integer,
  pgEnum,
  uniqueIndex,
  index,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { accountsTable } from "./accounting";
import { priceListsTable } from "./catalog";

export const customerTypeEnum = pgEnum("customer_type", [
  "INDIVIDUAL",
  "CORPORATE",
  "DEALER",
]);

export const supplierTypeEnum = pgEnum("supplier_type", [
  "VENDOR",
  "FARMER_PRODUCER",
  "MANUFACTURER",
  "SERVICE_PROVIDER",
]);

export const customersTable = pgTable(
  "customers",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    customerType: customerTypeEnum("customer_type").notNull().default("INDIVIDUAL"),
    code: varchar("code", { length: 32 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    companyName: varchar("company_name", { length: 255 }),
    email: varchar("email", { length: 255 }),
    phone: varchar("phone", { length: 32 }).notNull(),
    taxId: varchar("tax_id", { length: 64 }),
    creditLimit: numeric("credit_limit", { precision: 18, scale: 2 })
      .notNull()
      .default("0.00"),
    creditDays: integer("credit_days").notNull().default(0),
    defaultPriceListId: varchar("default_price_list_id", { length: 64 }).references(
      () => priceListsTable.id,
      { onDelete: "set null" }
    ),
    arAccountId: varchar("ar_account_id", { length: 64 }).references(
      () => accountsTable.id,
      { onDelete: "restrict" }
    ),
    billingAddress: jsonb("billing_address"),
    shippingAddress: jsonb("shipping_address"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("customers_business_code_idx").on(table.businessId, table.code),
    index("customers_business_phone_idx").on(table.businessId, table.phone),
    index("customers_business_idx").on(table.businessId),
  ]
);

export const suppliersTable = pgTable(
  "suppliers",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    supplierType: supplierTypeEnum("supplier_type").notNull().default("VENDOR"),
    code: varchar("code", { length: 32 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    contactPerson: varchar("contact_person", { length: 128 }),
    email: varchar("email", { length: 255 }),
    phone: varchar("phone", { length: 32 }).notNull(),
    taxId: varchar("tax_id", { length: 64 }),
    paymentTermsDays: integer("payment_terms_days").notNull().default(0),
    apAccountId: varchar("ap_account_id", { length: 64 }).references(
      () => accountsTable.id,
      { onDelete: "restrict" }
    ),
    address: jsonb("address"),
    bankDetails: jsonb("bank_details"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("suppliers_business_code_idx").on(table.businessId, table.code),
    index("suppliers_business_phone_idx").on(table.businessId, table.phone),
    index("suppliers_business_idx").on(table.businessId),
  ]
);

export type CustomerRecord = typeof customersTable.$inferSelect;
export type InsertCustomer = typeof customersTable.$inferInsert;
export type SupplierRecord = typeof suppliersTable.$inferSelect;
export type InsertSupplier = typeof suppliersTable.$inferInsert;
