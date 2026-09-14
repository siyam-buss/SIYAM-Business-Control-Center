import { pgTable, varchar, timestamp, text, boolean, numeric, jsonb, pgEnum, uniqueIndex, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";

export const documentStatusEnum = pgEnum("document_status", [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "POSTED",
  "REVERSED",
  "CANCELLED",
  "REJECTED",
]);

export const businessDocumentsTable = pgTable(
  "business_documents",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    branchId: varchar("branch_id", { length: 64 }).references(() => branchesTable.id, { onDelete: "cascade" }),
    documentNumber: varchar("document_number", { length: 64 }).notNull(),
    documentType: varchar("document_type", { length: 64 }).notNull(),
    status: documentStatusEnum("status").notNull().default("DRAFT"),
    documentDate: timestamp("document_date", { withTimezone: true }).notNull().defaultNow(),
    periodId: varchar("period_id", { length: 64 }),
    currency: varchar("currency", { length: 3 }).notNull().default("BDT"),
    totalAmount: numeric("total_amount", { precision: 18, scale: 4 }).notNull().default("0"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    isImmutable: boolean("is_immutable").notNull().default(false),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    postedBy: varchar("posted_by", { length: 64 }),
    reversedAt: timestamp("reversed_at", { withTimezone: true }),
    reversedBy: varchar("reversed_by", { length: 64 }),
    reversalReason: text("reversal_reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("business_documents_business_number_idx").on(table.businessId, table.documentNumber),
    index("business_documents_business_idx").on(table.businessId),
    index("business_documents_status_idx").on(table.status),
  ]
);

export const numberingSequencesTable = pgTable(
  "numbering_sequences",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id, { onDelete: "cascade" }),
    businessId: varchar("business_id", { length: 64 })
      .notNull()
      .references(() => businessesTable.id, { onDelete: "cascade" }),
    documentType: varchar("document_type", { length: 64 }).notNull(),
    prefix: varchar("prefix", { length: 20 }).notNull(),
    currentNumber: numeric("current_number", { precision: 12, scale: 0 }).notNull().default("0"),
    padding: numeric("padding", { precision: 2, scale: 0 }).notNull().default("6"),
    fiscalYear: varchar("fiscal_year", { length: 10 }),
  },
  (table) => [
    uniqueIndex("numbering_sequences_biz_doc_year_idx").on(
      table.businessId,
      table.documentType,
      table.fiscalYear
    ),
  ]
);
