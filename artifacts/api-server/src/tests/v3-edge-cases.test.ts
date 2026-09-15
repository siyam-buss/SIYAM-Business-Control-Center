import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app";
import { store } from "../data/store";

describe("V3 Edge Cases Verification Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let adminToken: string;
  let branchUserToken: string;

  const org = store.organizations[0];
  const biz1 = store.businesses[0]; // Business 1 (e.g. Siyam Agro)
  const biz2 = store.businesses[1]; // Business 2 (e.g. Siyam Auto Rice & Flour Mill)
  const branch = store.branches[0];
  const warehouse = store.warehouses[0];
  const product = store.products[0];
  const customerCorporate = store.customers.find((c) => c.code === "CUST-0001")!;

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

    // 1. Admin login token (Super Admin)
    const adminRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "siyam@siyamgroup.com",
        roleName: "Super Administrator",
      }),
    });
    const adminData = await adminRes.json();
    adminToken = adminData.token;

    // 2. Business 2 Scoped User Token (Branch General Manager strictly scoped to biz2)
    const scopedUserRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "gm.mill@siyamgroup.com",
        roleName: "Branch General Manager",
        businessId: biz2.id,
      }),
    });
    const scopedUserData = await scopedUserRes.json();
    branchUserToken = scopedUserData.token;
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  // Edge Case 1: Negative quantity
  test("1. Try to create a sales invoice with a negative quantity -> FAILS with validation error", async () => {
    const res = await fetch(`${baseUrl}/api/v1/sales/invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "CASH_SALE",
        items: [
          {
            productId: product.id,
            quantity: -5,
            unitPrice: 1000,
          },
        ],
      }),
    });

    assert.equal(res.status, 400, "Should return HTTP 400 Bad Request");
    const data = await res.json();
    assert.match(data.error, /quantity must be strictly greater than 0/i, "Must reject negative quantity");
    console.log("   [PASS] Negative quantity correctly rejected: HTTP 400 -", data.error);
  });

  // Edge Case 2: Negative unit price
  test("2. Try to create a sales invoice with a negative unit price -> FAILS with validation error", async () => {
    const res = await fetch(`${baseUrl}/api/v1/sales/invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "CASH_SALE",
        items: [
          {
            productId: product.id,
            quantity: 2,
            unitPrice: -500,
          },
        ],
      }),
    });

    assert.equal(res.status, 400, "Should return HTTP 400 Bad Request");
    const data = await res.json();
    assert.match(data.error, /unit price cannot be negative/i, "Must reject negative unit price");
    console.log("   [PASS] Negative unit price correctly rejected: HTTP 400 -", data.error);
  });

  // Edge Case 3: POST a sales invoice twice (Idempotency & Immutable status)
  test("3. Try to POST a sales invoice twice -> Prevents duplicate posting", async () => {
    // Step A: Create a draft invoice
    const createRes = await fetch(`${baseUrl}/api/v1/sales/invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "CASH_SALE",
        items: [
          {
            productId: product.id,
            quantity: 1,
            unitPrice: 120000,
          },
        ],
      }),
    });
    assert.equal(createRes.status, 201);
    const invoice = (await createRes.json()).data;

    // Step B: Post the invoice for the first time
    const postRes1 = await fetch(`${baseUrl}/api/v1/sales/invoices/${invoice.id}/post`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
        "Idempotency-Key": `idemp-post-${invoice.id}`,
      },
    });
    assert.equal(postRes1.status, 200);
    const postData1 = await postRes1.json();
    assert.equal(postData1.data.status, "POSTED");

    // Step C: Try to post the invoice a second time
    const postRes2 = await fetch(`${baseUrl}/api/v1/sales/invoices/${invoice.id}/post`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
    });
    assert.equal(postRes2.status, 400, "Second post attempt must be blocked");
    const postData2 = await postRes2.json();
    assert.match(postData2.error, /DOCUMENT_LOCKED_IMMUTABLE|already posted/i);
    console.log("   [PASS] Duplicate post blocked with HTTP 400 -", postData2.error);
  });

  // Edge Case 4: Unbalanced accounting validation
  test("4. Try to POST with unbalanced accounting in General Ledger -> FAILS with double-entry violation", () => {
    assert.throws(
      () => {
        store.postJournalEntry({
          organizationId: org.id,
          businessId: biz1.id,
          branchId: branch.id,
          entryDate: new Date(),
          periodId: store.accountingPeriods.find((p) => p.businessId === biz1.id)!.id,
          description: "Unbalanced manual test transaction",
          lines: [
            {
              accountId: store.accounts.find((a) => a.businessId === biz1.id && a.code === "1110")!.id,
              debit: 10000,
              credit: 0,
            },
            {
              accountId: store.accounts.find((a) => a.businessId === biz1.id && a.code === "4100")!.id,
              debit: 0,
              credit: 8000, // Deliberate mismatch: 10,000 debit != 8,000 credit
            },
          ],
          actorId: store.user.id,
          actorName: store.user.displayName,
        });
      },
      /Double-entry violation: Total debits .* must equal total credits/,
      "Must throw double-entry violation error"
    );
    console.log("   [PASS] Unbalanced double-entry journal correctly rejected with strict equality check.");
  });

  // Edge Case 5: Multi-tenant business isolation (access another business's invoice)
  test("5. Try to access another business's sales invoice -> Returns 403 Forbidden", async () => {
    // Create an invoice under Business 1
    const inv1 = store.createSalesInvoice({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch.id,
      warehouseId: warehouse.id,
      invoiceType: "CASH_SALE",
      items: [{ productId: product.id, quantity: 1 }],
      actorId: store.user.id,
      actorName: store.user.displayName,
    });

    // Access using token of user scoped strictly to Business 2
    const res = await fetch(`${baseUrl}/api/v1/sales/invoices/${inv1.id}`, {
      headers: {
        Authorization: `Bearer ${branchUserToken}`,
      },
    });

    assert.equal(res.status, 403, "Must return HTTP 403 Forbidden");
    const data = await res.json();
    assert.equal(data.code, "BUSINESS_SCOPE_DENIED");
    console.log("   [PASS] Multi-tenant isolation verified: HTTP 403 -", data.error);
  });

  // Edge Case 6: Try to edit a POSTED sales invoice
  test("6. Try to edit a POSTED sales invoice -> FAILS with DOCUMENT_LOCKED_IMMUTABLE", async () => {
    const inv = store.createSalesInvoice({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch.id,
      warehouseId: warehouse.id,
      invoiceType: "CASH_SALE",
      items: [{ productId: product.id, quantity: 1 }],
      autoPost: true,
      actorId: store.user.id,
      actorName: store.user.displayName,
    });

    const res = await fetch(`${baseUrl}/api/v1/sales/invoices/${inv.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        notes: "Trying to modify a posted and locked invoice",
      }),
    });

    assert.equal(res.status, 400, "Must return HTTP 400");
    const data = await res.json();
    assert.equal(data.code, "DOCUMENT_LOCKED");
    assert.match(data.error, /DOCUMENT_LOCKED_IMMUTABLE/);
    console.log("   [PASS] Edit of POSTED invoice rejected: HTTP 400 -", data.error);
  });

  // Edge Case 7: Reverse a POSTED sales invoice with correct counter-entries
  test("7. Try to reverse a POSTED sales invoice -> Reversal creates balanced counter-entries", async () => {
    const inv = store.createSalesInvoice({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch.id,
      warehouseId: warehouse.id,
      invoiceType: "CASH_SALE",
      items: [{ productId: product.id, quantity: 2, unitPrice: 50000 }],
      autoPost: true,
      actorId: store.user.id,
      actorName: store.user.displayName,
    });

    const initialJournalsCount = store.journalEntries.length;

    const res = await fetch(`${baseUrl}/api/v1/sales/invoices/${inv.id}/reverse`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        reason: "Customer order cancellation after settlement",
      }),
    });

    assert.equal(res.status, 200, "Reversal must succeed");
    const data = await res.json();
    assert.equal(data.data.status, "REVERSED");
    assert.ok(data.data.reversedAt);

    // Verify counter-entries in General Ledger
    const newJournalsCount = store.journalEntries.length;
    assert.ok(newJournalsCount > initialJournalsCount, "Counter-entry journals must be posted to GL");

    const reversalJournal = store.journalEntries[store.journalEntries.length - 2] || store.journalEntries[store.journalEntries.length - 1];
    assert.match(reversalJournal.description, /REVERSAL/);
    assert.equal(reversalJournal.totalDebit, reversalJournal.totalCredit, "Reversal entry must balance debits and credits");
    console.log(`   [PASS] Reversal completed: status=REVERSED, created counter-entries in GL (${reversalJournal.entryNumber})`);
  });

  // Edge Case 8: Credit Sale exceeding credit limit -> Blocks without override, succeeds with override
  test("8. Try to create a Credit Sale exceeding credit limit -> Blocks without override, succeeds with override", async () => {
    const currentOutstanding = store.getCustomerOutstandingBalance(customerCorporate.id);
    const excessiveAmount = customerCorporate.creditLimit - currentOutstanding + 500000;
    const qty = Math.ceil(excessiveAmount / product.standardPrice);

    // Attempt without override
    const blockRes = await fetch(`${baseUrl}/api/v1/sales/invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "CREDIT_SALE",
        customerId: customerCorporate.id,
        items: [{ productId: product.id, quantity: qty }],
        overrideCreditLimit: false,
      }),
    });

    assert.equal(blockRes.status, 403, "Must return HTTP 403 when limit is exceeded without override");
    const blockData = await blockRes.json();
    assert.match(blockData.error, /CREDIT_LIMIT_EXCEEDED/);
    console.log("   [PASS] Credit limit exceeded blocked: HTTP 403 -", blockData.error.slice(0, 75) + "...");

    // Attempt with Maker-Checker override
    const overrideRes = await fetch(`${baseUrl}/api/v1/sales/invoices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        organizationId: org.id,
        businessId: biz1.id,
        branchId: branch.id,
        warehouseId: warehouse.id,
        invoiceType: "CREDIT_SALE",
        customerId: customerCorporate.id,
        items: [{ productId: product.id, quantity: qty }],
        overrideCreditLimit: true,
        overrideReason: "Executive Board Special Credit Approval signed by CFO",
      }),
    });

    assert.equal(overrideRes.status, 201, "Should succeed with explicit Maker-Checker override");
    const overrideData = await overrideRes.json();
    assert.equal(overrideData.data.overrideCreditLimit, true);
    console.log("   [PASS] Credit limit override succeeded with Maker-Checker justification.");
  });

  // Edge Case 9: Sales Return against POSTED invoice -> Restocks inventory and reverses COGS
  test("9. Try to create a Sales Return against a POSTED invoice -> Restocks inventory and reverses COGS", async () => {
    // 1. Post original invoice
    const inv = store.createSalesInvoice({
      organizationId: org.id,
      businessId: biz1.id,
      branchId: branch.id,
      warehouseId: warehouse.id,
      invoiceType: "CASH_SALE",
      items: [{ productId: product.id, quantity: 4, unitPrice: product.standardPrice }],
      autoPost: true,
      actorId: store.user.id,
      actorName: store.user.displayName,
    });

    // 2. Return 2 units
    const returnRes = await fetch(`${baseUrl}/api/v1/sales/returns`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        salesInvoiceId: inv.id,
        returnType: "FULL_REFUND",
        reason: "Customer returned 2 units with unsealed packaging",
        items: [
          {
            productId: product.id,
            quantity: 2,
            restockInventory: true,
          },
        ],
      }),
    });

    assert.equal(returnRes.status, 201, "Sales return should succeed");
    const returnData = await returnRes.json();
    assert.equal(returnData.data.returnNumber.startsWith("RET"), true);
    assert.equal(returnData.data.restockedCogsAmount, 2 * product.standardCost);

    // Verify inventory restock & COGS reversal in GL
    const cogsReversalJournal = store.journalEntries.find((j) => j.id === returnData.data.restockJournalEntryId);
    assert.ok(cogsReversalJournal, "Must have posted a COGS reversal journal to GL");
    assert.equal(cogsReversalJournal.totalDebit, 2 * product.standardCost);
    assert.equal(cogsReversalJournal.totalCredit, 2 * product.standardCost);
    console.log(`   [PASS] Sales Return ${returnData.data.returnNumber}: Restocked 2 units, reversed COGS ৳${returnData.data.restockedCogsAmount} in GL.`);
  });
});
