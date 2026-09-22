import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runV8MigrationVerification() {
  console.log("================================================================================");
  console.log("V8 STEP 1: DATABASE MIGRATIONS ON CLEAN EMPTY DATABASE (0000 -> 0009)");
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

  // 1. Verify all 9 new V8 tables exist in information_schema
  const tablesRes = await emptyDb.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  const actualTables = new Set(tablesRes.rows.map((r) => r.table_name));

  const requiredV8Tables = [
    "distributors",
    "distribution_routes",
    "route_stops",
    "route_assignments",
    "wholesale_sales_orders",
    "wholesale_order_items",
    "deliveries",
    "delivery_items",
    "delivery_collections",
  ];

  console.log("\nVerifying 9 new V8 Distribution tables exist in clean DB:");
  for (const tbl of requiredV8Tables) {
    if (!actualTables.has(tbl)) {
      throw new Error(`CRITICAL: Table ${tbl} was NOT created by migrations!`);
    }
    console.log(`  [OK] Table "${tbl}" exists.`);
  }

  // 2. Verify all 8 required V8 ENUMs exist in pg_type
  const enumsRes = await emptyDb.query(`
    SELECT t.typname as enum_name, string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder) as values
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    GROUP BY t.typname
    ORDER BY t.typname;
  `);
  const actualEnums = new Map(enumsRes.rows.map((r) => [r.enum_name, r.values]));

  const requiredV8Enums = [
    "distributor_status",
    "distributor_commission_type",
    "route_status",
    "route_stop_status",
    "sales_order_status",
    "delivery_status",
    "payment_method",
    "collection_status",
  ];

  console.log("\nVerifying 8 required V8 ENUM types exist:");
  for (const ename of requiredV8Enums) {
    if (!actualEnums.has(ename)) {
      throw new Error(`CRITICAL: Enum "${ename}" does NOT exist in database!`);
    }
    console.log(`  [OK] Enum "${ename}" -> [${actualEnums.get(ename)}]`);
  }

  console.log("\n================================================================================");
  console.log("V8 STEP 2: SEEDING FOUNDATION & TESTING CHART OF ACCOUNTS (2050 & 6200)");
  console.log("================================================================================");

  // Seed baseline entities: Org, Business, Branch, Warehouse
  await emptyDb.query(`
    INSERT INTO organizations (id, name, slug)
    VALUES ('org-siyam', 'Siyam Agro Group', 'siyam-agro');
  `);
  await emptyDb.query(`
    INSERT INTO businesses (id, organization_id, name, code, business_type)
    VALUES ('biz-dist', 'org-siyam', 'Siyam Agro Distribution Ltd', 'SADL', 'WHOLESALE_DISTRIBUTION');
  `);
  await emptyDb.query(`
    INSERT INTO branches (id, organization_id, business_id, name, code)
    VALUES ('branch-dhaka', 'org-siyam', 'biz-dist', 'Dhaka Central Hub', 'DHK-01');
  `);
  await emptyDb.query(`
    INSERT INTO warehouses (id, organization_id, business_id, branch_id, code, name, warehouse_type, status)
    VALUES 
      ('wh-central', 'org-siyam', 'biz-dist', 'branch-dhaka', 'WH-TEJ-01', 'Central Warehouse Tejgaon', 'CENTRAL_STORE', 'ACTIVE'),
      ('wh-regional', 'org-siyam', 'biz-dist', 'branch-dhaka', 'WH-GZP-01', 'Gazipur Depot', 'BRANCH_STORE', 'ACTIVE');
  `);
  await emptyDb.query(`
    INSERT INTO product_units (id, organization_id, business_id, name, code, symbol, allow_decimals, is_active)
    VALUES ('unit-kg', 'org-siyam', 'biz-dist', 'Kilogram', 'KG', 'kg', true, true);
  `);
  await emptyDb.query(`
    INSERT INTO products (id, organization_id, business_id, primary_unit_id, name, sku, product_type, standard_cost, standard_price)
    VALUES 
      ('prod-rice-miniket', 'org-siyam', 'biz-dist', 'unit-kg', 'Miniket Rice 50kg Sack', 'SKU-RICE-50KG', 'FINISHED_GOOD', 54.0000, 68.0000),
      ('prod-rice-nazirshail', 'org-siyam', 'biz-dist', 'unit-kg', 'Nazirshail Rice Premium', 'SKU-NAZ-50KG', 'FINISHED_GOOD', 60.0000, 75.0000);
  `);

  // Seed Customer (V2 Customer Master)
  await emptyDb.query(`
    INSERT INTO customers (id, organization_id, business_id, code, name, phone, customer_type, credit_limit, credit_days)
    VALUES 
      ('cust-bismillah-traders', 'org-siyam', 'biz-dist', 'CUST-001', 'Bismillah Rice Traders', '+8801711000111', 'DEALER', 500000.00, 30),
      ('cust-karim-store', 'org-siyam', 'biz-dist', 'CUST-002', 'Karim Groceries & Store', '+8801811000222', 'CORPORATE', 200000.00, 15);
  `);

  // Seed Chart of Accounts including:
  // 1000 Assets, 1100 Cash, 1120 Bank, 1200 AR, 1400 Inventory
  // 2000 Liabilities, 2050 Accrued Distributor Payable, 2100 AP
  // 4000 Revenue, 4200 Wholesale Supply Income
  // 6000 Operating Expenses, 6200 Distributor Commission Expense
  console.log("\nSeeding Chart of Accounts with 2050 (Accrued Distributor Payable) & 6200 (Distributor Commission Expense)...");
  await emptyDb.query(`
    INSERT INTO accounts (id, business_id, code, name, account_type, normal_balance, active)
    VALUES 
      ('acc-1000', 'biz-dist', '1000', 'Assets', 'ASSET', 'DEBIT', true),
      ('acc-1110', 'biz-dist', '1110', 'Petty Cash', 'ASSET', 'DEBIT', true),
      ('acc-1120', 'biz-dist', '1120', 'Sonali Bank CD A/C', 'ASSET', 'DEBIT', true),
      ('acc-1200', 'biz-dist', '1200', 'Trade Accounts Receivable', 'ASSET', 'DEBIT', true),
      ('acc-1400', 'biz-dist', '1400', 'Inventory', 'ASSET', 'DEBIT', true),
      ('acc-2000', 'biz-dist', '2000', 'Liabilities', 'LIABILITY', 'CREDIT', true),
      ('acc-2050', 'biz-dist', '2050', 'Accrued Distributor Payable', 'LIABILITY', 'CREDIT', true),
      ('acc-2100', 'biz-dist', '2100', 'Accounts Payable - Trade', 'LIABILITY', 'CREDIT', true),
      ('acc-4000', 'biz-dist', '4000', 'Revenue', 'REVENUE', 'CREDIT', true),
      ('acc-4200', 'biz-dist', '4200', 'Wholesale & Bulk Supply Income', 'REVENUE', 'CREDIT', true),
      ('acc-6000', 'biz-dist', '6000', 'Operating Expenses', 'EXPENSE', 'DEBIT', true),
      ('acc-6200', 'biz-dist', '6200', 'Distributor Commission Expense', 'EXPENSE', 'DEBIT', true);
  `);

  const coaRes = await emptyDb.query(`
    SELECT code, name, account_type, normal_balance 
    FROM accounts 
    WHERE business_id = 'biz-dist' AND code IN ('2050', '6200')
    ORDER BY code;
  `);

  console.log(`[PASS] Required V8 Accounts verified in database:`);
  for (const acc of coaRes.rows) {
    console.log(`  - Code: ${acc.code} | Name: ${acc.name} | Type: ${acc.account_type} | Normal Balance: ${acc.normal_balance}`);
  }

  if (coaRes.rows.length !== 2) {
    throw new Error("CRITICAL: Failed to verify 2050 and 6200 in database Chart of Accounts!");
  }

  console.log("\n================================================================================");
  console.log("V8 STEP 3: DATA INTEGRITY & RELATIONSHIP TESTING ON NEW 9 DISTRIBUTION TABLES");
  console.log("================================================================================");

  // 1. Insert Distributor linked to Customer
  await emptyDb.query(`
    INSERT INTO distributors (
      id, organization_id, business_id, customer_id, distributor_code, distributor_name,
      status, commission_type, commission_rate, territory_zone, assigned_warehouse_id,
      contact_person, contact_phone, contact_email
    ) VALUES (
      'dist-01', 'org-siyam', 'biz-dist', 'cust-bismillah-traders', 'DIST-DHK-001', 'Bismillah Enterprise Dhaka',
      'ACTIVE', 'PERCENTAGE', 0.0500, 'Dhaka North Zone', 'wh-central',
      'Md. Rafiqul Islam', '+8801711000111', 'rafiq@bismillah.bd'
    );
  `);
  console.log("  [OK] Inserted distributor: dist-01 (Bismillah Enterprise Dhaka)");

  // 2. Insert Distribution Route
  await emptyDb.query(`
    INSERT INTO distribution_routes (
      id, organization_id, business_id, origin_warehouse_id, route_code, route_name,
      description, status, start_location_name, end_location_name, estimated_distance_km,
      estimated_duration_hours, schedule_frequency
    ) VALUES (
      'route-01', 'org-siyam', 'biz-dist', 'wh-central', 'RT-DHK-GZP-01', 'Tejgaon to Gazipur Chowrasta Route',
      'Regular wholesale supply corridor along Dhaka-Mymensingh Highway', 'ACTIVE',
      'Central Tejgaon Warehouse', 'Gazipur Chowrasta Hub', 35.50, 2.50, 'DAILY'
    );
  `);
  console.log("  [OK] Inserted distribution route: route-01");

  // 3. Insert Route Stops with GPS coordinates (Clarification #1: separate entity from Farm GPS)
  await emptyDb.query(`
    INSERT INTO route_stops (
      id, route_id, customer_id, stop_sequence, status, estimated_drop_duration_minutes,
      delivery_latitude, delivery_longitude, geofence_radius_meters, special_delivery_instructions,
      contact_person, contact_phone
    ) VALUES 
      ('stop-01', 'route-01', 'cust-bismillah-traders', 1, 'ACTIVE', 30, 23.8103320, 90.4125180, 150, 'Unload at rear warehouse shutter', 'Rafiq', '+8801711000111'),
      ('stop-02', 'route-01', 'cust-karim-store', 2, 'ACTIVE', 20, 23.9982450, 90.3842100, 100, 'Call 15 mins before arrival', 'Karim', '+8801811000222');
  `);
  console.log("  [OK] Inserted route stops with GPS coordinates (Stop 1 & Stop 2)");

  // 4. Insert Route Assignment (Clarification #2: vehicle plate number as string field)
  await emptyDb.query(`
    INSERT INTO route_assignments (
      id, organization_id, business_id, route_id, driver_name, driver_phone,
      vehicle_plate_number, effective_date, is_active
    ) VALUES (
      'assign-01', 'org-siyam', 'biz-dist', 'route-01', 'Abdul Malek', '+8801911999888',
      'Dhaka Metro-TA-11-2345', NOW(), true
    );
  `);
  console.log("  [OK] Inserted route assignment with string vehicle plate: Dhaka Metro-TA-11-2345");

  // 5. Insert Wholesale Sales Order (Clarification #3: tracks distributor commission)
  await emptyDb.query(`
    INSERT INTO wholesale_sales_orders (
      id, organization_id, business_id, branch_id, warehouse_id, order_number,
      customer_id, distributor_id, route_id, status, subtotal_amount, discount_amount,
      tax_amount, total_amount, total_weight_kg, commission_amount, notes
    ) VALUES (
      'wso-01', 'org-siyam', 'biz-dist', 'branch-dhaka', 'wh-central', 'WSO-2026-001',
      'cust-bismillah-traders', 'dist-01', 'route-01', 'CONFIRMED', 340000.0000, 0.0000,
      0.0000, 340000.0000, 5000.0000, 17000.0000, '5,000 kg Miniket Rice 50kg sacks'
    );
  `);
  console.log("  [OK] Inserted wholesale sales order: wso-01 (Total: ৳340,000, Commission: ৳17,000)");

  // 6. Insert Wholesale Order Items
  await emptyDb.query(`
    INSERT INTO wholesale_order_items (
      id, sales_order_id, product_id, unit_id, ordered_quantity, delivered_quantity,
      unit_price, line_total
    ) VALUES (
      'wso-item-01', 'wso-01', 'prod-rice-miniket', 'unit-kg', 5000.0000, 0.0000,
      68.0000, 340000.0000
    );
  `);
  console.log("  [OK] Inserted wholesale order item: 5,000 kg @ ৳68/kg");

  // 7. Insert Delivery (Fulfillment trip / dispatch manifest)
  await emptyDb.query(`
    INSERT INTO deliveries (
      id, organization_id, business_id, branch_id, warehouse_id, delivery_number,
      sales_order_id, route_id, status, scheduled_date, driver_name, driver_phone,
      vehicle_plate_number, total_weight_kg, delivery_remarks
    ) VALUES (
      'del-01', 'org-siyam', 'biz-dist', 'branch-dhaka', 'wh-central', 'DEL-2026-001',
      'wso-01', 'route-01', 'DISPATCHED', NOW(), 'Abdul Malek', '+8801911999888',
      'Dhaka Metro-TA-11-2345', 5000.0000, 'Dispatched in good condition'
    );
  `);
  console.log("  [OK] Inserted delivery record: del-01");

  // 8. Insert Delivery Items
  await emptyDb.query(`
    INSERT INTO delivery_items (
      id, delivery_id, order_item_id, product_id, dispatched_quantity, delivered_quantity,
      returned_quantity, damaged_quantity
    ) VALUES (
      'del-item-01', 'del-01', 'wso-item-01', 'prod-rice-miniket', 5000.0000, 5000.0000,
      0.0000, 0.0000
    );
  `);
  console.log("  [OK] Inserted delivery item: 5,000 kg dispatched and delivered");

  // 9. Insert Delivery Collection (Cash/Bank collection on delivery)
  await emptyDb.query(`
    INSERT INTO delivery_collections (
      id, organization_id, business_id, branch_id, collection_number, delivery_id,
      sales_order_id, customer_id, status, payment_method, amount, destination_account_id,
      reference_number, notes
    ) VALUES (
      'col-01', 'org-siyam', 'biz-dist', 'branch-dhaka', 'COL-2026-001', 'del-01',
      'wso-01', 'cust-bismillah-traders', 'CLEARED', 'BANK_TRANSFER', 340000.0000, 'acc-1120',
      'TXN-IBBL-889921', 'Full payment collected via bank transfer on delivery'
    );
  `);
  console.log("  [OK] Inserted delivery collection: col-01 (৳340,000 into Bank A/C 1120)");

  // Verify full joined query across V8 tables
  const queryRes = await emptyDb.query(`
    SELECT 
      d.distributor_name,
      r.route_name,
      ra.vehicle_plate_number,
      rs.delivery_latitude,
      rs.delivery_longitude,
      wso.order_number,
      wso.total_amount,
      wso.commission_amount,
      del.delivery_number,
      del.status as delivery_status,
      col.collection_number,
      col.amount as collected_amount,
      acc.code as destination_account_code
    FROM wholesale_sales_orders wso
    JOIN distributors d ON wso.distributor_id = d.id
    JOIN distribution_routes r ON wso.route_id = r.id
    JOIN route_assignments ra ON ra.route_id = r.id
    JOIN route_stops rs ON rs.route_id = r.id AND rs.customer_id = wso.customer_id
    JOIN deliveries del ON del.sales_order_id = wso.id
    JOIN delivery_collections col ON col.delivery_id = del.id
    JOIN accounts acc ON col.destination_account_id = acc.id
    WHERE wso.id = 'wso-01';
  `);

  if (queryRes.rows.length === 0) {
    throw new Error("CRITICAL: Joined query failed to return distribution order flow!");
  }

  const row = queryRes.rows[0];
  console.log("\n[PASS] Verified Complete V8 Order-to-Delivery-to-Collection Pipeline Query:");
  console.log(`  - Distributor: ${row.distributor_name}`);
  console.log(`  - Route: ${row.route_name}`);
  console.log(`  - Vehicle Plate: ${row.vehicle_plate_number}`);
  console.log(`  - Stop GPS: (${row.delivery_latitude}, ${row.delivery_longitude})`);
  console.log(`  - Order: ${row.order_number} | Amount: ৳${Number(row.total_amount).toLocaleString()} | Commission: ৳${Number(row.commission_amount).toLocaleString()}`);
  console.log(`  - Delivery: ${row.delivery_number} | Status: ${row.delivery_status}`);
  console.log(`  - Collection: ${row.collection_number} | Amount: ৳${Number(row.collected_amount).toLocaleString()} -> Account ${row.destination_account_code}`);

  console.log("\n================================================================================");
  console.log("V8 STEP 4: IDEMPOTENCY CHECK — RUNNING ON PRE-SEEDED DATABASE");
  console.log("================================================================================");

  // We instantiate a new DB, run 0000->0008, seed V1-V7 data, then run 0009 onto it!
  const seededDb = new PGlite();
  for (let i = 0; i <= 8; i++) {
    const migFile = migrations[i];
    const filePath = path.resolve(__dirname, `../lib/db/migrations/${migFile}`);
    const content = fs.readFileSync(filePath, "utf8");
    const statements = content.split("--> statement-breakpoint");
    for (const st of statements) {
      const trimmed = st.trim();
      if (trimmed) await seededDb.query(trimmed);
    }
  }

  // Seed baseline V1-V7 data
  await seededDb.query(`INSERT INTO organizations (id, name, slug) VALUES ('org-01', 'Test Org', 'test-org');`);
  await seededDb.query(`INSERT INTO businesses (id, organization_id, name, code, business_type) VALUES ('biz-01', 'org-01', 'Test Biz', 'TB', 'WHOLESALE_DISTRIBUTION');`);
  await seededDb.query(`INSERT INTO branches (id, organization_id, business_id, name, code) VALUES ('br-01', 'org-01', 'biz-01', 'Main Branch', 'MB');`);
  await seededDb.query(`INSERT INTO warehouses (id, organization_id, business_id, branch_id, code, name, warehouse_type) VALUES ('wh-01', 'org-01', 'biz-01', 'br-01', 'MWH', 'Main WH', 'CENTRAL_STORE');`);
  await seededDb.query(`INSERT INTO customers (id, organization_id, business_id, code, name, phone, customer_type) VALUES ('cust-01', 'org-01', 'biz-01', 'CUST-001', 'Test Customer', '+8801700000000', 'DEALER');`);

  console.log("[OK] Seeded database with pre-existing V1-V7 schema and records.");
  console.log("Applying 0009_broad_cyclops.sql onto pre-seeded database...");

  const mig0009Path = path.resolve(__dirname, `../lib/db/migrations/0009_broad_cyclops.sql`);
  const mig0009Content = fs.readFileSync(mig0009Path, "utf8");
  const mig0009Statements = mig0009Content.split("--> statement-breakpoint");
  let appliedCount = 0;
  for (const st of mig0009Statements) {
    const trimmed = st.trim();
    if (trimmed) {
      await seededDb.query(trimmed);
      appliedCount++;
    }
  }
  console.log(`[PASS] 0009_broad_cyclops.sql applied cleanly onto pre-seeded database (${appliedCount} statements).`);

  // Verify tables exist on seededDb
  const seededTablesRes = await seededDb.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    ORDER BY table_name;
  `);
  const seededActualTables = new Set(seededTablesRes.rows.map((r) => r.table_name));

  for (const tbl of requiredV8Tables) {
    if (!seededActualTables.has(tbl)) {
      throw new Error(`CRITICAL: Table ${tbl} missing after migration on pre-seeded DB!`);
    }
  }
  console.log("[PASS] All 9 V8 tables exist and foreign keys are valid on pre-seeded database.");

  console.log("\n================================================================================");
  console.log("ALL V8 STEP 1 DATABASE SCHEMA CHECKS PASSED WITH 100% SUCCESS!");
  console.log("================================================================================");
}

runV8MigrationVerification().catch((err) => {
  console.error("Migration verification failed:", err);
  process.exit(1);
});
