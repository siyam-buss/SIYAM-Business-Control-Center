import {
  pgTable,
  varchar,
  numeric,
  timestamp,
  boolean,
  integer,
  text,
  jsonb,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { organizationsTable } from "./organizations";
import { businessesTable } from "./businesses";
import { branchesTable } from "./branches";
import { warehousesTable } from "./warehouses";
import { usersTable } from "./auth";
import { productsTable } from "./catalog";

// ============================================================================
// V9 BUSINESS AI ENUMS (8 ENUMS)
// ============================================================================

export const aiSkillCategoryEnum = pgEnum("ai_skill_category", [
  "ANALYTICS",
  "FORECASTING",
  "AUDIT_ANOMALY",
  "INVENTORY",
  "OPERATIONS",
  "GENERAL",
]);

export const aiIntentTypeEnum = pgEnum("ai_intent_type", [
  "FINANCIAL_SUMMARY",
  "INVENTORY_STATUS",
  "FORECAST_QUERY",
  "ANOMALY_AUDIT",
  "GENERAL_ASSISTANCE",
  "UNKNOWN",
]);

export const aiResponseStatusEnum = pgEnum("ai_response_status", [
  "SUCCESS",
  "SCOPE_DENIED",
  "PARSE_FAILED",
  "RATE_LIMITED",
  "ERROR",
]);

export const aiForecastTypeEnum = pgEnum("ai_forecast_type", [
  "SALES_DEMAND",
  "STOCK_DEPLETION",
  "CASH_FLOW",
  "PURCHASE_REQUIREMENT",
]);

export const aiAnomalyTypeEnum = pgEnum("ai_anomaly_type", [
  "EXCESSIVE_DISCOUNT",
  "UNUSUAL_REFUND",
  "STOCK_SHRINKAGE",
  "OFF_HOURS_CASH_MOVEMENT",
  "LOGIN_FAILURE_SPIKE",
  "VENDOR_PAYMENT_SPIKE",
  "OTHER",
]);

export const aiAnomalySeverityEnum = pgEnum("ai_anomaly_severity", [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
]);

export const aiCacheScopeEnum = pgEnum("ai_cache_scope", [
  "ORGANIZATION",
  "BUSINESS",
  "BRANCH",
  "USER",
]);

export const aiProviderTypeEnum = pgEnum("ai_provider_type", [
  "GEMINI",
  "OPENAI",
  "ANTHROPIC",
  "LOCAL_VLLM",
  "MOCK",
]);

// ============================================================================
// 1. AI MODEL CONFIG TABLE
// ============================================================================
export const aiModelConfigTable = pgTable(
  "ai_model_config",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .references(() => businessesTable.id),
    providerType: aiProviderTypeEnum("provider_type").notNull().default("GEMINI"),
    providerName: varchar("provider_name", { length: 50 }).notNull().default("GEMINI"),
    modelName: varchar("model_name", { length: 100 }).notNull().default("gemini-2.5-flash"),
    apiEndpoint: varchar("api_endpoint", { length: 255 }),
    maxTokensPerQuery: integer("max_tokens_per_query").notNull().default(4096),
    dailyTokenQuota: integer("daily_token_quota").notNull().default(500000),
    dailyTokensConsumed: integer("daily_tokens_consumed").notNull().default(0),
    temperature: numeric("temperature", { precision: 3, scale: 2 }).notNull().default("0.20"),
    isActive: boolean("is_active").notNull().default(true),
    featureFlags: jsonb("feature_flags").notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    orgBizProviderIdx: uniqueIndex("idx_ai_model_config_scope").on(
      table.organizationId,
      table.businessId,
      table.providerType
    ),
  })
);

// ============================================================================
// 2. AI PROMPT TEMPLATES TABLE
// ============================================================================
export const aiPromptTemplatesTable = pgTable(
  "ai_prompt_templates",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    skillCode: varchar("skill_code", { length: 100 }).notNull(),
    version: varchar("version", { length: 20 }).notNull().default("1.0.0"),
    languageCode: varchar("language_code", { length: 10 }).notNull().default("bn-BD"),
    systemPreamble: text("system_preamble").notNull(),
    userPromptTemplate: text("user_prompt_template").notNull(),
    outputSchema: jsonb("output_schema"),
    isActive: boolean("is_active").notNull().default(true),
    changeNotes: text("change_notes"),
    createdBy: varchar("created_by", { length: 64 }).references(() => usersTable.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    skillVerLangIdx: uniqueIndex("idx_ai_prompt_template_version").on(
      table.skillCode,
      table.version,
      table.languageCode
    ),
  })
);

// ============================================================================
// 3. AI SKILL REGISTRY TABLE
// ============================================================================
export const aiSkillRegistryTable = pgTable(
  "ai_skill_registry",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    skillCode: varchar("skill_code", { length: 100 }).unique().notNull(),
    displayNameEn: varchar("display_name_en", { length: 150 }).notNull(),
    displayNameBn: varchar("display_name_bn", { length: 255 }).notNull(),
    description: text("description").notNull(),
    category: aiSkillCategoryEnum("category").notNull().default("ANALYTICS"),
    requiredPermission: varchar("required_permission", { length: 100 }).notNull().default("ai.query"),
    minRequiredScope: aiCacheScopeEnum("min_required_scope").notNull().default("ORGANIZATION"),
    handlerIdentifier: varchar("handler_identifier", { length: 150 }).notNull(),
    parametersSchema: jsonb("parameters_schema").notNull().default(sql`'{}'::jsonb`),
    isSystemSkill: boolean("is_system_skill").notNull().default(true),
    isEnabled: boolean("is_enabled").notNull().default(true),
    metadata: jsonb("metadata").notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    categoryStatusIdx: index("idx_ai_skill_category").on(table.category, table.isEnabled),
  })
);

// ============================================================================
// 4. AI CONVERSATIONS TABLE
// ============================================================================
export const aiConversationsTable = pgTable(
  "ai_conversations",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .references(() => branchesTable.id),
    userId: varchar("user_id", { length: 64 })
      .notNull()
      .references(() => usersTable.id),
    title: varchar("title", { length: 255 }).notNull(),
    primaryLanguage: varchar("primary_language", { length: 10 }).notNull().default("bn-BD"),
    contextMetadata: jsonb("context_metadata").notNull().default(sql`'{}'::jsonb`),
    isArchived: boolean("is_archived").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    userOrgIdx: index("idx_ai_conversations_user").on(table.userId, table.organizationId, table.createdAt),
  })
);

// ============================================================================
// 5. AI QUERIES TABLE
// ============================================================================
export const aiQueriesTable = pgTable(
  "ai_queries",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    conversationId: varchar("conversation_id", { length: 64 })
      .references(() => aiConversationsTable.id),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .references(() => branchesTable.id),
    warehouseId: varchar("warehouse_id", { length: 64 })
      .references(() => warehousesTable.id),
    actorId: varchar("actor_id", { length: 64 })
      .notNull()
      .references(() => usersTable.id),
    actorEmail: varchar("actor_email", { length: 255 }).notNull(),
    actorRoleName: varchar("actor_role_name", { length: 100 }).notNull(),
    actorPermissions: text("actor_permissions").array().notNull().default(sql`'{}'::text[]`),
    rawQueryText: text("raw_query_text").notNull(),
    detectedLanguage: varchar("detected_language", { length: 10 }).notNull().default("bn"),
    parsedIntent: aiIntentTypeEnum("parsed_intent").notNull().default("GENERAL_ASSISTANCE"),
    matchedSkillId: varchar("matched_skill_id", { length: 64 })
      .references(() => aiSkillRegistryTable.id),
    promptTemplateId: varchar("prompt_template_id", { length: 64 })
      .references(() => aiPromptTemplatesTable.id),
    executionStatus: aiResponseStatusEnum("execution_status").notNull().default("SUCCESS"),
    scopeFilterApplied: jsonb("scope_filter_applied").notNull().default(sql`'{}'::jsonb`),
    dataProvenance: jsonb("data_provenance").notNull().default(sql`'{}'::jsonb`),
    responseNarrative: text("response_narrative").notNull(),
    responseStructured: jsonb("response_structured"),
    responseCached: boolean("response_cached").notNull().default(false),
    promptTokens: integer("prompt_tokens").notNull().default(0),
    completionTokens: integer("completion_tokens").notNull().default(0),
    latencyMs: integer("latency_ms").notNull().default(0),
    sha256Hash: varchar("sha256_hash", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    actorOrgIdx: index("idx_ai_queries_actor").on(table.actorId, table.organizationId, table.createdAt),
    hashIdx: index("idx_ai_queries_hash").on(table.sha256Hash),
  })
);

// ============================================================================
// 6. AI RESPONSE CACHE TABLE
// ============================================================================
export const aiResponseCacheTable = pgTable(
  "ai_response_cache",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    cacheKey: varchar("cache_key", { length: 64 }).unique().notNull(),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .references(() => branchesTable.id),
    cacheScope: aiCacheScopeEnum("cache_scope").notNull().default("ORGANIZATION"),
    scopeSignature: varchar("scope_signature", { length: 150 }).notNull(),
    responsePayload: jsonb("response_payload").notNull(),
    ttlSeconds: integer("ttl_seconds").notNull().default(3600),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    expiresAtIdx: index("idx_ai_cache_expires").on(table.expiresAt),
    orgScopeIdx: index("idx_ai_cache_org_scope").on(table.organizationId, table.cacheScope),
  })
);

// ============================================================================
// 7. AI INSIGHTS TABLE
// ============================================================================
export const aiInsightsTable = pgTable(
  "ai_insights",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .references(() => branchesTable.id),
    category: varchar("category", { length: 50 }).notNull().default("OPERATIONS"),
    severity: aiAnomalySeverityEnum("severity").notNull().default("LOW"),
    titleEn: varchar("title_en", { length: 255 }).notNull(),
    titleBn: varchar("title_bn", { length: 255 }).notNull(),
    bodyEn: text("body_en").notNull(),
    bodyBn: text("body_bn").notNull(),
    metricImpact: varchar("metric_impact", { length: 100 }),
    dataProvenance: jsonb("data_provenance").notNull().default(sql`'{}'::jsonb`),
    isDismissed: boolean("is_dismissed").notNull().default(false),
    dismissedBy: varchar("dismissed_by", { length: 64 }).references(() => usersTable.id),
    validUntil: timestamp("valid_until", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    scopeDismissedIdx: index("idx_ai_insights_scope").on(
      table.organizationId,
      table.businessId,
      table.branchId,
      table.isDismissed
    ),
  })
);

// ============================================================================
// 8. AI ANOMALIES TABLE
// ============================================================================
export const aiAnomaliesTable = pgTable(
  "ai_anomalies",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .references(() => branchesTable.id),
    anomalyType: aiAnomalyTypeEnum("anomaly_type").notNull().default("OTHER"),
    severity: aiAnomalySeverityEnum("severity").notNull().default("MEDIUM"),
    detectionMethod: varchar("detection_method", { length: 50 }).notNull().default("RULE_BASED"),
    sourceEntityType: varchar("source_entity_type", { length: 50 }).notNull(),
    sourceEntityId: varchar("source_entity_id", { length: 64 }).notNull(),
    sourceEntityNumber: varchar("source_entity_number", { length: 100 }),
    descriptionEn: text("description_en").notNull(),
    descriptionBn: text("description_bn").notNull(),
    expectedValue: numeric("expected_value", { precision: 18, scale: 4 }),
    actualValue: numeric("actual_value", { precision: 18, scale: 4 }),
    zScore: numeric("z_score", { precision: 6, scale: 2 }),
    dataEvidence: jsonb("data_evidence").notNull().default(sql`'{}'::jsonb`),
    investigationStatus: varchar("investigation_status", { length: 20 }).notNull().default("OPEN"),
    resolutionNotes: text("resolution_notes"),
    resolvedBy: varchar("resolved_by", { length: 64 }).references(() => usersTable.id),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    statusSeverityIdx: index("idx_ai_anomalies_status").on(
      table.organizationId,
      table.businessId,
      table.investigationStatus,
      table.severity
    ),
  })
);

// ============================================================================
// 9. AI FORECASTS TABLE
// ============================================================================
export const aiForecastsTable = pgTable(
  "ai_forecasts",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .references(() => branchesTable.id),
    warehouseId: varchar("warehouse_id", { length: 64 })
      .references(() => warehousesTable.id),
    productId: varchar("product_id", { length: 64 })
      .references(() => productsTable.id),
    forecastType: aiForecastTypeEnum("forecast_type").notNull().default("SALES_DEMAND"),
    forecastHorizonDays: integer("forecast_horizon_days").notNull().default(30),
    forecastStartDate: timestamp("forecast_start_date", { withTimezone: true }).notNull(),
    forecastEndDate: timestamp("forecast_end_date", { withTimezone: true }).notNull(),
    predictedMetricName: varchar("predicted_metric_name", { length: 100 }).notNull(),
    predictedPointEstimate: numeric("predicted_point_estimate", { precision: 18, scale: 4 }).notNull(),
    confidenceIntervalLow: numeric("confidence_interval_low", { precision: 18, scale: 4 }).notNull(),
    confidenceIntervalHigh: numeric("confidence_interval_high", { precision: 18, scale: 4 }).notNull(),
    confidenceLevelPercentage: numeric("confidence_level_percentage", { precision: 5, scale: 2 })
      .notNull()
      .default("95.00"),
    timeSeriesPoints: jsonb("time_series_points").notNull().default(sql`'[]'::jsonb`),
    modelVersion: varchar("model_version", { length: 50 }).notNull().default("HOLT_WINTERS_EXTENDED"),
    disclaimerBanner: varchar("disclaimer_banner", { length: 255 })
      .notNull()
      .default("ESTIMATE ONLY: Statistical projection based on historical trends. Subject to market variance."),
    dataProvenance: jsonb("data_provenance").notNull().default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    forecastLookupIdx: index("idx_ai_forecasts_lookup").on(
      table.organizationId,
      table.businessId,
      table.forecastType,
      table.forecastHorizonDays
    ),
  })
);

// ============================================================================
// 10. AI SUGGESTED QUESTIONS TABLE
// ============================================================================
export const aiSuggestedQuestionsTable = pgTable(
  "ai_suggested_questions",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    roleName: varchar("role_name", { length: 100 }),
    businessType: varchar("business_type", { length: 50 }),
    category: aiSkillCategoryEnum("category").notNull().default("GENERAL"),
    questionTextEn: varchar("question_text_en", { length: 255 }).notNull(),
    questionTextBn: varchar("question_text_bn", { length: 255 }).notNull(),
    targetSkillCode: varchar("target_skill_code", { length: 100 }),
    displayOrder: integer("display_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    roleActiveIdx: index("idx_ai_suggested_questions_role").on(table.roleName, table.isActive),
  })
);

// ============================================================================
// 11. AI QUERY PERMISSION LOG TABLE
// ============================================================================
export const aiQueryPermissionLogTable = pgTable(
  "ai_query_permission_log",
  {
    id: varchar("id", { length: 64 }).primaryKey().default(sql`gen_random_uuid()`),
    queryId: varchar("query_id", { length: 64 })
      .notNull()
      .references(() => aiQueriesTable.id, { onDelete: "cascade" }),
    organizationId: varchar("organization_id", { length: 64 })
      .notNull()
      .references(() => organizationsTable.id),
    businessId: varchar("business_id", { length: 64 })
      .references(() => businessesTable.id),
    branchId: varchar("branch_id", { length: 64 })
      .references(() => branchesTable.id),
    actorId: varchar("actor_id", { length: 64 })
      .notNull()
      .references(() => usersTable.id),
    actorEmail: varchar("actor_email", { length: 255 }).notNull(),
    actorRoleName: varchar("actor_role_name", { length: 100 }).notNull(),
    scopeCheckPassed: boolean("scope_check_passed").notNull(),
    scopeViolationReason: varchar("scope_violation_reason", { length: 255 }),
    appliedScopeFilter: jsonb("applied_scope_filter").notNull().default(sql`'{}'::jsonb`),
    permissionKeysRequired: text("permission_keys_required").array().notNull().default(sql`'{}'::text[]`),
    permissionKeysHeld: text("permission_keys_held").array().notNull().default(sql`'{}'::text[]`),
    tablesAccessed: text("tables_accessed").array().notNull().default(sql`'{}'::text[]`),
    columnsAccessed: text("columns_accessed").array().notNull().default(sql`'{}'::text[]`),
    rowCountScanned: integer("row_count_scanned").notNull().default(0),
    executionDurationMs: integer("execution_duration_ms").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    auditOrgScopeIdx: index("idx_ai_perm_log_audit").on(
      table.organizationId,
      table.scopeCheckPassed,
      table.createdAt
    ),
    actorIdx: index("idx_ai_perm_log_actor").on(table.actorId, table.createdAt),
  })
);
