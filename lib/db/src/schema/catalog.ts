import {
  pgTable,
  varchar,
  timestamp,
  text,
  boolean,
  numeric,
  pgEnum,
  uniqueIndex,
  index,
  check,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { accountsTable, taxRatesTable, currenciesTable } from "./accounting";

export const productTypeEnum = pgEnum("product_type", [
  "GOODS",
  "SERVICE",
  "RAW_MATERIAL",
  "FINISHED_GOOD",
]);

export const productUnitsTable = pgTable(
  "product_units",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 64 }).notNull(),
    code: varchar("code", { length: 16 }).notNull(),
    symbol: varchar("symbol", { length: 8 }).notNull(),
    allowDecimals: boolean("allow_decimals").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("product_units_business_code_idx").on(table.businessId, table.code),
    index("product_units_business_idx").on(table.businessId),
  ]
);

export const productCategoriesTable = pgTable(
  "product_categories",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    parentId: varchar("parent_id", { length: 64 }),
    name: varchar("name", { length: 128 }).notNull(),
    slug: varchar("slug", { length: 128 }).notNull(),
    code: varchar("code", { length: 32 }).notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("product_categories_business_code_idx").on(table.businessId, table.code),
    index("product_categories_business_parent_idx").on(table.businessId, table.parentId),
  ]
);

export const brandsTable = pgTable(
  "brands",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 128 }).notNull(),
    code: varchar("code", { length: 32 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("brands_business_code_idx").on(table.businessId, table.code),
    index("brands_business_idx").on(table.businessId),
  ]
);

export const productsTable = pgTable(
  "products",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    categoryId: varchar("category_id", { length: 64 }).references(
      () => productCategoriesTable.id,
      { onDelete: "set null" }
    ),
    brandId: varchar("brand_id", { length: 64 }).references(() => brandsTable.id, {
      onDelete: "set null",
    }),
    primaryUnitId: varchar("primary_unit_id", { length: 64 })
      .notNull()
      .references(() => productUnitsTable.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 255 }).notNull(),
    sku: varchar("sku", { length: 64 }).notNull(),
    barcode: varchar("barcode", { length: 64 }),
    productType: productTypeEnum("product_type").notNull().default("GOODS"),
    description: text("description"),
    standardCost: numeric("standard_cost", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    standardPrice: numeric("standard_price", { precision: 18, scale: 4 })
      .notNull()
      .default("0.0000"),
    defaultTaxRateId: varchar("default_tax_rate_id", { length: 64 }).references(
      () => taxRatesTable.id,
      { onDelete: "set null" }
    ),
    incomeAccountId: varchar("income_account_id", { length: 64 }).references(
      () => accountsTable.id,
      { onDelete: "restrict" }
    ),
    expenseAccountId: varchar("expense_account_id", { length: 64 }).references(
      () => accountsTable.id,
      { onDelete: "restrict" }
    ),
    hasVariants: boolean("has_variants").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("products_business_sku_idx").on(table.businessId, table.sku),
    index("products_business_barcode_idx").on(table.businessId, table.barcode),
    index("products_business_category_idx").on(table.businessId, table.categoryId),
    check("products_cost_non_negative", sql`"standard_cost" >= 0`),
    check("products_price_non_negative", sql`"standard_price" >= 0`),
  ]
);

export const productVariantsTable = pgTable(
  "product_variants",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "cascade" }),
    sku: varchar("sku", { length: 64 }).notNull(),
    barcode: varchar("barcode", { length: 64 }),
    variantName: varchar("variant_name", { length: 255 }).notNull(),
    attributesJson: jsonb("attributes_json").notNull().default({}),
    costOverride: numeric("cost_override", { precision: 18, scale: 4 }),
    priceOverride: numeric("price_override", { precision: 18, scale: 4 }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("product_variants_product_sku_idx").on(table.productId, table.sku),
    index("product_variants_product_idx").on(table.productId),
  ]
);

export const priceListsTable = pgTable(
  "price_lists",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "restrict" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 128 }).notNull(),
    currencyCode: varchar("currency_code", { length: 3 })
      .notNull()
      .references(() => currenciesTable.code, { onDelete: "restrict" }),
    isDefault: boolean("is_default").notNull().default(false),
    validFrom: timestamp("valid_from", { withTimezone: true }),
    validTo: timestamp("valid_to", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("price_lists_business_name_idx").on(table.businessId, table.name),
    index("price_lists_business_idx").on(table.businessId),
  ]
);

export const priceListItemsTable = pgTable(
  "price_list_items",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    priceListId: varchar("price_list_id", { length: 64 })
      .notNull()
      .references(() => priceListsTable.id, { onDelete: "cascade" }),
    productId: varchar("product_id", { length: 64 })
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    productVariantId: varchar("product_variant_id", { length: 64 }).references(
      () => productVariantsTable.id,
      { onDelete: "cascade" }
    ),
    unitPrice: numeric("unit_price", { precision: 18, scale: 4 }).notNull(),
    minQuantity: numeric("min_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("1.0000"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("price_list_items_list_product_idx").on(table.priceListId, table.productId),
    check("price_list_items_unit_price_check", sql`"unit_price" >= 0`),
    check("price_list_items_min_qty_check", sql`"min_quantity" > 0`),
  ]
);

export type ProductUnitRecord = typeof productUnitsTable.$inferSelect;
export type InsertProductUnit = typeof productUnitsTable.$inferInsert;
export type ProductCategoryRecord = typeof productCategoriesTable.$inferSelect;
export type InsertProductCategory = typeof productCategoriesTable.$inferInsert;
export type BrandRecord = typeof brandsTable.$inferSelect;
export type InsertBrand = typeof brandsTable.$inferInsert;
export type ProductRecord = typeof productsTable.$inferSelect;
export type InsertProduct = typeof productsTable.$inferInsert;
export type ProductVariantRecord = typeof productVariantsTable.$inferSelect;
export type InsertProductVariant = typeof productVariantsTable.$inferInsert;
export type PriceListRecord = typeof priceListsTable.$inferSelect;
export type InsertPriceList = typeof priceListsTable.$inferInsert;
export type PriceListItemRecord = typeof priceListItemsTable.$inferSelect;
export type InsertPriceListItem = typeof priceListItemsTable.$inferInsert;
