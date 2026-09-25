import { pgTable, varchar, timestamp, text, boolean, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { businessesTable } from "./businesses";
import { organizationsTable } from "./organizations";
import { countriesTable } from "./country";

export const branchStatusEnum = pgEnum("branch_status", ["ACTIVE", "INACTIVE", "CLOSED"]);

export const branchesTable = pgTable("branches", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id", { length: 64 })
    .notNull()
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  businessId: varchar("business_id", { length: 64 })
    .notNull()
    .references(() => businessesTable.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 64 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  countryCode: varchar("country_code", { length: 2 })
    .notNull()
    .default("BD")
    .references(() => countriesTable.code, { onDelete: "restrict" }),
  timezone: varchar("timezone", { length: 64 }).notNull().default("Asia/Dhaka"),
  address: text("address"),
  isHeadquarters: boolean("is_headquarters").notNull().default(false),
  status: branchStatusEnum("status").notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BranchRecord = typeof branchesTable.$inferSelect;
export type InsertBranch = typeof branchesTable.$inferInsert;
