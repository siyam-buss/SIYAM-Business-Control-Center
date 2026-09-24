import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runV10MultiCurrencyMigrationVerification() {
  console.log("================================================================================");
  console.log("V10 WAVE 1 - SUB-MODULE 5: MULTI-CURRENCY SCHEMA VERIFICATION");
  console.log("TESTING CLEAN EMPTY DATABASE MIGRATIONS (0000 -> 0011)");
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
    "0011_curious_currency.sql",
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

  // 1. Verify all 4 new V10 Multi-Currency tables exist in information_schema
  const tablesRes = await emptyDb.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  const actualTables = new Set(tablesRes.rows.map((r) => r.table_name));

  const requiredV10Tables = [
    "exchange_rates",
    "currency_conversions",
    "currency_revaluations",
    "forex_gain_loss_entries",
  ];

  console.log("\nVerifying 4 new V10 Multi-Currency tables exist in clean DB:");
  for (const tbl of requiredV10Tables) {
    if (!actualTables.has(tbl)) {
      throw new Error(`CRITICAL: Table ${tbl} was NOT created by migrations!`);
    }
    console.log(`  [OK] Table "${tbl}" exists.`);
  }

  // 2. Verify all 4 required V10 ENUMs exist in pg_type
  const enumsRes = await emptyDb.query(`
    SELECT t.typname as enum_name, string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder) as values
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    GROUP BY t.typname
    ORDER BY t.typname;
  `);
  const actualEnums = new Map(enumsRes.rows.map((r) => [r.enum_name, r.values]));

  const requiredV10Enums = [
    "currency_pair_status",
    "exchange_rate_source",
    "revaluation_status",
    "forex_gain_loss_type",
  ];

  console.log("\nVerifying 4 required V10 ENUM types exist:");
  for (const ename of requiredV10Enums) {
    if (!actualEnums.has(ename)) {
      throw new Error(`CRITICAL: Enum "${ename}" does NOT exist in database!`);
    }
    console.log(`  [OK] Enum "${ename}" -> [${actualEnums.get(ename)}]`);
  }

  // 3. Verify extended columns exist in existing tables
  console.log("\nVerifying extended columns in existing tables:");
  const colChecks = [
    { table: "currencies", col: "iso_numeric_code" },
    { table: "currencies", col: "exchange_rate_rounding" },
    { table: "currencies", col: "display_format" },
    { table: "currencies", col: "is_operating_currency" },
    { table: "currencies", col: "updated_at" },
    { table: "journal_entries", col: "exchange_rate" },
    { table: "journal_entries", col: "base_currency" },
    { table: "journal_entries", col: "base_amount" },
    { table: "journal_lines", col: "foreign_amount" },
    { table: "journal_lines", col: "base_amount" },
    { table: "journal_lines", col: "exchange_rate" },
    { table: "sales_invoices", col: "exchange_rate" },
    { table: "sales_invoices", col: "base_currency" },
    { table: "sales_invoices", col: "base_total_amount" },
    { table: "sales_invoices", col: "base_paid_amount" },
    { table: "sales_invoices", col: "base_balance_amount" },
  ];

  for (const check of colChecks) {
    const res = await emptyDb.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = '${check.table}' AND column_name = '${check.col}';
    `);
    if (res.rows.length === 0) {
      throw new Error(`CRITICAL: Column "${check.col}" in table "${check.table}" does NOT exist!`);
    }
    console.log(`  [OK] Column "${check.table}.${check.col}" exists (${res.rows[0].data_type}).`);
  }

  console.log("\n================================================================================");
  console.log("TESTING SEEDED DATA & MULTI-CURRENCY TRANSACTION WORKFLOW INTEGRITY");
  console.log("================================================================================");

  // Seed baseline organization, business, branch, user
  const orgId = "00000000-0000-4000-8000-000000000001";
  const bizId = "00000000-0000-4000-8000-000000000002";
  const branchId = "00000000-0000-4000-8000-000000000003";

  await emptyDb.query(`
    INSERT INTO organizations (id, name, slug, base_currency_code)
    VALUES ('${orgId}', 'Siyam Group International', 'siyam-intl', 'BDT');
  `);

  await emptyDb.query(`
    INSERT INTO businesses (id, organization_id, name, code, business_type)
    VALUES ('${bizId}', '${orgId}', 'Siyam Global Trading', 'SGT-01', 'GENERAL_TRADING');
  `);

  await emptyDb.query(`
    INSERT INTO branches (id, organization_id, business_id, name, code)
    VALUES ('${branchId}', '${orgId}', '${bizId}', 'Dhaka HQ Branch', 'BR-DHK');
  `);

  // Seed currencies (BDT base, USD foreign, EUR foreign)
  await emptyDb.query(`
    INSERT INTO currencies (code, name, minor_unit, symbol, is_base, active, iso_numeric_code, exchange_rate_rounding, is_operating_currency)
    VALUES 
      ('BDT', 'Bangladeshi Taka', 2, '৳', true, true, '050', 2, true),
      ('USD', 'United States Dollar', 2, '$', false, true, '840', 4, true),
      ('EUR', 'Euro', 2, '€', false, true, '978', 4, true)
    ON CONFLICT (code) DO UPDATE SET 
      iso_numeric_code = EXCLUDED.iso_numeric_code,
      is_operating_currency = EXCLUDED.is_operating_currency;
  `);
  console.log("  [PASS] Seeded Currencies: BDT (Base ৳), USD ($), EUR (€).");

  // 1. Insert and verify Exchange Rates
  const rateId = "rate-usd-bdt-001";
  await emptyDb.query(`
    INSERT INTO exchange_rates (
      id, organization_id, business_id, from_currency, to_currency,
      rate, inverse_rate, source, source_reference, effective_date, status
    ) VALUES (
      '${rateId}', '${orgId}', '${bizId}', 'USD', 'BDT',
      121.50000000, 0.00823045, 'CENTRAL_BANK', 'Bangladesh Bank Reference Rate', NOW(), 'ACTIVE'
    );
  `);

  const rateCheck = await emptyDb.query(`SELECT * FROM exchange_rates WHERE id = '${rateId}';`);
  if (rateCheck.rows.length === 0 || Number(rateCheck.rows[0].rate) !== 121.5) {
    throw new Error("CRITICAL: Exchange rate insert/select verification failed!");
  }
  console.log(`  [PASS] exchange_rates table verified: 1 USD = ${rateCheck.rows[0].rate} BDT (Inverse: ${rateCheck.rows[0].inverse_rate}).`);

  // 2. Insert and verify Currency Conversion logging
  const convId = "conv-export-001";
  await emptyDb.query(`
    INSERT INTO currency_conversions (
      id, organization_id, business_id, branch_id,
      source_entity_type, source_entity_id,
      from_currency, to_currency, from_amount, exchange_rate, converted_amount,
      rate_source, conversion_purpose
    ) VALUES (
      '${convId}', '${orgId}', '${bizId}', '${branchId}',
      'SALES_INVOICE', 'INV-EXP-2026-001',
      'USD', 'BDT', 5000.0000, 121.50000000, 607500.0000,
      'CENTRAL_BANK', 'Export invoice conversion to base ledger currency'
    );
  `);

  const convCheck = await emptyDb.query(`SELECT * FROM currency_conversions WHERE id = '${convId}';`);
  if (convCheck.rows.length === 0 || Number(convCheck.rows[0].converted_amount) !== 607500) {
    throw new Error("CRITICAL: Currency conversion record verification failed!");
  }
  console.log(`  [PASS] currency_conversions verified: $5,000 USD @ 121.5 -> ৳${convCheck.rows[0].converted_amount} BDT.`);

  // 3. Insert and verify Accounting Period & Currency Revaluations
  const periodId = "period-2026-q1";
  await emptyDb.query(`
    INSERT INTO accounting_periods (id, business_id, period_name, starts_on, ends_on, status)
    VALUES ('${periodId}', '${bizId}', 'FY2026-Q1', '2026-01-01', '2026-03-31', 'OPEN');
  `);

  const revalId = "reval-2026-q1";
  await emptyDb.query(`
    INSERT INTO currency_revaluations (
      id, organization_id, business_id, revaluation_number, accounting_period_id,
      cutoff_date, status, total_accounts_revalued,
      total_unrealized_gain_base, total_unrealized_loss_base, net_unrealized_gain_loss_base
    ) VALUES (
      '${revalId}', '${orgId}', '${bizId}', 'REV-2026-Q1-001', '${periodId}',
      '2026-03-31 23:59:59+06', 'DRAFT', 3,
      25000.0000, 5000.0000, 20000.0000
    );
  `);

  const revalCheck = await emptyDb.query(`SELECT * FROM currency_revaluations WHERE id = '${revalId}';`);
  if (revalCheck.rows.length === 0 || Number(revalCheck.rows[0].net_unrealized_gain_loss_base) !== 20000) {
    throw new Error("CRITICAL: Currency revaluation verification failed!");
  }
  console.log(`  [PASS] currency_revaluations verified: Revaluation ${revalCheck.rows[0].revaluation_number} Net Unrealized Gain = ৳${revalCheck.rows[0].net_unrealized_gain_loss_base}.`);

  // 4. Insert Chart of Accounts: 7200 Forex Gain/Loss Account
  const acc7200Id = "00000000-0000-4000-8000-000000007200";
  await emptyDb.query(`
    INSERT INTO accounts (id, business_id, code, name, account_type, normal_balance, active)
    VALUES ('${acc7200Id}', '${bizId}', '7200', 'Foreign Exchange Gain / Loss', 'OTHER', 'CREDIT', true);
  `);

  // 5. Insert and verify Forex Gain/Loss Entry (Realized difference upon settlement)
  const forexEntryId = "forex-gain-001";
  await emptyDb.query(`
    INSERT INTO forex_gain_loss_entries (
      id, organization_id, business_id, branch_id,
      source_entity_type, source_entity_id,
      gain_loss_type, foreign_currency, foreign_amount,
      booking_exchange_rate, settlement_exchange_rate,
      base_booked_amount, base_settled_amount, gain_loss_base_amount,
      gl_account_id, notes
    ) VALUES (
      '${forexEntryId}', '${orgId}', '${bizId}', '${branchId}',
      'SALES_INVOICE', 'INV-EXP-2026-001',
      'REALIZED', 'USD', 5000.0000,
      120.00000000, 122.50000000,
      600000.0000, 612500.0000, 12500.0000,
      '${acc7200Id}', 'Realized Forex Gain on export settlement (Rate climbed from 120.0 to 122.5 BDT/USD)'
    );
  `);

  const forexCheck = await emptyDb.query(`SELECT * FROM forex_gain_loss_entries WHERE id = '${forexEntryId}';`);
  if (forexCheck.rows.length === 0 || Number(forexCheck.rows[0].gain_loss_base_amount) !== 12500) {
    throw new Error("CRITICAL: Forex gain/loss entry verification failed!");
  }
  console.log(`  [PASS] forex_gain_loss_entries verified: Realized Gain = ৳${forexCheck.rows[0].gain_loss_base_amount} BDT credited to Account 7200.`);

  // 6. Test Migration 0011 on a pre-existing (V1-V9) Seeded Database
  console.log("\n================================================================================");
  console.log("TESTING 0011 MIGRATION ON PRE-EXISTING SEEDED DATABASE (UPGRADE PATH)");
  console.log("================================================================================");
  const seededDb = new PGlite();

  // Run 0000 through 0010 first (simulating pre-existing V9 state)
  for (let i = 0; i <= 10; i++) {
    const migFile = migrations[i];
    const filePath = path.resolve(__dirname, `../lib/db/migrations/${migFile}`);
    const content = fs.readFileSync(filePath, "utf8");
    const statements = content.split("--> statement-breakpoint");
    for (const st of statements) {
      const trimmed = st.trim();
      if (trimmed) await seededDb.query(trimmed);
    }
  }

  // Seed standard V1-V9 tables in this DB before 0011 migration
  await seededDb.query(`
    INSERT INTO organizations (id, name, slug, base_currency_code)
    VALUES ('${orgId}', 'Siyam Group Existing', 'siyam-existing', 'BDT');
  `);
  await seededDb.query(`
    INSERT INTO businesses (id, organization_id, name, code, business_type)
    VALUES ('${bizId}', '${orgId}', 'Existing Business', 'EX-01', 'GENERAL_TRADING');
  `);
  await seededDb.query(`
    INSERT INTO branches (id, organization_id, business_id, name, code)
    VALUES ('${branchId}', '${orgId}', '${bizId}', 'Existing Branch', 'EX-BR');
  `);
  await seededDb.query(`
    INSERT INTO currencies (code, name, minor_unit, symbol, is_base, active)
    VALUES ('BDT', 'Bangladeshi Taka', 2, '৳', true, true);
  `);
  console.log("  [OK] Pre-existing V9 database seeded with baseline records.");

  // Now execute 0011_curious_currency.sql as an upgrade
  const v10MigPath = path.resolve(__dirname, "../lib/db/migrations/0011_curious_currency.sql");
  const v10Content = fs.readFileSync(v10MigPath, "utf8");
  const v10Statements = v10Content.split("--> statement-breakpoint");
  let v10Count = 0;
  for (const st of v10Statements) {
    const trimmed = st.trim();
    if (trimmed) {
      await seededDb.query(trimmed);
      v10Count++;
    }
  }
  console.log(`  [PASS] 0011 migration applied cleanly on pre-existing database (${v10Count} statements).`);

  // Verify default column values preserved on existing records
  const curCheck = await seededDb.query(`SELECT code, exchange_rate_rounding, display_format, is_operating_currency FROM currencies WHERE code = 'BDT';`);
  if (curCheck.rows.length === 0 || curCheck.rows[0].exchange_rate_rounding !== 4 || curCheck.rows[0].display_format !== "symbol_prefix") {
    throw new Error("CRITICAL: Default column values failed on existing records during upgrade!");
  }
  console.log("  [PASS] Pre-existing records automatically populated with valid V10 column defaults.");

  console.log("\n================================================================================");
  console.log("ALL V10 MULTI-CURRENCY MIGRATION TESTS PASSED (100% SUCCESS)");
  console.log("================================================================================");
}

runV10MultiCurrencyMigrationVerification().catch((err) => {
  console.error("MIGRATION VERIFICATION FAILED:", err);
  process.exit(1);
});
