import { pgTable, varchar, timestamp, text, numeric, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { businessDocumentsTable } from "./documents";

export const approvalRequestStatusEnum = pgEnum("approval_request_status", [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]);

export const approvalRequestsTable = pgTable("approval_requests", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id", { length: 64 })
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  businessId: varchar("business_id", { length: 64 })
    .references(() => businessesTable.id, { onDelete: "cascade" }),
  documentId: varchar("document_id", { length: 64 })
    .notNull()
    .references(() => businessDocumentsTable.id, { onDelete: "cascade" }),
  actionType: varchar("action_type", { length: 64 }).notNull(),
  status: approvalRequestStatusEnum("status").notNull().default("PENDING"),
  threshold: numeric("threshold", { precision: 18, scale: 4 }),
  reason: text("reason"),
  payload: jsonb("payload").$type<Record<string, unknown>>().default({}),
  requestedById: varchar("requested_by_id", { length: 64 }),
  requestedByName: varchar("requested_by_name", { length: 255 }).notNull(),
  approvedById: varchar("approved_by_id", { length: 64 }),
  approvedByName: varchar("approved_by_name", { length: 255 }),
  requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
});
