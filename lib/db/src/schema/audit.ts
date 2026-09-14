import { pgTable, varchar, timestamp, text, jsonb, integer } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";

export const auditLogsTable = pgTable("audit_logs", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id", { length: 64 })
    .references(() => organizationsTable.id, { onDelete: "set null" }),
  businessId: varchar("business_id", { length: 64 })
    .references(() => businessesTable.id, { onDelete: "set null" }),
  branchId: varchar("branch_id", { length: 64 })
    .references(() => branchesTable.id, { onDelete: "set null" }),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 100 }).notNull(),
  entityId: varchar("entity_id", { length: 64 }),
  actorId: varchar("actor_id", { length: 64 }),
  actorDisplayName: varchar("actor_display_name", { length: 255 }).notNull(),
  actorEmail: varchar("actor_email", { length: 255 }),
  reason: text("reason"),
  oldValues: jsonb("old_values").$type<Record<string, unknown> | null>(),
  newValues: jsonb("new_values").$type<Record<string, unknown> | null>(),
  requestId: varchar("request_id", { length: 128 }),
  correlationId: varchar("correlation_id", { length: 128 }),
  payloadHash: varchar("payload_hash", { length: 128 }).notNull(),
  eventVersion: integer("event_version").notNull().default(1),
  ipAddress: varchar("ip_address", { length: 64 }),
  userAgent: text("user_agent"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AuditLogRecord = typeof auditLogsTable.$inferSelect;
export type InsertAuditLog = typeof auditLogsTable.$inferInsert;
