import { pgTable, varchar, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { countriesTable } from "./country";

export const businessStatusEnum = pgEnum("business_status", ["ACTIVE", "INACTIVE", "PLANNING"]);
export const businessTypeEnum = pgEnum("business_type", [
  "MOBILE_RETAIL",
  "MOBILE_ACCESSORIES",
  "MOBILE_REPAIR",
  "AGRICULTURE_FARMING",
  "FRESH_PRODUCE",
  "GRAIN_PROCUREMENT",
  "RICE_FLOUR_MILL",
  "WHOLESALE_DISTRIBUTION",
  "CLOTHING_APPAREL",
  "FOOTWEAR",
  "REAL_ESTATE_PROPERTY",
  "PROPERTY_MANAGEMENT",
  "LOGISTICS_VEHICLES",
  "GENERAL_TRADING",
]);

export const businessesTable = pgTable("businesses", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id", { length: 64 })
    .notNull()
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  code: varchar("code", { length: 64 }).notNull(),
  businessType: businessTypeEnum("business_type").notNull(),
  countryCode: varchar("country_code", { length: 2 })
    .notNull()
    .default("BD")
    .references(() => countriesTable.code, { onDelete: "restrict" }),
  baseCurrencyCode: varchar("base_currency_code", { length: 3 }).notNull().default("BDT"),
  fiscalYearStart: timestamp("fiscal_year_start", { withTimezone: true }),
  status: businessStatusEnum("status").notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BusinessRecord = typeof businessesTable.$inferSelect;
export type InsertBusiness = typeof businessesTable.$inferInsert;
