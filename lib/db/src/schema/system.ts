import { pgTable, varchar, timestamp, text, jsonb, integer, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const idempotencyStatusEnum = pgEnum("idempotency_status", ["PROCESSING", "COMPLETED", "FAILED"]);
export const outboxStatusEnum = pgEnum("outbox_status", ["PENDING", "PUBLISHED", "FAILED", "DEAD_LETTER"]);

export const commandIdempotencyTable = pgTable("command_idempotency", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  idempotencyKey: varchar("idempotency_key", { length: 255 }).notNull().unique(),
  commandName: varchar("command_name", { length: 128 }).notNull(),
  actorId: varchar("actor_id", { length: 64 }),
  requestHash: varchar("request_hash", { length: 128 }).notNull(),
  status: idempotencyStatusEnum("status").notNull().default("PROCESSING"),
  responseStatusCode: integer("response_status_code"),
  responseBody: jsonb("response_body").$type<Record<string, unknown> | null>(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const outboxEventsTable = pgTable("outbox_events", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  aggregateType: varchar("aggregate_type", { length: 100 }).notNull(),
  aggregateId: varchar("aggregate_id", { length: 64 }).notNull(),
  eventType: varchar("event_type", { length: 100 }).notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  status: outboxStatusEnum("status").notNull().default("PENDING"),
  retryCount: integer("retry_count").notNull().default(0),
  lastError: text("last_error"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});
