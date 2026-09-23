// ============================================================================
// V9 BUSINESS AI MODULE — TYPES & INTERFACES
// ============================================================================

export type AiSkillCategory =
  | "ANALYTICS"
  | "FORECASTING"
  | "AUDIT_ANOMALY"
  | "INVENTORY"
  | "OPERATIONS"
  | "GENERAL";

export type AiIntentType =
  | "FINANCIAL_SUMMARY"
  | "INVENTORY_STATUS"
  | "FORECAST_QUERY"
  | "ANOMALY_AUDIT"
  | "GENERAL_ASSISTANCE"
  | "UNKNOWN";

export type AiResponseStatus =
  | "SUCCESS"
  | "SCOPE_DENIED"
  | "PARSE_FAILED"
  | "RATE_LIMITED"
  | "ERROR";

export type AiForecastType =
  | "SALES_DEMAND"
  | "STOCK_DEPLETION"
  | "CASH_FLOW"
  | "PURCHASE_REQUIREMENT";

export type AiAnomalyType =
  | "EXCESSIVE_DISCOUNT"
  | "UNUSUAL_REFUND"
  | "STOCK_SHRINKAGE"
  | "OFF_HOURS_CASH_MOVEMENT"
  | "LOGIN_FAILURE_SPIKE"
  | "VENDOR_PAYMENT_SPIKE"
  | "OTHER";

export type AiAnomalySeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type AiCacheScope = "ORGANIZATION" | "BUSINESS" | "BRANCH" | "USER";

export type AiProviderType = "GEMINI" | "OPENAI" | "ANTHROPIC" | "LOCAL_VLLM" | "MOCK";

// ============================================================================
// DATA PROVENANCE & ZERO-PII GUARANTEE
// ============================================================================
export interface DataProvenance {
  sourceTables: string[];
  period: string;
  scope: {
    organizationId: string;
    businessId?: string | null;
    branchId?: string | null;
    warehouseId?: string | null;
  };
  scopeLevel?: "ORGANIZATION" | "BUSINESS" | "BRANCH";
  branchId?: string | null;
  calculationTimestamp: string;
  aggregatedRecordCount: number;
  zeroPiiVerified: boolean;
  aggregationFunctionsUsed: string[];
}

// ============================================================================
// MODEL CONFIG RECORD
// ============================================================================
export interface AiModelConfigRecord {
  id: string;
  organizationId: string;
  businessId?: string | null;
  providerType: AiProviderType;
  providerName: string;
  modelName: string;
  apiEndpoint?: string | null;
  maxTokensPerQuery: number;
  dailyTokenQuota: number;
  dailyTokensConsumed: number;
  temperature: number;
  isActive: boolean;
  featureFlags: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// PROMPT TEMPLATES RECORD
// ============================================================================
export interface AiPromptTemplateRecord {
  id: string;
  skillCode: string;
  version: string;
  languageCode: string;
  systemPreamble: string;
  userPromptTemplate: string;
  outputSchema?: Record<string, unknown> | null;
  isActive: boolean;
  changeNotes?: string | null;
  createdBy?: string | null;
  createdAt: Date;
}

// ============================================================================
// SKILL REGISTRY RECORD
// ============================================================================
export interface AiSkillRegistryRecord {
  id: string;
  skillCode: string;
  displayNameEn: string;
  displayNameBn: string;
  description: string;
  category: AiSkillCategory;
  requiredPermission: string;
  minRequiredScope: AiCacheScope;
  handlerIdentifier: string;
  parametersSchema: Record<string, unknown>;
  isSystemSkill: boolean;
  isEnabled: boolean;
  isReadOnly?: boolean;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// CONVERSATIONS RECORD
// ============================================================================
export interface AiConversationRecord {
  id: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  userId: string;
  title: string;
  primaryLanguage: string;
  contextMetadata: Record<string, unknown>;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// AI QUERIES RECORD
// ============================================================================
export interface AiQueryRecord {
  id: string;
  conversationId?: string | null;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  warehouseId?: string | null;
  actorId: string;
  actorEmail: string;
  actorRoleName: string;
  actorPermissions: string[];
  rawQuery?: string;
  rawQueryText: string;
  queryHash?: string;
  detectedLanguage: "en" | "bn";
  parsedIntent: AiIntentType;
  matchedSkillId?: string | null;
  promptTemplateId?: string | null;
  executionStatus: AiResponseStatus;
  scopeFilterApplied: Record<string, unknown>;
  dataProvenance: DataProvenance;
  responseNarrative: string;
  responseStructured?: Record<string, unknown> | null;
  responseCached: boolean;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  sha256Hash: string;
  createdAt: Date;
}

// ============================================================================
// AI RESPONSE CACHE RECORD
// ============================================================================
export interface AiResponseCacheRecord {
  id: string;
  cacheKey: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  warehouseId?: string | null;
  cacheScope: AiCacheScope;
  scopeSignature: string;
  responsePayload: Record<string, unknown>;
  ttlSeconds: number;
  expiresAt: Date;
  createdAt: Date;
}

// ============================================================================
// AI INSIGHTS RECORD
// ============================================================================
export interface AiInsightRecord {
  id: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  category: string;
  severity: AiAnomalySeverity;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  metricImpact?: string | null;
  dataProvenance: Record<string, unknown>;
  isDismissed: boolean;
  dismissedBy?: string | null;
  validUntil: Date;
  createdAt: Date;
}

// ============================================================================
// AI ANOMALIES RECORD
// ============================================================================
export interface AiAnomalyRecord {
  id: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  anomalyType: AiAnomalyType;
  severity: AiAnomalySeverity;
  detectionMethod: string;
  sourceEntityType: string;
  sourceEntityId: string;
  sourceEntityNumber?: string | null;
  descriptionEn: string;
  descriptionBn: string;
  expectedValue?: number | null;
  actualValue?: number | null;
  zScore?: number | null;
  dataEvidence: Record<string, unknown>;
  investigationStatus: "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "DISMISSED";
  resolutionNotes?: string | null;
  resolvedBy?: string | null;
  resolvedAt?: Date | null;
  createdAt: Date;
}

// ============================================================================
// AI FORECASTS RECORD
// ============================================================================
export interface TimeSeriesForecastPoint {
  date: string;
  pointEstimate: number;
  lowerBound: number;
  upperBound: number;
}

export interface AiForecastRecord {
  id: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  warehouseId?: string | null;
  productId?: string | null;
  forecastType: AiForecastType;
  forecastHorizonDays: number;
  forecastStartDate: Date;
  forecastEndDate: Date;
  predictedMetricName: string;
  predictedPointEstimate: number;
  confidenceIntervalLow: number;
  confidenceIntervalHigh: number;
  confidenceLevelPercentage: number;
  modelConfidenceScore?: number;
  timeSeriesPoints: TimeSeriesForecastPoint[];
  projectionDataPoints?: TimeSeriesForecastPoint[];
  modelVersion: string;
  disclaimerBanner: string;
  dataProvenance: Record<string, unknown>;
  createdAt: Date;
}

// ============================================================================
// AI SUGGESTED QUESTIONS RECORD
// ============================================================================
export interface AiSuggestedQuestionRecord {
  id: string;
  roleName?: string | null;
  businessType?: string | null;
  category: AiSkillCategory;
  questionTextEn: string;
  questionTextBn: string;
  targetSkillCode?: string | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
}

// ============================================================================
// AI QUERY PERMISSION AUDIT LOG RECORD
// ============================================================================
export interface AiQueryPermissionLogRecord {
  id: string;
  queryId: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  actorId: string;
  actorEmail: string;
  actorRoleName: string;
  scopeCheckPassed: boolean;
  scopeViolationReason?: string | null;
  appliedScopeFilter: Record<string, unknown>;
  permissionKeysRequired: string[];
  permissionKeysHeld: string[];
  tablesAccessed: string[];
  columnsAccessed: string[];
  rowCountScanned: number;
  executionDurationMs: number;
  createdAt: Date;
}

// ============================================================================
// REQUEST / RESPONSE INTERFACES
// ============================================================================
export interface ExecuteAiQueryParams {
  query: string;
  conversationId?: string;
  organizationId?: string;
  businessId?: string;
  branchId?: string;
  warehouseId?: string;
  language?: "en" | "bn";
  actor: {
    id: string;
    email: string;
    displayName: string;
    roleId: string;
    roleName: string;
    organizationId: string;
    businessId?: string | null;
    branchId?: string | null;
    warehouseId?: string | null;
    permissions: string[];
  };
}

export interface AiQueryExecutionResult {
  queryId: string;
  conversationId?: string | null;
  question: string;
  detectedLanguage: "en" | "bn";
  intent: AiIntentType;
  skill: {
    code: string;
    name: string;
    category: AiSkillCategory;
  };
  answer: string;
  structuredData?: Record<string, unknown>;
  cached: boolean;
  dataProvenance: DataProvenance;
  disclaimer?: string;
  latencyMs: number;
}
