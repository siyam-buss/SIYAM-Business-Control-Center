CREATE TYPE "public"."ai_anomaly_severity" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');--> statement-breakpoint
CREATE TYPE "public"."ai_anomaly_type" AS ENUM('EXCESSIVE_DISCOUNT', 'UNUSUAL_REFUND', 'STOCK_SHRINKAGE', 'OFF_HOURS_CASH_MOVEMENT', 'LOGIN_FAILURE_SPIKE', 'VENDOR_PAYMENT_SPIKE', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."ai_cache_scope" AS ENUM('ORGANIZATION', 'BUSINESS', 'BRANCH', 'USER');--> statement-breakpoint
CREATE TYPE "public"."ai_forecast_type" AS ENUM('SALES_DEMAND', 'STOCK_DEPLETION', 'CASH_FLOW', 'PURCHASE_REQUIREMENT');--> statement-breakpoint
CREATE TYPE "public"."ai_intent_type" AS ENUM('FINANCIAL_SUMMARY', 'INVENTORY_STATUS', 'FORECAST_QUERY', 'ANOMALY_AUDIT', 'GENERAL_ASSISTANCE', 'UNKNOWN');--> statement-breakpoint
CREATE TYPE "public"."ai_provider_type" AS ENUM('GEMINI', 'OPENAI', 'ANTHROPIC', 'LOCAL_VLLM', 'MOCK');--> statement-breakpoint
CREATE TYPE "public"."ai_response_status" AS ENUM('SUCCESS', 'SCOPE_DENIED', 'PARSE_FAILED', 'RATE_LIMITED', 'ERROR');--> statement-breakpoint
CREATE TYPE "public"."ai_skill_category" AS ENUM('ANALYTICS', 'FORECASTING', 'AUDIT_ANOMALY', 'INVENTORY', 'OPERATIONS', 'GENERAL');--> statement-breakpoint
CREATE TABLE "ai_anomalies" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64),
	"branch_id" varchar(64),
	"anomaly_type" "ai_anomaly_type" DEFAULT 'OTHER' NOT NULL,
	"severity" "ai_anomaly_severity" DEFAULT 'MEDIUM' NOT NULL,
	"detection_method" varchar(50) DEFAULT 'RULE_BASED' NOT NULL,
	"source_entity_type" varchar(50) NOT NULL,
	"source_entity_id" varchar(64) NOT NULL,
	"source_entity_number" varchar(100),
	"description_en" text NOT NULL,
	"description_bn" text NOT NULL,
	"expected_value" numeric(18, 4),
	"actual_value" numeric(18, 4),
	"z_score" numeric(6, 2),
	"data_evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"investigation_status" varchar(20) DEFAULT 'OPEN' NOT NULL,
	"resolution_notes" text,
	"resolved_by" varchar(64),
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_conversations" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64),
	"branch_id" varchar(64),
	"user_id" varchar(64) NOT NULL,
	"title" varchar(255) NOT NULL,
	"primary_language" varchar(10) DEFAULT 'bn-BD' NOT NULL,
	"context_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_forecasts" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64),
	"branch_id" varchar(64),
	"warehouse_id" varchar(64),
	"product_id" varchar(64),
	"forecast_type" "ai_forecast_type" DEFAULT 'SALES_DEMAND' NOT NULL,
	"forecast_horizon_days" integer DEFAULT 30 NOT NULL,
	"forecast_start_date" timestamp with time zone NOT NULL,
	"forecast_end_date" timestamp with time zone NOT NULL,
	"predicted_metric_name" varchar(100) NOT NULL,
	"predicted_point_estimate" numeric(18, 4) NOT NULL,
	"confidence_interval_low" numeric(18, 4) NOT NULL,
	"confidence_interval_high" numeric(18, 4) NOT NULL,
	"confidence_level_percentage" numeric(5, 2) DEFAULT '95.00' NOT NULL,
	"time_series_points" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"model_version" varchar(50) DEFAULT 'HOLT_WINTERS_EXTENDED' NOT NULL,
	"disclaimer_banner" varchar(255) DEFAULT 'ESTIMATE ONLY: Statistical projection based on historical trends. Subject to market variance.' NOT NULL,
	"data_provenance" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_insights" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64),
	"branch_id" varchar(64),
	"category" varchar(50) DEFAULT 'OPERATIONS' NOT NULL,
	"severity" "ai_anomaly_severity" DEFAULT 'LOW' NOT NULL,
	"title_en" varchar(255) NOT NULL,
	"title_bn" varchar(255) NOT NULL,
	"body_en" text NOT NULL,
	"body_bn" text NOT NULL,
	"metric_impact" varchar(100),
	"data_provenance" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_dismissed" boolean DEFAULT false NOT NULL,
	"dismissed_by" varchar(64),
	"valid_until" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_model_config" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64),
	"provider_type" "ai_provider_type" DEFAULT 'GEMINI' NOT NULL,
	"provider_name" varchar(50) DEFAULT 'GEMINI' NOT NULL,
	"model_name" varchar(100) DEFAULT 'gemini-2.5-flash' NOT NULL,
	"api_endpoint" varchar(255),
	"max_tokens_per_query" integer DEFAULT 4096 NOT NULL,
	"daily_token_quota" integer DEFAULT 500000 NOT NULL,
	"daily_tokens_consumed" integer DEFAULT 0 NOT NULL,
	"temperature" numeric(3, 2) DEFAULT '0.20' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"feature_flags" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_prompt_templates" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"skill_code" varchar(100) NOT NULL,
	"version" varchar(20) DEFAULT '1.0.0' NOT NULL,
	"language_code" varchar(10) DEFAULT 'bn-BD' NOT NULL,
	"system_preamble" text NOT NULL,
	"user_prompt_template" text NOT NULL,
	"output_schema" jsonb,
	"is_active" boolean DEFAULT true NOT NULL,
	"change_notes" text,
	"created_by" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_queries" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" varchar(64),
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64),
	"branch_id" varchar(64),
	"warehouse_id" varchar(64),
	"actor_id" varchar(64) NOT NULL,
	"actor_email" varchar(255) NOT NULL,
	"actor_role_name" varchar(100) NOT NULL,
	"actor_permissions" text[] DEFAULT '{}'::text[] NOT NULL,
	"raw_query_text" text NOT NULL,
	"detected_language" varchar(10) DEFAULT 'bn' NOT NULL,
	"parsed_intent" "ai_intent_type" DEFAULT 'GENERAL_ASSISTANCE' NOT NULL,
	"matched_skill_id" varchar(64),
	"prompt_template_id" varchar(64),
	"execution_status" "ai_response_status" DEFAULT 'SUCCESS' NOT NULL,
	"scope_filter_applied" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"data_provenance" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"response_narrative" text NOT NULL,
	"response_structured" jsonb,
	"response_cached" boolean DEFAULT false NOT NULL,
	"prompt_tokens" integer DEFAULT 0 NOT NULL,
	"completion_tokens" integer DEFAULT 0 NOT NULL,
	"latency_ms" integer DEFAULT 0 NOT NULL,
	"sha256_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_query_permission_log" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"query_id" varchar(64) NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64),
	"branch_id" varchar(64),
	"actor_id" varchar(64) NOT NULL,
	"actor_email" varchar(255) NOT NULL,
	"actor_role_name" varchar(100) NOT NULL,
	"scope_check_passed" boolean NOT NULL,
	"scope_violation_reason" varchar(255),
	"applied_scope_filter" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"permission_keys_required" text[] DEFAULT '{}'::text[] NOT NULL,
	"permission_keys_held" text[] DEFAULT '{}'::text[] NOT NULL,
	"tables_accessed" text[] DEFAULT '{}'::text[] NOT NULL,
	"columns_accessed" text[] DEFAULT '{}'::text[] NOT NULL,
	"row_count_scanned" integer DEFAULT 0 NOT NULL,
	"execution_duration_ms" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_response_cache" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cache_key" varchar(64) NOT NULL,
	"organization_id" varchar(64) NOT NULL,
	"business_id" varchar(64),
	"branch_id" varchar(64),
	"cache_scope" "ai_cache_scope" DEFAULT 'ORGANIZATION' NOT NULL,
	"scope_signature" varchar(150) NOT NULL,
	"response_payload" jsonb NOT NULL,
	"ttl_seconds" integer DEFAULT 3600 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_response_cache_cache_key_unique" UNIQUE("cache_key")
);
--> statement-breakpoint
CREATE TABLE "ai_skill_registry" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"skill_code" varchar(100) NOT NULL,
	"display_name_en" varchar(150) NOT NULL,
	"display_name_bn" varchar(255) NOT NULL,
	"description" text NOT NULL,
	"category" "ai_skill_category" DEFAULT 'ANALYTICS' NOT NULL,
	"required_permission" varchar(100) DEFAULT 'ai.query' NOT NULL,
	"min_required_scope" "ai_cache_scope" DEFAULT 'ORGANIZATION' NOT NULL,
	"handler_identifier" varchar(150) NOT NULL,
	"parameters_schema" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_system_skill" boolean DEFAULT true NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_skill_registry_skill_code_unique" UNIQUE("skill_code")
);
--> statement-breakpoint
CREATE TABLE "ai_suggested_questions" (
	"id" varchar(64) PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_name" varchar(100),
	"business_type" varchar(50),
	"category" "ai_skill_category" DEFAULT 'GENERAL' NOT NULL,
	"question_text_en" varchar(255) NOT NULL,
	"question_text_bn" varchar(255) NOT NULL,
	"target_skill_code" varchar(100),
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_anomalies" ADD CONSTRAINT "ai_anomalies_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_anomalies" ADD CONSTRAINT "ai_anomalies_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_anomalies" ADD CONSTRAINT "ai_anomalies_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_anomalies" ADD CONSTRAINT "ai_anomalies_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_forecasts" ADD CONSTRAINT "ai_forecasts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_forecasts" ADD CONSTRAINT "ai_forecasts_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_forecasts" ADD CONSTRAINT "ai_forecasts_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_forecasts" ADD CONSTRAINT "ai_forecasts_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_forecasts" ADD CONSTRAINT "ai_forecasts_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_insights" ADD CONSTRAINT "ai_insights_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_insights" ADD CONSTRAINT "ai_insights_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_insights" ADD CONSTRAINT "ai_insights_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_insights" ADD CONSTRAINT "ai_insights_dismissed_by_users_id_fk" FOREIGN KEY ("dismissed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_model_config" ADD CONSTRAINT "ai_model_config_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_model_config" ADD CONSTRAINT "ai_model_config_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_prompt_templates" ADD CONSTRAINT "ai_prompt_templates_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_queries" ADD CONSTRAINT "ai_queries_conversation_id_ai_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."ai_conversations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_queries" ADD CONSTRAINT "ai_queries_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_queries" ADD CONSTRAINT "ai_queries_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_queries" ADD CONSTRAINT "ai_queries_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_queries" ADD CONSTRAINT "ai_queries_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_queries" ADD CONSTRAINT "ai_queries_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_queries" ADD CONSTRAINT "ai_queries_matched_skill_id_ai_skill_registry_id_fk" FOREIGN KEY ("matched_skill_id") REFERENCES "public"."ai_skill_registry"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_queries" ADD CONSTRAINT "ai_queries_prompt_template_id_ai_prompt_templates_id_fk" FOREIGN KEY ("prompt_template_id") REFERENCES "public"."ai_prompt_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_query_permission_log" ADD CONSTRAINT "ai_query_permission_log_query_id_ai_queries_id_fk" FOREIGN KEY ("query_id") REFERENCES "public"."ai_queries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_query_permission_log" ADD CONSTRAINT "ai_query_permission_log_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_query_permission_log" ADD CONSTRAINT "ai_query_permission_log_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_query_permission_log" ADD CONSTRAINT "ai_query_permission_log_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_query_permission_log" ADD CONSTRAINT "ai_query_permission_log_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_response_cache" ADD CONSTRAINT "ai_response_cache_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_response_cache" ADD CONSTRAINT "ai_response_cache_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_response_cache" ADD CONSTRAINT "ai_response_cache_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_ai_anomalies_status" ON "ai_anomalies" USING btree ("organization_id","business_id","investigation_status","severity");--> statement-breakpoint
CREATE INDEX "idx_ai_conversations_user" ON "ai_conversations" USING btree ("user_id","organization_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_ai_forecasts_lookup" ON "ai_forecasts" USING btree ("organization_id","business_id","forecast_type","forecast_horizon_days");--> statement-breakpoint
CREATE INDEX "idx_ai_insights_scope" ON "ai_insights" USING btree ("organization_id","business_id","branch_id","is_dismissed");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_ai_model_config_scope" ON "ai_model_config" USING btree ("organization_id","business_id","provider_type");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_ai_prompt_template_version" ON "ai_prompt_templates" USING btree ("skill_code","version","language_code");--> statement-breakpoint
CREATE INDEX "idx_ai_queries_actor" ON "ai_queries" USING btree ("actor_id","organization_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_ai_queries_hash" ON "ai_queries" USING btree ("sha256_hash");--> statement-breakpoint
CREATE INDEX "idx_ai_perm_log_audit" ON "ai_query_permission_log" USING btree ("organization_id","scope_check_passed","created_at");--> statement-breakpoint
CREATE INDEX "idx_ai_perm_log_actor" ON "ai_query_permission_log" USING btree ("actor_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_ai_cache_expires" ON "ai_response_cache" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "idx_ai_cache_org_scope" ON "ai_response_cache" USING btree ("organization_id","cache_scope");--> statement-breakpoint
CREATE INDEX "idx_ai_skill_category" ON "ai_skill_registry" USING btree ("category","is_enabled");--> statement-breakpoint
CREATE INDEX "idx_ai_suggested_questions_role" ON "ai_suggested_questions" USING btree ("role_name","is_active");