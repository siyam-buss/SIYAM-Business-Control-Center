import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import app from "../app";
import { store } from "../data/store";

describe("Phase 2: Catalog & Master Data Test Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let authToken: string;
  let limitedToken: string;

  const defaultOrg = store.organizations[0];
  const telecomBiz = store.businesses[0];
  const agroBiz = store.businesses[1];

  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        if (address && typeof address === "object") {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });

    // Create Super Admin session token (has all permissions)
    const adminRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "siyam@siyamgroup.com",
        roleName: "Super Administrator",
      }),
    });
    const adminData = await adminRes.json();
    authToken = adminData.token;

    // Create session token with only read permissions
    const session = store.createSession({
      userId: "test-viewer",
      userEmail: "viewer@siyamgroup.com",
      userDisplayName: "Read Only Staff",
      roleId: "role-viewer",
      roleName: "Viewer Staff",
      organizationId: defaultOrg.id,
      businessId: telecomBiz.id,
      permissions: ["catalog.view", "parties.view"],
    });
    limitedToken = session.token;
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  // ==========================================================================
  // 1. Product Units
  // ==========================================================================
  describe("1. Product Units Management", () => {
    test("GET /api/v1/units lists seeded product units", async () => {
      const res = await fetch(`${baseUrl}/api/v1/units?businessId=${telecomBiz.id}`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.items.length >= 1);
      const pcs = data.items.find((u: any) => u.code === "PCS");
      assert.ok(pcs);
      assert.equal(pcs.name, "Piece");
      assert.equal(pcs.allowDecimals, false);
    });

    test("POST /api/v1/units creates a new product unit", async () => {
      const res = await fetch(`${baseUrl}/api/v1/units`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          name: "Box of 10",
          code: "BOX10",
          symbol: "bx",
          allowDecimals: false,
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.code, "BOX10");
      assert.equal(data.name, "Box of 10");
    });

    test("POST /api/v1/units rejects duplicate unit code in same business", async () => {
      const res = await fetch(`${baseUrl}/api/v1/units`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          name: "Piece Duplicate",
          code: "PCS",
          symbol: "pc",
        }),
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.code, "UNIT_CODE_EXISTS");
    });

    test("PUT /api/v1/units/:id updates unit details", async () => {
      const pcs = store.productUnits.find((u) => u.code === "PCS" && u.businessId === telecomBiz.id);
      assert.ok(pcs);

      const res = await fetch(`${baseUrl}/api/v1/units/${pcs.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          symbol: "pcs",
        }),
      });
      assert.equal(res.status, 200);
      const updated = await res.json();
      assert.equal(updated.symbol, "pcs");
    });
  });

  // ==========================================================================
  // 2. Product Categories
  // ==========================================================================
  describe("2. Product Categories Hierarchy", () => {
    let parentCatId: string;

    test("GET /api/v1/categories returns seeded categories", async () => {
      const res = await fetch(`${baseUrl}/api/v1/categories?businessId=${telecomBiz.id}`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.items.length >= 1);
      const cat = data.items.find((c: any) => c.code === "CAT-MPHONE");
      assert.ok(cat);
      parentCatId = cat.id;
    });

    test("POST /api/v1/categories creates nested sub-category", async () => {
      const res = await fetch(`${baseUrl}/api/v1/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          parentId: parentCatId,
          name: "5G Flagships",
          code: "CAT-5G-FLAGSHIP",
          description: "Premium 5G mobile handsets",
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.parentId, parentCatId);
      assert.equal(data.code, "CAT-5G-FLAGSHIP");
    });

    test("POST /api/v1/categories rejects duplicate category code", async () => {
      const res = await fetch(`${baseUrl}/api/v1/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          name: "Smartphones Duplicate",
          code: "CAT-MPHONE",
        }),
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.code, "CATEGORY_CODE_EXISTS");
    });
  });

  // ==========================================================================
  // 3. Brands
  // ==========================================================================
  describe("3. Brands Management", () => {
    test("GET /api/v1/brands returns seeded brands", async () => {
      const res = await fetch(`${baseUrl}/api/v1/brands?businessId=${telecomBiz.id}`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.items.some((b: any) => b.code === "BRD-SAMS"));
    });

    test("POST /api/v1/brands creates new brand", async () => {
      const res = await fetch(`${baseUrl}/api/v1/brands`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          name: "Apple Inc.",
          code: "BRD-APPL",
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.code, "BRD-APPL");
    });

    test("POST /api/v1/brands rejects duplicate brand code", async () => {
      const res = await fetch(`${baseUrl}/api/v1/brands`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          name: "Samsung Duplicate",
          code: "BRD-SAMS",
        }),
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.code, "BRAND_CODE_EXISTS");
    });
  });

  // ==========================================================================
  // 4. Products & Variants (with Tax Mapping & Accounts)
  // ==========================================================================
  describe("4. Products & Variants Architecture", () => {
    let createdProductId: string;
    const pcsUnit = store.productUnits.find((u) => u.code === "PCS");
    const vatRate = store.taxRates.find((t) => t.rate === 15);
    const revenueAccount = store.accounts.find((a) => a.code === "4100");
    const cogsAccount = store.accounts.find((a) => a.code === "5100");

    test("POST /api/v1/products creates product with tax and GL accounts", async () => {
      assert.ok(pcsUnit);
      assert.ok(vatRate);

      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          primaryUnitId: pcsUnit.id,
          name: "iPhone 16 Pro 256GB Desert Titanium",
          sku: "SKU-IPHONE16P-256",
          barcode: "195949123456",
          productType: "GOODS",
          standardCost: 145000,
          standardPrice: 165000,
          defaultTaxRateId: vatRate.id,
          incomeAccountId: revenueAccount?.id,
          expenseAccountId: cogsAccount?.id,
          description: "Latest generation A18 Pro smartphone",
        }),
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.sku, "SKU-IPHONE16P-256");
      assert.equal(data.standardCost, 145000);
      assert.equal(data.standardPrice, 165000);
      assert.equal(data.defaultTaxRateId, vatRate.id);
      createdProductId = data.id;
    });

    test("POST /api/v1/products rejects duplicate SKU in same business unit", async () => {
      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          primaryUnitId: pcsUnit!.id,
          name: "Duplicate SKU product",
          sku: "SKU-IPHONE16P-256",
        }),
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.code, "SKU_ALREADY_EXISTS");
    });

    test("POST /api/v1/products rejects negative cost or price", async () => {
      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          primaryUnitId: pcsUnit!.id,
          name: "Negative Cost Product",
          sku: "SKU-INVALID-NEG",
          standardCost: -100,
          standardPrice: 500,
        }),
      });
      assert.equal(res.status, 400);
      const data = await res.json();
      assert.equal(data.code, "INVALID_AMOUNT");
    });

    test("POST /api/v1/products/:id/variants adds product variants", async () => {
      const res = await fetch(`${baseUrl}/api/v1/products/${createdProductId}/variants`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          sku: "SKU-IPHONE16P-256-DESERT",
          barcode: "195949123457",
          variantName: "Desert Titanium 256GB",
          attributesJson: { color: "Desert Titanium", storage: "256GB" },
          costOverride: 145000,
          priceOverride: 165000,
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.sku, "SKU-IPHONE16P-256-DESERT");
      assert.equal(data.productId, createdProductId);

      // Verify product.hasVariants was automatically toggled to true
      const prodRes = await fetch(`${baseUrl}/api/v1/products/${createdProductId}`);
      const prod = await prodRes.json();
      assert.equal(prod.hasVariants, true);
      assert.equal(prod.variants.length, 1);
    });

    test("GET /api/v1/products/by-sku/:sku fast lookup returns product & variant info", async () => {
      const res = await fetch(`${baseUrl}/api/v1/products/by-sku/SKU-IPHONE16P-256-DESERT`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.product.id, createdProductId);
      assert.equal(data.matchedVariant.sku, "SKU-IPHONE16P-256-DESERT");
      assert.ok(data.unit);
      assert.ok(data.taxRate);
    });

    test("GET /api/v1/products supports pagination, search, and enrichment", async () => {
      const res = await fetch(`${baseUrl}/api/v1/products?search=Galaxy&page=1&limit=10`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(data.items.length >= 1);
      const item = data.items[0];
      assert.ok(item.unit);
      assert.ok(item.category);
      assert.ok(item.brand);
      assert.ok(item.taxRate);
      assert.ok(Array.isArray(item.variants));
    });
  });

  // ==========================================================================
  // 5. Price Lists & Tiered Pricing
  // ==========================================================================
  describe("5. Price Lists & Tiered Pricing Matrix", () => {
    let priceListId: string;
    const samsungProduct = store.products.find((p) => p.sku === "SKU-SAMS-S24U");

    test("POST /api/v1/price-lists creates custom B2B wholesale price list", async () => {
      const res = await fetch(`${baseUrl}/api/v1/price-lists`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          name: "VIP Corporate Partners Tier",
          currencyCode: "BDT",
          isDefault: false,
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.name, "VIP Corporate Partners Tier");
      priceListId = data.id;
    });

    test("PUT /api/v1/price-lists/:id/items configures tiered volume pricing", async () => {
      assert.ok(samsungProduct);
      const res = await fetch(`${baseUrl}/api/v1/price-lists/${priceListId}/items`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          items: [
            {
              productId: samsungProduct.id,
              unitPrice: 115000,
              minQuantity: 10,
            },
            {
              productId: samsungProduct.id,
              unitPrice: 112000,
              minQuantity: 25,
            },
          ],
        }),
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.totalItems, 2);
    });

    test("GET /api/v1/price-lists/:id returns price list with item details", async () => {
      const res = await fetch(`${baseUrl}/api/v1/price-lists/${priceListId}`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.id, priceListId);
      assert.equal(data.items.length, 2);
      assert.equal(data.items[0].productSku, "SKU-SAMS-S24U");
    });
  });

  // ==========================================================================
  // 6. Customers (Parties)
  // ==========================================================================
  describe("6. Customers (Parties Master Data)", () => {
    let customerId: string;
    const arAccount = store.accounts.find((a) => a.code === "1200");
    const wholesalePriceList = store.priceLists.find((pl) => pl.name === "Wholesale B2B Tier 1");

    test("POST /api/v1/customers registers corporate customer with credit limit & price list", async () => {
      const res = await fetch(`${baseUrl}/api/v1/customers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          customerType: "CORPORATE",
          code: "CUST-TEST-001",
          name: "Chittagong Digital Solutions",
          companyName: "CDS Holdings Ltd",
          phone: "+8801912998877",
          email: "procurement@cdsholdings.com",
          taxId: "BIN-88223344",
          creditLimit: 1000000,
          creditDays: 45,
          defaultPriceListId: wholesalePriceList?.id,
          arAccountId: arAccount?.id,
          billingAddress: { city: "Chittagong", address: "Agrabad Commercial Area" },
        }),
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.code, "CUST-TEST-001");
      assert.equal(data.creditLimit, 1000000);
      assert.equal(data.creditDays, 45);
      customerId = data.id;
    });

    test("POST /api/v1/customers rejects negative credit limits", async () => {
      const res = await fetch(`${baseUrl}/api/v1/customers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          name: "Invalid Customer",
          phone: "+8801700000000",
          creditLimit: -5000,
        }),
      });
      assert.equal(res.status, 400);
      const data = await res.json();
      assert.equal(data.code, "INVALID_CREDIT");
    });

    test("GET /api/v1/customers/:id returns enriched customer with Price List and AR Account", async () => {
      const res = await fetch(`${baseUrl}/api/v1/customers/${customerId}`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.id, customerId);
      assert.ok(data.priceList);
      assert.ok(data.arAccount);
      assert.equal(data.arAccount.code, "1200");
    });

    test("PUT /api/v1/customers/:id updates customer address and contact info", async () => {
      const res = await fetch(`${baseUrl}/api/v1/customers/${customerId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          phone: "+8801912998800",
          creditLimit: 1200000,
        }),
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.phone, "+8801912998800");
      assert.equal(data.creditLimit, 1200000);
    });
  });

  // ==========================================================================
  // 7. Suppliers (Parties)
  // ==========================================================================
  describe("7. Suppliers (Parties Master Data)", () => {
    let supplierId: string;
    const apAccount = store.accounts.find((a) => a.code === "2100");

    test("POST /api/v1/suppliers registers vendor supplier with payment terms", async () => {
      const res = await fetch(`${baseUrl}/api/v1/suppliers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationId: defaultOrg.id,
          businessId: telecomBiz.id,
          supplierType: "VENDOR",
          code: "SUPP-TEST-001",
          name: "Global Components Logistics Singapore",
          contactPerson: "Tan Wei Ming",
          phone: "+6567890123",
          email: "orders@gcl.sg",
          taxId: "GST-SG992817",
          paymentTermsDays: 60,
          apAccountId: apAccount?.id,
          bankDetails: { bank: "DBS Bank Singapore", account: "010-928374-1" },
        }),
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.code, "SUPP-TEST-001");
      assert.equal(data.paymentTermsDays, 60);
      supplierId = data.id;
    });

    test("GET /api/v1/suppliers/:id returns enriched supplier with AP Account", async () => {
      const res = await fetch(`${baseUrl}/api/v1/suppliers/${supplierId}`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.id, supplierId);
      assert.ok(data.apAccount);
      assert.equal(data.apAccount.code, "2100");
    });
  });

  // ==========================================================================
  // 8. Server-side RBAC & Permission Verification for V2
  // ==========================================================================
  describe("8. RBAC & Scoped Permission Enforcement", () => {
    test("POST /api/v1/products rejected for user lacking 'catalog.create'", async () => {
      const res = await fetch(`${baseUrl}/api/v1/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${limitedToken}`,
        },
        body: JSON.stringify({
          businessId: telecomBiz.id,
          name: "Unauthorized Product",
          sku: "SKU-UNAUTH",
        }),
      });
      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, "PERMISSION_DENIED");
      assert.equal(data.requiredPermission, "catalog.create");
    });

    test("POST /api/v1/customers rejected for user lacking 'parties.create'", async () => {
      const res = await fetch(`${baseUrl}/api/v1/customers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${limitedToken}`,
        },
        body: JSON.stringify({
          businessId: telecomBiz.id,
          name: "Unauthorized Customer",
          phone: "+8801700000000",
        }),
      });
      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, "PERMISSION_DENIED");
      assert.equal(data.requiredPermission, "parties.create");
    });
  });

  // ==========================================================================
  // 9. Immutable Audit Logging
  // ==========================================================================
  describe("9. Audit Logging for Catalog & Parties", () => {
    test("Verifies immutable audit trail logs catalog & master data events", async () => {
      const productEvent = store.auditLogs.find((l) => l.action === "PRODUCT_CREATED");
      assert.ok(productEvent, "Expected PRODUCT_CREATED audit log");

      const customerEvent = store.auditLogs.find((l) => l.action === "CUSTOMER_CREATED");
      assert.ok(customerEvent, "Expected CUSTOMER_CREATED audit log");

      const supplierEvent = store.auditLogs.find((l) => l.action === "SUPPLIER_CREATED");
      assert.ok(supplierEvent, "Expected SUPPLIER_CREATED audit log");

      assert.ok(productEvent.payloadHash);
      assert.ok(customerEvent.payloadHash);
    });
  });

  // ==========================================================================
  // 10. Database Schema & Multi-Tenancy FK Integrity
  // ==========================================================================
  describe("10. Database-level Multi-Tenancy Foreign Key Integrity", () => {
    test("PGlite database verifies 0003 migration and multi-tenant constraints", async () => {
      const db = new PGlite();

      const possibleDirs = [
        path.resolve(process.cwd(), "lib/db/migrations"),
        path.resolve(process.cwd(), "../../lib/db/migrations"),
        path.resolve(process.cwd(), "../lib/db/migrations"),
      ];
      const migrationsDir = possibleDirs.find((d) => fs.existsSync(d)) || possibleDirs[1];

      const migrationFiles = [
        "0000_rich_blindfold.sql",
        "0001_hard_kronos.sql",
        "0002_flawless_zodiak.sql",
        "0003_rapid_molecule_man.sql",
      ];

      for (const file of migrationFiles) {
        const sqlContent = fs.readFileSync(path.join(migrationsDir, file), "utf8");
        const statements = sqlContent.split("--> statement-breakpoint");
        for (const stmt of statements) {
          const trimmed = stmt.trim();
          if (trimmed) {
            await db.query(trimmed);
          }
        }
      }

      // Verify V2 tables exist
      const tablesRes = await db.query(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;`
      );
      const tableNames = tablesRes.rows.map((r: any) => r.table_name);

      const expectedV2Tables = [
        "products",
        "product_variants",
        "product_categories",
        "product_units",
        "brands",
        "price_lists",
        "price_list_items",
        "customers",
        "suppliers",
      ];

      for (const t of expectedV2Tables) {
        assert.ok(tableNames.includes(t), `Table '${t}' must exist in database`);
      }

      // Verify organization_id and business_id columns exist on products
      const prodCols = await db.query(
        `SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name = 'products';`
      );
      const orgCol = prodCols.rows.find((c: any) => c.column_name === "organization_id");
      const bizCol = prodCols.rows.find((c: any) => c.column_name === "business_id");
      assert.ok(orgCol);
      assert.equal(orgCol.is_nullable, "NO");
      assert.ok(bizCol);
      assert.equal(bizCol.is_nullable, "NO");

      // Verify customer organization_id and business_id
      const custCols = await db.query(
        `SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name = 'customers';`
      );
      const custOrgCol = custCols.rows.find((c: any) => c.column_name === "organization_id");
      const custBizCol = custCols.rows.find((c: any) => c.column_name === "business_id");
      assert.ok(custOrgCol);
      assert.equal(custOrgCol.is_nullable, "NO");
      assert.ok(custBizCol);
      assert.equal(custBizCol.is_nullable, "NO");
    });
  });
});
