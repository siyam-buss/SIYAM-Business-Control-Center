import { pgTable, varchar, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";
import { organizationsTable } from "./organizations";

export const warehouseStatusEnum = pgEnum("warehouse_status", ["ACTIVE", "INACTIVE", "FULL"]);
export const warehouseTypeEnum = pgEnum("warehouse_type", [
  "CENTRAL_STORE",
  "BRANCH_STORE",
  "COLD_STORAGE",
  "GRAIN_SILO",
  "MILL_GODOWN",
  "TRANSIT",
]);

export const warehousesTable = pgTable("warehouses", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id", { length: 64 })
    .notNull()
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  businessId: varchar("business_id", { length: 64 })
    .notNull()
    .references(() => businessesTable.id, { onDelete: "cascade" }),
  branchId: varchar("branch_id", { length: 64 })
    .notNull()
    .references(() => branchesTable.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 64 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  warehouseType: warehouseTypeEnum("warehouse_type").notNull().default("CENTRAL_STORE"),
  status: warehouseStatusEnum("status").notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type WarehouseRecord = typeof warehousesTable.$inferSelect;
export type InsertWarehouse = typeof warehousesTable.$inferInsert;
