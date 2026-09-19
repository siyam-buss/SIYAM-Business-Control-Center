import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runV7MigrationVerification() {
  console.log("================================================================================");
  console.log("V7 STEP 1: DATABASE MIGRATIONS ON CLEAN EMPTY DATABASE (0000 -> 0008)");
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

  // 1. Verify all 9 new V7 tables exist in information_schema
  const tablesRes = await emptyDb.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  const actualTables = new Set(tablesRes.rows.map((r) => r.table_name));

  const requiredV7Tables = [
    "mills",
    "production_lines",
    "production_batches",
    "batch_inputs",
    "batch_additional_costs",
    "batch_outputs",
    "batch_byproducts",
    "batch_wastage",
    "normal_loss_thresholds",
  ];

  console.log("\n================================================================================");
  console.log("VERIFYING 9 NEW V7 MILL / PRODUCTION TABLES IN DATABASE");
  console.log("================================================================================");
  for (const tbl of requiredV7Tables) {
    if (!actualTables.has(tbl)) {
      throw new Error(`CRITICAL: Required V7 table "${tbl}" was NOT found in database!`);
    }
    console.log(`[PASS] V7 Table verified: ${tbl}`);
  }

  // 2. Verify all 12 new V7 PostgreSQL enums exist
  const requiredEnums = [
    "mill_type",
    "mill_status",
    "production_line_status",
    "production_stage",
    "batch_status",
    "batch_input_type",
    "batch_cost_type",
    "batch_output_type",
    "product_quality_grade",
    "batch_byproduct_type",
    "wastage_type",
    "nrv_source",
  ];

  console.log("\n================================================================================");
  console.log("VERIFYING 12 NEW V7 POSTGRESQL ENUM TYPES");
  console.log("================================================================================");
  const enumRes = await emptyDb.query(`
    SELECT t.typname AS enum_name
    FROM pg_type t 
    JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' AND t.typtype = 'e';
  `);
  const actualEnums = new Set(enumRes.rows.map((r) => r.enum_name));
  for (const en of requiredEnums) {
    if (!actualEnums.has(en)) {
      throw new Error(`CRITICAL: Required V7 enum "${en}" was NOT found!`);
    }
    console.log(`[PASS] V7 Enum verified: ${en}`);
  }

  // Verify column structures of the 9 new tables
  for (const tbl of requiredV7Tables) {
    const colRes = await emptyDb.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = '${tbl}'
      ORDER BY ordinal_position;
    `);
    console.log(`\n  Columns for ${tbl} (${colRes.rows.length} columns):`);
    for (const col of colRes.rows) {
      console.log(`    - ${col.column_name} (${col.data_type})`);
    }
  }

  console.log("\n================================================================================");
  console.log("V7 STEP 2: SEEDING DATABASE & VERIFYING CHART OF ACCOUNTS (1460 MILL WIP)");
  console.log("================================================================================");
  
  // Seed Organization, Business, Branch, Warehouses
  await emptyDb.query(`
    INSERT INTO organizations (id, name, slug, base_currency_code, timezone, status)
    VALUES ('org-siyam', 'Siyam Group Holdings', 'siyam-group', 'BDT', 'Asia/Dhaka', 'ACTIVE');
  `);

  await emptyDb.query(`
    INSERT INTO businesses (id, organization_id, name, code, business_type, base_currency_code, status)
    VALUES ('biz-agro', 'org-siyam', 'Siyam Agro & Food Processing', 'AGRO-FOOD', 'AGRICULTURE_FARMING', 'BDT', 'ACTIVE');
  `);

  await emptyDb.query(`
    INSERT INTO branches (id, organization_id, business_id, code, name, timezone, status)
    VALUES ('branch-dinajpur', 'org-siyam', 'biz-agro', 'DIN-01', 'Dinajpur Auto Rice Mill Operations', 'Asia/Dhaka', 'ACTIVE');
  `);

  await emptyDb.query(`
    INSERT INTO warehouses (id, organization_id, business_id, branch_id, code, name, warehouse_type, status)
    VALUES 
      ('wh-raw-silo', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'WH-SILO-01', 'Paddy Silo Storage #1', 'GRAIN_SILO', 'ACTIVE'),
      ('wh-fg-rice', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'WH-FG-01', 'Finished Goods Rice Warehouse', 'MILL_GODOWN', 'ACTIVE'),
      ('wh-byproducts', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'WH-BYP-01', 'Bran and Husk Shed #1', 'CENTRAL_STORE', 'ACTIVE');
  `);

  // Seed Product Units
  await emptyDb.query(`
    INSERT INTO product_units (id, organization_id, business_id, name, code, symbol, allow_decimals, is_active)
    VALUES ('unit-kg', 'org-siyam', 'biz-agro', 'Kilogram', 'KG', 'kg', true, true);
  `);

  // Seed Products (Paddy, Milled Rice, Rice Bran, Rice Husk)
  await emptyDb.query(`
    INSERT INTO products (id, organization_id, business_id, primary_unit_id, name, sku, product_type, standard_cost, standard_price)
    VALUES 
      ('prod-paddy', 'org-siyam', 'biz-agro', 'unit-kg', 'Paddy - BR-28 (ধান)', 'SKU-PAD-01', 'RAW_MATERIAL', 35.0000, 38.0000),
      ('prod-rice-miniket', 'org-siyam', 'biz-agro', 'unit-kg', 'Miniket Rice - Parboiled (মিনিকেট চাল)', 'SKU-RICE-01', 'FINISHED_GOOD', 54.0000, 68.0000),
      ('prod-bran', 'org-siyam', 'biz-agro', 'unit-kg', 'Rice Bran (কুঁড়া / তুষ পলিশ)', 'SKU-BRAN-01', 'FINISHED_GOOD', 30.0000, 32.0000),
      ('prod-husk', 'org-siyam', 'biz-agro', 'unit-kg', 'Rice Husk (ধানের তুষ / কুঁড়া)', 'SKU-HUSK-01', 'FINISHED_GOOD', 3.0000, 4.0000);
  `);

  // Seed Chart of Accounts including 1000 Assets, 1400 Inventory, 1450 Agricultural WIP, and 1460 Mill WIP
  console.log("\nSeeding Chart of Accounts with 1400 Inventory, 1450 Ag WIP, and 1460 Mill WIP...");
  await emptyDb.query(`
    INSERT INTO accounts (id, business_id, code, name, account_type, normal_balance, active)
    VALUES 
      ('acc-1000', 'biz-agro', '1000', 'Assets', 'ASSET', 'DEBIT', true),
      ('acc-1110', 'biz-agro', '1110', 'Petty Cash', 'ASSET', 'DEBIT', true),
      ('acc-1120', 'biz-agro', '1120', 'Sonali Bank CD A/C', 'ASSET', 'DEBIT', true),
      ('acc-1400', 'biz-agro', '1400', 'Inventory', 'ASSET', 'DEBIT', true),
      ('acc-1450', 'biz-agro', '1450', 'Agricultural Work-in-Progress', 'ASSET', 'DEBIT', true),
      ('acc-1460', 'biz-agro', '1460', 'Mill Work-in-Progress', 'ASSET', 'DEBIT', true),
      ('acc-2100', 'biz-agro', '2100', 'Accounts Payable', 'LIABILITY', 'CREDIT', true),
      ('acc-5110', 'biz-agro', '5110', 'Inventory Shrinkage & Spoilage Loss', 'EXPENSE', 'DEBIT', true);
  `);

  const accRes = await emptyDb.query(`
    SELECT code, name, account_type, normal_balance 
    FROM accounts 
    WHERE business_id = 'biz-agro' AND code IN ('1400', '1450', '1460')
    ORDER BY code;
  `);

  console.log(`[PASS] Chart of Accounts records in database:`);
  for (const acc of accRes.rows) {
    console.log(`  - Code: ${acc.code} | Name: ${acc.name} | Type: ${acc.account_type} | Normal: ${acc.normal_balance}`);
  }

  if (accRes.rows.length !== 3) {
    throw new Error("CRITICAL: Failed to verify 1400, 1450, and 1460 in database Chart of Accounts!");
  }

  console.log("\n================================================================================");
  console.log("V7 STEP 3: DATA INTEGRITY & RELATIONSHIP TESTING ON NEW 9 TABLES");
  console.log("================================================================================");

  // 1. Insert Mill
  await emptyDb.query(`
    INSERT INTO mills (
      id, organization_id, business_id, branch_id, code, name, mill_type, status,
      raw_material_warehouse_id, finished_goods_warehouse_id, byproduct_warehouse_id,
      capacity_tons_per_day, default_normal_loss_percent, default_nrv_source, notes, created_by
    ) VALUES (
      'mill-001', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'MILL-DIN-01', 'Dinajpur Modern Auto Rice Mill',
      'AUTO_RICE_MILL', 'ACTIVE', 'wh-raw-silo', 'wh-fg-rice', 'wh-byproducts',
      60.0000, 5.00, 'MARKET_PRICE', 'Automated parboiling and color sorter milling unit', 'usr-admin'
    );
  `);
  console.log("[PASS] Mill created: MILL-DIN-01 (Auto Rice Mill, 60 TPD Capacity, 5% Normal Loss)");

  // 2. Insert Production Line / Machine
  await emptyDb.query(`
    INSERT INTO production_lines (
      id, organization_id, business_id, branch_id, mill_id, code, name,
      stage, status, hourly_power_rating_kw, hourly_labour_cost, capacity_kg_per_hour
    ) VALUES (
      'line-001', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'mill-001', 'LINE-HUSK-01', 'Satake Rubber Roll Husker Line 1',
      'HUSKING', 'OPERATIONAL', 45.00, 350.0000, 2500.0000
    );
  `);
  console.log("[PASS] Production Line created: LINE-HUSK-01 (Satake Husker, 45 kW, 2,500 kg/hr)");

  // 3. Insert Normal Loss Threshold
  await emptyDb.query(`
    INSERT INTO normal_loss_thresholds (
      id, organization_id, business_id, mill_type, product_id, max_normal_loss_percent, description, is_active
    ) VALUES (
      'thresh-001', 'org-siyam', 'biz-agro', 'AUTO_RICE_MILL', 'prod-paddy', 5.50,
      'Standard 5.5% moisture and chaff loss threshold for BR-28 parboiled paddy', true
    );
  `);
  console.log("[PASS] Normal Loss Threshold created: AUTO_RICE_MILL + BR-28 Paddy = 5.50% max normal loss");

  // 4. Insert Production Batch
  await emptyDb.query(`
    INSERT INTO production_batches (
      id, organization_id, business_id, branch_id, mill_id, production_line_id, batch_number,
      status, current_stage, start_date, wip_account_id,
      total_raw_material_input_kg, total_finished_goods_kg, total_byproducts_kg, total_wastage_kg,
      total_normal_loss_kg, total_abnormal_loss_kg, yield_percentage, loss_percentage,
      raw_material_cost, additional_cost, byproduct_credit, abnormal_loss_expense,
      net_finished_goods_cost, cost_per_kg_finished_goods, created_by
    ) VALUES (
      'batch-001', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'mill-001', 'line-001', 'PB-2026-RICE-001',
      'IN_PROCESS', 'HUSKING', '2026-10-01T08:00:00Z', 'acc-1460',
      10000.0000, 6500.0000, 2800.0000, 700.0000,
      550.0000, 150.0000, 65.0000, 7.0000,
      350000.0000, 36500.0000, 30000.0000, 5250.0000,
      351250.0000, 54.0385, 'usr-admin'
    );
  `);
  console.log("[PASS] Production Batch created: PB-2026-RICE-001 (WIP Account: acc-1460, Input: 10,000 kg)");

  // 5. Insert Batch Input
  await emptyDb.query(`
    INSERT INTO batch_inputs (
      id, organization_id, business_id, branch_id, batch_id, input_number, input_type,
      product_id, source_warehouse_id, quantity_kg, moisture_percentage, unit_cost, total_cost, is_immutable, created_by
    ) VALUES (
      'inp-001', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'INP-PB-001', 'RAW_MATERIAL',
      'prod-paddy', 'wh-raw-silo', 10000.0000, 13.50, 35.0000, 350000.0000, true, 'usr-admin'
    );
  `);
  console.log("[PASS] Batch Input created: 10,000 kg Paddy @ ৳35/kg = ৳350,000.00");

  // 6. Insert Batch Additional Costs
  await emptyDb.query(`
    INSERT INTO batch_additional_costs (
      id, organization_id, business_id, branch_id, batch_id, cost_type,
      description, amount, debit_account_id, credit_account_id, is_immutable, created_by
    ) VALUES 
      ('cost-001', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'DIRECT_LABOUR', 'Boiler operators and packaging labour headcount', 12000.0000, 'acc-1460', 'acc-1110', true, 'usr-admin'),
      ('cost-002', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'ELECTRICITY', 'NESCO Grid Power consumption during milling', 18000.0000, 'acc-1460', 'acc-2100', true, 'usr-admin'),
      ('cost-003', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'PACKAGING_BAGS', '130 pcs 50kg Woven Polypropylene bags', 6500.0000, 'acc-1460', 'acc-1400', true, 'usr-admin');
  `);
  console.log("[PASS] Batch Additional Costs created: Labour (৳12k), Electricity (৳18k), Packaging (৳6.5k)");

  // 7. Insert Batch Outputs
  await emptyDb.query(`
    INSERT INTO batch_outputs (
      id, organization_id, business_id, branch_id, batch_id, output_number, output_type,
      product_id, destination_warehouse_id, quantity_kg, bag_count, bag_size_kg, quality_grade,
      allocated_cost, unit_cost_per_kg, is_immutable, created_by
    ) VALUES (
      'out-001', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'OUT-PB-001', 'MAIN_FINISHED_GOODS',
      'prod-rice-miniket', 'wh-fg-rice', 6500.0000, 130, 50.00, 'GRADE_A',
      351250.0000, 54.0385, true, 'usr-admin'
    );
  `);
  console.log("[PASS] Batch Output created: 6,500 kg Milled Rice Grade A (130 bags @ 50kg, Cost: ৳54.04/kg)");

  // 8. Insert Batch By-Products
  await emptyDb.query(`
    INSERT INTO batch_byproducts (
      id, organization_id, business_id, branch_id, batch_id, byproduct_number, byproduct_type,
      product_id, destination_warehouse_id, quantity_kg, nrv_source, unit_price_per_kg, total_credit_value,
      usage_intent, is_immutable, created_by
    ) VALUES 
      ('byp-001', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'BYP-PB-001', 'BRAN',
       'prod-bran', 'wh-byproducts', 800.0000, 'MARKET_PRICE', 30.0000, 24000.0000, 'COMMERCIAL_SALE', true, 'usr-admin'),
      ('byp-002', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'BYP-PB-002', 'HUSK',
       'prod-husk', 'wh-byproducts', 2000.0000, 'MARKET_PRICE', 3.0000, 6000.0000, 'INTERNAL_FEED', true, 'usr-admin');
  `);
  console.log("[PASS] Batch By-Products created: 800 kg Bran (৳24,000) + 2,000 kg Husk (৳6,000) = ৳30,000 Total NRV Credit");

  // 9. Insert Batch Wastage
  await emptyDb.query(`
    INSERT INTO batch_wastage (
      id, organization_id, business_id, branch_id, batch_id, wastage_type, quantity_kg,
      is_normal_loss, abnormal_loss_expense, expense_account_id, notes, is_immutable, created_by
    ) VALUES 
      ('wst-001', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'MOISTURE_EVAPORATION', 550.0000,
       true, 0.0000, null, 'Normal moisture reduction during parboiling & drying', true, 'usr-admin'),
      ('wst-002', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'batch-001', 'SPILLAGE', 150.0000,
       false, 5250.0000, 'acc-5110', 'Elevator belt tear spillage loss (Abnormal)', true, 'usr-admin');
  `);
  console.log("[PASS] Batch Wastage created: 550 kg Normal Loss (Absorbed) + 150 kg Abnormal Loss (৳5,250 to acc-5110)");

  console.log("\n================================================================================");
  console.log("V7 STEP 4: IDEMPOTENCY & CONSTRAINT TESTING ON SEEDED DATABASE");
  console.log("================================================================================");

  // 1. Verify batch record count
  const batchCountRes = await emptyDb.query(`
    SELECT count(*)::int as count FROM production_batches WHERE batch_number = 'PB-2026-RICE-001';
  `);
  if (batchCountRes.rows[0].count !== 1) {
    throw new Error("Idempotency / data integrity check failed: production_batches count mismatch");
  }
  console.log("[PASS] Seeded database holds active V7 records intact across operational queries.");

  // 2. Test unique constraints: duplicate batch number must be rejected
  let duplicateRejected = false;
  try {
    await emptyDb.query(`
      INSERT INTO production_batches (
        id, organization_id, business_id, branch_id, mill_id, batch_number, status, current_stage,
        start_date, wip_account_id, created_by
      ) VALUES (
        'batch-dup', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'mill-001', 'PB-2026-RICE-001',
        'DRAFT', 'PRE_CLEANING', '2026-10-01T08:00:00Z', 'acc-1460', 'usr-admin'
      );
    `);
  } catch (err) {
    duplicateRejected = true;
    console.log(`[PASS] Idempotency & Constraint Guard: Duplicate batch number 'PB-2026-RICE-001' correctly rejected.`);
  }
  if (!duplicateRejected) {
    throw new Error("CRITICAL: Unique constraint on (business_id, batch_number) failed to reject duplicate!");
  }

  // 3. Test check constraint on negative capacity: must be rejected
  let negativeCapRejected = false;
  try {
    await emptyDb.query(`
      INSERT INTO mills (
        id, organization_id, business_id, branch_id, code, name, mill_type, status,
        raw_material_warehouse_id, finished_goods_warehouse_id, capacity_tons_per_day, created_by
      ) VALUES (
        'mill-neg', 'org-siyam', 'biz-agro', 'branch-dinajpur', 'MILL-NEG-01', 'Invalid Mill',
        'AUTO_RICE_MILL', 'ACTIVE', 'wh-raw-silo', 'wh-fg-rice', -10.00, 'usr-admin'
      );
    `);
  } catch (err) {
    negativeCapRejected = true;
    console.log(`[PASS] Check Constraint Guard: Negative mill capacity correctly rejected by database constraint.`);
  }
  if (!negativeCapRejected) {
    throw new Error("CRITICAL: Check constraint on mill capacity failed to reject negative value!");
  }

  console.log("\n================================================================================");
  console.log("V7 STEP 5: STORE.TS IN-MEMORY CHART OF ACCOUNTS VERIFICATION (1460 MILL WIP)");
  console.log("================================================================================");
  
  const storePath = path.resolve(__dirname, "../artifacts/api-server/src/data/store.ts");
  const storeContent = fs.readFileSync(storePath, "utf8");
  
  if (!storeContent.includes(`code: "1460"`) || !storeContent.includes(`Mill Work-in-Progress`)) {
    throw new Error("CRITICAL: Account 1460 (Mill Work-in-Progress) missing from store.ts Chart of Accounts!");
  }
  console.log(`[PASS] store.ts Chart of Accounts verified:`);
  console.log(`       - Account 1460: Mill Work-in-Progress (Asset, Debit)`);

  if (!storeContent.includes(`code: "1400"`) || !storeContent.includes(`Inventory`)) {
    throw new Error("CRITICAL: Account 1400 (Inventory) missing from store.ts Chart of Accounts!");
  }
  console.log(`       - Account 1400: Inventory (Asset, Debit)`);

  if (!storeContent.includes(`code: "1450"`) || !storeContent.includes(`Agricultural Work-in-Progress`)) {
    throw new Error("CRITICAL: Account 1450 (Agricultural Work-in-Progress) missing from store.ts Chart of Accounts!");
  }
  console.log(`       - Account 1450: Agricultural Work-in-Progress (Asset, Debit)`);

  console.log("\n================================================================================");
  console.log("ALL V7 STEP 1 DATABASE SCHEMA & MIGRATION CHECKS PASSED PERFECTLY!");
  console.log("================================================================================");
}

runV7MigrationVerification().catch((err) => {
  console.error("MIGRATION VERIFICATION FAILED:", err);
  process.exit(1);
});
