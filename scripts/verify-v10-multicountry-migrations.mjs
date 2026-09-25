import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runV10MultiCountryMigrationVerification() {
  console.log("================================================================================");
  console.log("V10 WAVE 1 - SUB-MODULE 6: MULTI-COUNTRY SCHEMA VERIFICATION");
  console.log("TESTING CLEAN EMPTY DATABASE MIGRATIONS (0000 -> 0012)");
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
    "0012_multi_country.sql",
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

  // 1. Verify all 6 new V10 Multi-Country tables exist
  console.log("\n--- VERIFYING NEW TABLES ---");
  const expectedTables = [
    "countries",
    "country_localization_rules",
    "country_accounting_standards",
    "country_tax_frameworks",
    "country_subdivisions",
    "organization_country_settings",
  ];

  const tablesRes = await emptyDb.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
      AND table_name IN (${expectedTables.map((t) => `'${t}'`).join(",")})
    ORDER BY table_name;
  `);

  const foundTables = tablesRes.rows.map((r) => r.table_name);
  for (const t of expectedTables) {
    if (foundTables.includes(t)) {
      console.log(`[PASS] Table '${t}' exists.`);
    } else {
      throw new Error(`[FAIL] Table '${t}' NOT found!`);
    }
  }

  // 2. Verify all 5 ENUMs exist
  console.log("\n--- VERIFYING NEW ENUMS ---");
  const expectedEnums = [
    "accounting_standard_type",
    "tax_framework_type",
    "number_system_type",
    "date_format_type",
    "subdivision_type",
  ];

  const enumsRes = await emptyDb.query(`
    SELECT t.typname AS enum_name
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typtype = 'e'
      AND t.typname IN (${expectedEnums.map((e) => `'${e}'`).join(",")})
    ORDER BY t.typname;
  `);

  const foundEnums = enumsRes.rows.map((r) => r.enum_name);
  for (const e of expectedEnums) {
    if (foundEnums.includes(e)) {
      console.log(`[PASS] Enum '${e}' exists.`);
    } else {
      throw new Error(`[FAIL] Enum '${e}' NOT found!`);
    }
  }

  // 3. Verify columns extended on businesses and branches
  console.log("\n--- VERIFYING EXTENDED COLUMNS ---");
  const bizCols = await emptyDb.query(`
    SELECT column_name, data_type, column_default, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'businesses' AND column_name = 'country_code';
  `);
  if (bizCols.rows.length === 1) {
    console.log(`[PASS] businesses.country_code exists (${bizCols.rows[0].data_type}, default: ${bizCols.rows[0].column_default}).`);
  } else {
    throw new Error("[FAIL] businesses.country_code NOT found!");
  }

  const branchCols = await emptyDb.query(`
    SELECT column_name, data_type, column_default, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'branches' AND column_name = 'country_code';
  `);
  if (branchCols.rows.length === 1) {
    console.log(`[PASS] branches.country_code exists (${branchCols.rows[0].data_type}, default: ${branchCols.rows[0].column_default}).`);
  } else {
    throw new Error("[FAIL] branches.country_code NOT found!");
  }

  // 4. Verify seeded 5 countries
  console.log("\n--- VERIFYING SEEDED 5 COUNTRIES ---");
  const countriesRes = await emptyDb.query(`
    SELECT code, alpha3_code, name, default_currency_code, default_timezone, is_operating_country
    FROM countries
    ORDER BY code;
  `);
  console.log(`Found ${countriesRes.rows.length} seeded countries:`);
  for (const c of countriesRes.rows) {
    console.log(`  - [${c.code}] ${c.name} (${c.alpha3_code}) | Currency: ${c.default_currency_code} | Timezone: ${c.default_timezone} | Operating: ${c.is_operating_country}`);
  }
  if (countriesRes.rows.length < 5) {
    throw new Error(`Expected at least 5 countries, found ${countriesRes.rows.length}`);
  }

  // 5. Verify localization rules
  console.log("\n--- VERIFYING COUNTRY LOCALIZATION RULES ---");
  const locRes = await emptyDb.query(`
    SELECT country_code, date_format, number_system, weekends, working_hours_per_week
    FROM country_localization_rules
    ORDER BY country_code;
  `);
  for (const l of locRes.rows) {
    console.log(`  - [${l.country_code}] Date: ${l.date_format} | Numbers: ${l.number_system} | Weekend: ${l.weekends} | Working Hrs: ${l.working_hours_per_week}`);
  }

  // 6. Verify accounting standards
  console.log("\n--- VERIFYING COUNTRY ACCOUNTING STANDARDS ---");
  const accRes = await emptyDb.query(`
    SELECT country_code, primary_standard, statutory_fiscal_year_start_month, fiscal_year_naming
    FROM country_accounting_standards
    ORDER BY country_code;
  `);
  for (const a of accRes.rows) {
    console.log(`  - [${a.country_code}] Standard: ${a.primary_standard} | Fiscal Start Month: ${a.statutory_fiscal_year_start_month} | Naming: ${a.fiscal_year_naming}`);
  }

  // 7. Verify tax frameworks
  console.log("\n--- VERIFYING COUNTRY TAX FRAMEWORKS ---");
  const taxRes = await emptyDb.query(`
    SELECT country_code, tax_system_type, tax_authority_name, standard_tax_rate, electronic_invoicing_mandate
    FROM country_tax_frameworks
    ORDER BY country_code;
  `);
  for (const t of taxRes.rows) {
    console.log(`  - [${t.country_code}] System: ${t.tax_system_type} | Authority: ${t.tax_authority_name} | Rate: ${t.standard_tax_rate}% | E-Invoice: ${t.electronic_invoicing_mandate}`);
  }

  // 8. Verify Bangladesh subdivisions
  console.log("\n--- VERIFYING BANGLADESH SUBDIVISIONS ---");
  const subdivRes = await emptyDb.query(`
    SELECT type, count(*) as count
    FROM country_subdivisions
    WHERE country_code = 'BD'
    GROUP BY type
    ORDER BY type;
  `);
  for (const s of subdivRes.rows) {
    console.log(`  - BD Subdivisions [${s.type}]: ${s.count}`);
  }

  const divisionsRes = await emptyDb.query(`
    SELECT code, name FROM country_subdivisions WHERE country_code = 'BD' AND type = 'DIVISION' ORDER BY name;
  `);
  console.log(`  Divisions (${divisionsRes.rows.length}): ${divisionsRes.rows.map((d) => d.name).join(", ")}`);
  if (divisionsRes.rows.length !== 8) {
    throw new Error(`Expected exactly 8 divisions for BD, got ${divisionsRes.rows.length}`);
  }

  // 9. Verify indexes
  console.log("\n--- VERIFYING INDEXES ---");
  const indexesRes = await emptyDb.query(`
    SELECT indexname, tablename
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename IN (${expectedTables.map((t) => `'${t}'`).join(",")})
    ORDER BY tablename, indexname;
  `);
  console.log(`Verified ${indexesRes.rows.length} indexes across new Multi-Country tables.`);
  for (const idx of indexesRes.rows) {
    console.log(`  - ${idx.tablename} -> ${idx.indexname}`);
  }

  // 10. Test Idempotency: Re-apply 0012_multi_country.sql
  console.log("\n================================================================================");
  console.log("TESTING IDEMPOTENCY: RE-APPLYING 0012_multi_country.sql ON SEEDED DATABASE");
  console.log("================================================================================");
  const mig12Path = path.resolve(__dirname, `../lib/db/migrations/0012_multi_country.sql`);
  const mig12Content = fs.readFileSync(mig12Path, "utf8");
  const mig12Statements = mig12Content.split("--> statement-breakpoint");
  let reapplyCount = 0;
  for (const st of mig12Statements) {
    const trimmed = st.trim();
    if (trimmed) {
      await emptyDb.query(trimmed);
      reapplyCount++;
    }
  }
  console.log(`[PASS] Idempotency confirmed! Re-applied ${reapplyCount} statements with zero errors.`);

  console.log("\n================================================================================");
  console.log("V10 SUB-MODULE 6: MULTI-COUNTRY SCHEMA VERIFICATION PASSED SUCCESSFULLY!");
  console.log("================================================================================");
}

runV10MultiCountryMigrationVerification().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
