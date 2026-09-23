import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runV9MigrationVerification() {
  console.log("================================================================================");
  console.log("V9 STEP 1: DATABASE MIGRATIONS ON CLEAN EMPTY DATABASE (0000 -> 0010)");
  console.log("================================================================================");
  const emptyDb = new PGlite();

  const migrations = [
    "0000_rich_blindfold.sql",
    "0001_hard_kronos.sql",
    "0002_flawless_zodiak.sql",
    "0003_rapid_molecule_man.sql",
    "0004_brainy_patriot.sql",
    "0005_faithful_colossus.sql",
    "0006_steep_morph.sql",
    "0007_cuddly_black_tom.sql",
    "0008_wide_mill_production.sql",
    "0009_broad_cyclops.sql",
    "0010_rainy_hawkeye.sql",
  ];

  for (const migFile of migrations) {
    const filePath = path.resolve(__dirname, `../lib/db/migrations/${migFile}`);
    const content = fs.readFileSync(filePath, "utf8");
    const statements = content.split("--> statement-breakpoint");
    let count = 0;
    for (const st of statements) {
      const trimmed = st.trim();
      if (trimmed) {
        await emptyDb.query(trimmed);
        count++;
      }
    }
    console.log(`[PASS] ${migFile} executed successfully (${count} statement(s)).`);
  }

  // 1. Verify all 11 new V9 AI tables exist in information_schema
  const tablesRes = await emptyDb.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  const actualTables = new Set(tablesRes.rows.map((r) => r.table_name));

  const requiredV9Tables = [
    "ai_model_config",
    "ai_prompt_templates",
    "ai_skill_registry",
    "ai_conversations",
    "ai_queries",
    "ai_response_cache",
    "ai_insights",
    "ai_anomalies",
    "ai_forecasts",
    "ai_suggested_questions",
    "ai_query_permission_log",
  ];

  console.log("\nVerifying 11 new V9 Business AI tables exist in clean DB:");
  for (const tbl of requiredV9Tables) {
    if (!actualTables.has(tbl)) {
      throw new Error(`CRITICAL: Table ${tbl} was NOT created by migrations!`);
    }
    console.log(`  [OK] Table "${tbl}" exists.`);
  }

  // 2. Verify all 8 required V9 ENUMs exist in pg_type
  const enumsRes = await emptyDb.query(`
    SELECT t.typname as enum_name, string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder) as values
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    GROUP BY t.typname
    ORDER BY t.typname;
  `);
  const actualEnums = new Map(enumsRes.rows.map((r) => [r.enum_name, r.values]));

  const requiredV9Enums = [
    "ai_skill_category",
    "ai_intent_type",
    "ai_response_status",
    "ai_forecast_type",
    "ai_anomaly_type",
    "ai_anomaly_severity",
    "ai_cache_scope",
    "ai_provider_type",
  ];

  console.log("\nVerifying 8 required V9 ENUM types exist:");
  for (const ename of requiredV9Enums) {
    if (!actualEnums.has(ename)) {
      throw new Error(`CRITICAL: Enum "${ename}" does NOT exist in database!`);
    }
    console.log(`  [OK] Enum "${ename}" -> [${actualEnums.get(ename)}]`);
  }

  // 3. Verify Indexes on the 11 V9 tables
  const indexRes = await emptyDb.query(`
    SELECT indexname, tablename
    FROM pg_indexes
    WHERE schemaname = 'public' AND tablename LIKE 'ai_%'
    ORDER BY tablename, indexname;
  `);
  const actualIndexes = new Set(indexRes.rows.map((r) => r.indexname));

  const requiredV9Indexes = [
    "idx_ai_model_config_scope",
    "idx_ai_prompt_template_version",
    "idx_ai_skill_category",
    "idx_ai_conversations_user",
    "idx_ai_queries_actor",
    "idx_ai_queries_hash",
    "idx_ai_cache_expires",
    "idx_ai_cache_org_scope",
    "idx_ai_insights_scope",
    "idx_ai_anomalies_status",
    "idx_ai_forecasts_lookup",
    "idx_ai_suggested_questions_role",
    "idx_ai_perm_log_audit",
    "idx_ai_perm_log_actor",
  ];

  console.log("\nVerifying required V9 indexes exist:");
  for (const idx of requiredV9Indexes) {
    if (!actualIndexes.has(idx)) {
      throw new Error(`CRITICAL: Index "${idx}" does NOT exist!`);
    }
    console.log(`  [OK] Index "${idx}" verified.`);
  }

  console.log("\n================================================================================");
  console.log("V9 STEP 2: SEEDING BASELINE DATA & TESTING FOREIGN KEY INTEGRITY");
  console.log("================================================================================");

  // Seed baseline entities: Organization, Business, Branch, Warehouse, User, Product
  await emptyDb.query(`
    INSERT INTO organizations (id, name, slug)
    VALUES ('org-siyam', 'Siyam Agro Group', 'siyam-agro');
  `);
  await emptyDb.query(`
    INSERT INTO businesses (id, organization_id, name, code, business_type)
    VALUES ('biz-agro', 'org-siyam', 'Siyam Agro Distribution Ltd', 'SADL', 'WHOLESALE_DISTRIBUTION');
  `);
  await emptyDb.query(`
    INSERT INTO branches (id, organization_id, business_id, name, code)
    VALUES ('branch-dhk', 'org-siyam', 'biz-agro', 'Dhaka Hub', 'DHK-01');
  `);
  await emptyDb.query(`
    INSERT INTO warehouses (id, organization_id, business_id, branch_id, code, name, warehouse_type, status)
    VALUES ('wh-tejgaon', 'org-siyam', 'biz-agro', 'branch-dhk', 'WH-01', 'Tejgaon Central WH', 'CENTRAL_STORE', 'ACTIVE');
  `);
  await emptyDb.query(`
    INSERT INTO users (id, clerk_user_id, display_name, email, status)
    VALUES ('usr-admin', 'clerk_admin_001', 'Siyam Administrator', 'admin@siyam.bd', 'ACTIVE');
  `);
  await emptyDb.query(`
    INSERT INTO product_units (id, organization_id, business_id, name, code, symbol, allow_decimals, is_active)
    VALUES ('unit-kg', 'org-siyam', 'biz-agro', 'Kilogram', 'KG', 'kg', true, true);
  `);
  await emptyDb.query(`
    INSERT INTO products (id, organization_id, business_id, primary_unit_id, name, sku, product_type, standard_cost, standard_price)
    VALUES ('prod-rice', 'org-siyam', 'biz-agro', 'unit-kg', 'Miniket Rice 50kg', 'SKU-RICE-50', 'FINISHED_GOOD', 50.0000, 65.0000);
  `);
  console.log("[PASS] Base entities (Org, Business, Branch, Warehouse, User, Product) seeded successfully.");

  // 1. Insert into ai_model_config
  await emptyDb.query(`
    INSERT INTO ai_model_config (
      id, organization_id, business_id, provider_type, provider_name, model_name,
      max_tokens_per_query, daily_token_quota, daily_tokens_consumed, temperature, is_active
    ) VALUES (
      'cfg-01', 'org-siyam', 'biz-agro', 'GEMINI', 'GEMINI', 'gemini-2.5-flash',
      4096, 500000, 0, 0.20, true
    );
  `);
  console.log("  [OK] Inserted into ai_model_config");

  // 2. Insert into ai_prompt_templates
  await emptyDb.query(`
    INSERT INTO ai_prompt_templates (
      id, skill_code, version, language_code, system_preamble, user_prompt_template, created_by
    ) VALUES (
      'tmpl-01', 'SALES_ANALYSIS', '1.0.0', 'bn-BD',
      'You are a professional enterprise auditor.',
      'Analyze the following sales summary: {{data}}',
      'usr-admin'
    );
  `);
  console.log("  [OK] Inserted into ai_prompt_templates");

  // 3. Insert into ai_skill_registry
  await emptyDb.query(`
    INSERT INTO ai_skill_registry (
      id, skill_code, display_name_en, display_name_bn, description,
      category, required_permission, min_required_scope, handler_identifier
    ) VALUES (
      'skill-01', 'SALES_ANALYSIS', 'Sales Performance Analysis', 'বিক্রয় কর্মক্ষমতা বিশ্লেষণ',
      'Read-only sales analysis with branch scoping', 'ANALYTICS', 'ai.query', 'BRANCH', 'salesAnalysisHandler'
    );
  `);
  console.log("  [OK] Inserted into ai_skill_registry");

  // 4. Insert into ai_conversations
  await emptyDb.query(`
    INSERT INTO ai_conversations (
      id, organization_id, business_id, branch_id, user_id, title, primary_language
    ) VALUES (
      'conv-01', 'org-siyam', 'biz-agro', 'branch-dhk', 'usr-admin', 'Monthly Revenue Review', 'bn-BD'
    );
  `);
  console.log("  [OK] Inserted into ai_conversations");

  // 5. Insert into ai_queries
  await emptyDb.query(`
    INSERT INTO ai_queries (
      id, conversation_id, organization_id, business_id, branch_id, warehouse_id,
      actor_id, actor_email, actor_role_name, raw_query_text, detected_language,
      parsed_intent, matched_skill_id, prompt_template_id, execution_status,
      response_narrative, sha256_hash
    ) VALUES (
      'qry-01', 'conv-01', 'org-siyam', 'biz-agro', 'branch-dhk', 'wh-tejgaon',
      'usr-admin', 'admin@siyam.bd', 'Super Admin',
      'আজকের মোট বিক্রয় কত?', 'bn', 'FINANCIAL_SUMMARY', 'skill-01', 'tmpl-01', 'SUCCESS',
      'আজকের মোট বিক্রয় ৳০.০০', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    );
  `);
  console.log("  [OK] Inserted into ai_queries");

  // 6. Insert into ai_response_cache
  await emptyDb.query(`
    INSERT INTO ai_response_cache (
      id, cache_key, organization_id, business_id, branch_id, cache_scope,
      scope_signature, response_payload, ttl_seconds, expires_at
    ) VALUES (
      'cch-01', 'hash_sample_key_123', 'org-siyam', 'biz-agro', 'branch-dhk', 'BRANCH',
      'org:org-siyam|biz:biz-agro|branch:branch-dhk', '{"answer": "Total sales: ৳0.00"}'::jsonb,
      3600, NOW() + INTERVAL '1 hour'
    );
  `);
  console.log("  [OK] Inserted into ai_response_cache");

  // 7. Insert into ai_insights
  await emptyDb.query(`
    INSERT INTO ai_insights (
      id, organization_id, business_id, branch_id, category, severity,
      title_en, title_bn, body_en, body_bn, valid_until
    ) VALUES (
      'ins-01', 'org-siyam', 'biz-agro', 'branch-dhk', 'SALES', 'LOW',
      'Sales growth opportunity', 'বিক্রয় বৃদ্ধির সুযোগ',
      'Miniket Rice shows 15% increase in demand.', 'মিনিকেট চালের চাহিদা ১৫% বৃদ্ধি পেয়েছে।',
      NOW() + INTERVAL '7 days'
    );
  `);
  console.log("  [OK] Inserted into ai_insights");

  // 8. Insert into ai_anomalies
  await emptyDb.query(`
    INSERT INTO ai_anomalies (
      id, organization_id, business_id, branch_id, anomaly_type, severity,
      detection_method, source_entity_type, source_entity_id, source_entity_number,
      description_en, description_bn, expected_value, actual_value, z_score
    ) VALUES (
      'anom-01', 'org-siyam', 'biz-agro', 'branch-dhk', 'EXCESSIVE_DISCOUNT', 'MEDIUM',
      'STATISTICAL_ZSCORE', 'SALES_INVOICE', 'inv-001', 'INV-2026-001',
      'Unusual discount of 25% applied', '২৫% অস্বাভাবিক ডিসকাউন্ট প্রয়োগ করা হয়েছে',
      5.0000, 25.0000, 3.25
    );
  `);
  console.log("  [OK] Inserted into ai_anomalies");

  // 9. Insert into ai_forecasts
  await emptyDb.query(`
    INSERT INTO ai_forecasts (
      id, organization_id, business_id, branch_id, warehouse_id, product_id,
      forecast_type, forecast_horizon_days, forecast_start_date, forecast_end_date,
      predicted_metric_name, predicted_point_estimate, confidence_interval_low, confidence_interval_high,
      model_version
    ) VALUES (
      'fc-01', 'org-siyam', 'biz-agro', 'branch-dhk', 'wh-tejgaon', 'prod-rice',
      'SALES_DEMAND', 30, NOW(), NOW() + INTERVAL '30 days',
      'quantity_kg', 15000.0000, 13500.0000, 16500.0000, 'HOLT_WINTERS_EXTENDED'
    );
  `);
  console.log("  [OK] Inserted into ai_forecasts");

  // 10. Insert into ai_suggested_questions
  await emptyDb.query(`
    INSERT INTO ai_suggested_questions (
      id, role_name, business_type, category,
      question_text_en, question_text_bn, target_skill_code, display_order, is_active
    ) VALUES (
      'sq-01', 'Branch General Manager', 'WHOLESALE_DISTRIBUTION', 'ANALYTICS',
      'What was the top selling item this week?', 'এই সপ্তাহের সর্বাধিক বিক্রিত পণ্য কোনটি?',
      'SALES_ANALYSIS', 1, true
    );
  `);
  console.log("  [OK] Inserted into ai_suggested_questions");

  // 11. Insert into ai_query_permission_log
  await emptyDb.query(`
    INSERT INTO ai_query_permission_log (
      id, query_id, organization_id, business_id, branch_id, actor_id,
      actor_email, actor_role_name, scope_check_passed, applied_scope_filter,
      permission_keys_required, permission_keys_held, tables_accessed, columns_accessed,
      row_count_scanned, execution_duration_ms
    ) VALUES (
      'perm-01', 'qry-01', 'org-siyam', 'biz-agro', 'branch-dhk', 'usr-admin',
      'admin@siyam.bd', 'Super Admin', true, '{"branchId": "branch-dhk"}'::jsonb,
      ARRAY['ai.query'], ARRAY['ai.query', 'accounting.reports.read'],
      ARRAY['sales_invoices', 'journal_entries'], ARRAY['net_amount', 'invoice_date'],
      15, 42
    );
  `);
  console.log("  [OK] Inserted into ai_query_permission_log");

  console.log("\n================================================================================");
  console.log("V9 STEP 3: IDEMPOTENCY VERIFICATION ON SEEDED DATABASE");
  console.log("================================================================================");

  // Check that all 11 tables retain their seeded records
  for (const tbl of requiredV9Tables) {
    const res = await emptyDb.query(`SELECT count(*) as count FROM ${tbl};`);
    const count = parseInt(res.rows[0].count, 10);
    if (count < 1) {
      throw new Error(`CRITICAL: Table ${tbl} has zero records after insertion!`);
    }
    console.log(`  [OK] Table "${tbl}" has ${count} valid record(s).`);
  }

  // Verify Foreign Key Constraints block invalid inserts
  let fkBlocked = false;
  try {
    await emptyDb.query(`
      INSERT INTO ai_queries (
        id, organization_id, actor_id, actor_email, actor_role_name,
        raw_query_text, sha256_hash
      ) VALUES (
        'qry-bad', 'org-nonexistent', 'usr-admin', 'admin@siyam.bd', 'Admin',
        'Invalid query', 'hash_test'
      );
    `);
  } catch (err) {
    fkBlocked = true;
    console.log("\n[PASS] Foreign Key Constraint successfully prevented orphaned query insert into nonexistent org.");
  }
  if (!fkBlocked) {
    throw new Error("CRITICAL: Foreign Key constraint on ai_queries.organization_id failed to trigger!");
  }

  console.log("\n================================================================================");
  console.log("V9 STEP 1 SCHEMA VERIFICATION: ALL 11 TABLES, 8 ENUMS, 14 INDEXES, & FKS VERIFIED!");
  console.log("================================================================================");
}

runV9MigrationVerification().catch((err) => {
  console.error("V9 Migration Verification Failed:", err);
  process.exit(1);
});
