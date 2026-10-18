import { pgTable, varchar, timestamp, text, boolean, integer, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";
import { warehousesTable } from "./warehouses";

export const userStatusEnum = pgEnum("user_status", ["ACTIVE", "INVITED", "SUSPENDED", "DEACTIVATED"]);
export const sessionStatusEnum = pgEnum("session_status", ["ACTIVE", "REVOKED", "EXPIRED"]);

export const usersTable = pgTable("users", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  clerkUserId: varchar("clerk_user_id", { length: 128 }).unique(),
  displayName: varchar("display_name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).unique(),
  position: varchar("position", { length: 100 }),
  permissions: jsonb("permissions").$type<Record<string, boolean>>().default({}),
  passwordHash: text("password_hash"),
  passwordEncrypted: text("password_encrypted"),
  passwordEncryptionIv: varchar("password_encryption_iv", { length: 64 }),
  passwordEncryptionTag: varchar("password_encryption_tag", { length: 64 }),
  createdByOwnerId: varchar("created_by_owner_id", { length: 64 }).references((): any => usersTable.id, { onDelete: "set null" }),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  status: userStatusEnum("status").notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const organizationUsersTable = pgTable("organization_users", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id", { length: 64 })
    .notNull()
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  userId: varchar("user_id", { length: 64 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  isOwner: boolean("is_owner").notNull().default(false),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rolesTable = pgTable("roles", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  organizationId: varchar("organization_id", { length: 64 })
    .notNull()
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  code: varchar("code", { length: 50 }).notNull(),
  description: text("description"),
  isSystemRole: boolean("is_system_role").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const permissionsTable = pgTable("permissions", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code", { length: 100 }).notNull().unique(),
  module: varchar("module", { length: 50 }).notNull(),
  description: text("description").notNull(),
});

export const rolePermissionsTable = pgTable("role_permissions", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  roleId: varchar("role_id", { length: 64 })
    .notNull()
    .references(() => rolesTable.id, { onDelete: "cascade" }),
  permissionId: varchar("permission_id", { length: 64 })
    .notNull()
    .references(() => permissionsTable.id, { onDelete: "cascade" }),
});

export const userRoleAssignmentsTable = pgTable("user_role_assignments", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 64 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  roleId: varchar("role_id", { length: 64 })
    .notNull()
    .references(() => rolesTable.id, { onDelete: "cascade" }),
  organizationId: varchar("organization_id", { length: 64 })
    .notNull()
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  businessId: varchar("business_id", { length: 64 }).references(() => businessesTable.id, { onDelete: "cascade" }),
  branchId: varchar("branch_id", { length: 64 }).references(() => branchesTable.id, { onDelete: "cascade" }),
  warehouseId: varchar("warehouse_id", { length: 64 }).references(() => warehousesTable.id, { onDelete: "cascade" }),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessionsTable = pgTable("sessions", {
  id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id", { length: 64 })
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  sessionToken: varchar("session_token", { length: 255 }).notNull().unique(),
  status: sessionStatusEnum("status").notNull().default("ACTIVE"),
  ipAddress: varchar("ip_address", { length: 64 }),
  userAgent: text("user_agent"),
  permissionVersionAtLogin: integer("permission_version_at_login").notNull().default(1),
  lastActiveAt: timestamp("last_active_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
