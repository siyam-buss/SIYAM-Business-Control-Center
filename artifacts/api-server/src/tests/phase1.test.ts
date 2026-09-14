import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import app from "../app";
import { store } from "../data/store";

describe("Phase 1 Remediation: Enterprise Foundation Verification Suite", () => {
  let server: http.Server;
  let baseUrl: string;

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
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  describe("1. System Health & Readiness", () => {
    test("GET /api/v1/healthz returns 200 OK with schema", async () => {
      const res = await fetch(`${baseUrl}/api/v1/healthz`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, "ok");
    });

    test("GET /api/v1/readiness returns ready status", async () => {
      const res = await fetch(`${baseUrl}/api/v1/readiness`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, "ready");
    });
  });

  describe("2. Authentication, Session Handling & Revocation", () => {
    let sessionToken: string;

    test("POST /api/v1/auth/login generates an authenticated session token", async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "siyam@siyamgroup.com",
          roleName: "Super Administrator",
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.ok(data.token);
      assert.equal(data.session.email, "siyam@siyamgroup.com");
      sessionToken = data.token;
    });

    test("GET /api/v1/auth/session with valid Bearer token returns 200", async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/session`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.session.token, sessionToken);
    });

    test("POST /api/v1/auth/logout revokes session and prevents future requests", async () => {
      const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      assert.equal(logoutRes.status, 200);

      // Attempting to reuse the revoked token
      const checkRes = await fetch(`${baseUrl}/api/v1/auth/session`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      assert.equal(checkRes.status, 401);
      const errorData = await checkRes.json();
      assert.equal(errorData.code, "SESSION_REVOKED");
    });
  });

  describe("3. Server-side RBAC & Permission Enforcement", () => {
    let restrictedToken: string;
    let privilegedToken: string;
    const defaultOrg = store.organizations[0];
    const defaultBiz = store.businesses[0];

    before(async () => {
      // Create session for user with only view permissions
      const restricted = store.createSession({
        userId: "user-restricted-1",
        userEmail: "auditor@siyamgroup.com",
        userDisplayName: "Auditor",
        roleId: "role-auditor",
        roleName: "Auditor",
        organizationId: defaultOrg.id,
        businessId: defaultBiz.id,
        permissions: ["accounting.view", "approvals.view"],
      });
      restrictedToken = restricted.token;

      // Create session for user with accounting.post permission
      const privileged = store.createSession({
        userId: "user-privileged-1",
        userEmail: "accountant@siyamgroup.com",
        userDisplayName: "Head Accountant",
        roleId: "role-accountant",
        roleName: "Head Accountant",
        organizationId: defaultOrg.id,
        businessId: defaultBiz.id,
        permissions: ["accounting.post", "accounting.view"],
      });
      privilegedToken = privileged.token;
    });

    test("Restricted user without accounting.post receives 403 PERMISSION_DENIED", async () => {
      const openPeriod = store.accountingPeriods.find((p) => p.status === "open")!;
      const accounts = store.accounts.filter((a) => a.businessId === defaultBiz.id);

      const res = await fetch(`${baseUrl}/api/v1/journals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${restrictedToken}`,
        },
        body: JSON.stringify({
          businessId: defaultBiz.id,
          periodId: openPeriod.id,
          description: "Unauthorized journal test",
          lines: [
            { accountId: accounts[0].id, debit: 1000, credit: 0 },
            { accountId: accounts[1].id, debit: 0, credit: 1000 },
          ],
        }),
      });

      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, "PERMISSION_DENIED");
    });
  });

  describe("4. Business & Organization Scope Isolation", () => {
    let biz1Token: string;
    const bizList = store.businesses;

    before(() => {
      const sess = store.createSession({
        userId: "branch-officer-1",
        userEmail: "officer@agro.siyamgroup.com",
        userDisplayName: "Agro Branch Officer",
        roleId: "role-branch-officer",
        roleName: "Branch Officer",
        organizationId: bizList[0].organizationId,
        businessId: bizList[0].id, // Scoped strictly to Business 0
        permissions: ["accounting.post", "business.manage"],
      });
      biz1Token = sess.token;
    });

    test("User scoped to Business 0 attempting to mutate Business 1 receives 403 BUSINESS_SCOPE_DENIED", async () => {
      const otherBiz = bizList[1];
      const otherAccounts = store.accounts.filter((a) => a.businessId === otherBiz.id);
      const otherPeriod = store.accountingPeriods.find((p) => p.businessId === otherBiz.id && p.status === "open")!;

      const res = await fetch(`${baseUrl}/api/v1/journals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${biz1Token}`,
        },
        body: JSON.stringify({
          businessId: otherBiz.id, // Targeting unauthorized business
          periodId: otherPeriod.id,
          description: "Cross-business tampering attempt",
          lines: [
            { accountId: otherAccounts[0].id, debit: 500, credit: 0 },
            { accountId: otherAccounts[1].id, debit: 0, credit: 500 },
          ],
        }),
      });

      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, "BUSINESS_SCOPE_DENIED");
    });

    test("User scoped to Organization 0 attempting to mutate Organization 1 receives 403 ORG_SCOPE_DENIED", async () => {
      const res = await fetch(`${baseUrl}/api/v1/businesses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${biz1Token}`,
        },
        body: JSON.stringify({
          organizationId: "org-foreign-tenant-999",
          name: "Illicit Injected Branch",
          businessType: "GENERAL_TRADING",
          baseCurrencyCode: "BDT",
        }),
      });

      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, "ORG_SCOPE_DENIED");
    });
  });

  describe("5. Accounting Double-Entry Verification", () => {
    let adminToken: string;
    const biz = store.businesses[0];
    const accounts = store.accounts.filter((a) => a.businessId === biz.id);
    const openPeriod = store.accountingPeriods.find((p) => p.businessId === biz.id && p.status === "open")!;
    const closedPeriod = store.accountingPeriods.find((p) => p.businessId === biz.id && p.status === "closed")!;

    before(() => {
      const sess = store.createSession({
        userId: "accountant-lead",
        userEmail: "lead@siyamgroup.com",
        userDisplayName: "Lead Accountant",
        roleId: "role-lead",
        roleName: "Super Administrator",
        organizationId: biz.organizationId,
        businessId: biz.id,
        permissions: ["*"],
      });
      adminToken = sess.token;
    });

    test("Unbalanced entry (Debit != Credit) is rejected with 400", async () => {
      const res = await fetch(`${baseUrl}/api/v1/journals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          businessId: biz.id,
          periodId: openPeriod.id,
          description: "Unbalanced test entry",
          lines: [
            { accountId: accounts[0].id, debit: 1000, credit: 0 },
            { accountId: accounts[1].id, debit: 0, credit: 900 }, // 100 discrepancy!
          ],
        }),
      });

      assert.equal(res.status, 400);
      const data = await res.json();
      assert.equal(data.code, "ACCOUNTING_VALIDATION_ERROR");
      assert.match(data.error, /Double-entry violation/);
    });

    test("Posting to CLOSED accounting period is strictly rejected", async () => {
      const res = await fetch(`${baseUrl}/api/v1/journals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          businessId: biz.id,
          periodId: closedPeriod.id, // CLOSED PERIOD
          description: "Retroactive closed period post attempt",
          lines: [
            { accountId: accounts[0].id, debit: 5000, credit: 0 },
            { accountId: accounts[1].id, debit: 0, credit: 5000 },
          ],
        }),
      });

      assert.equal(res.status, 400);
      const data = await res.json();
      assert.match(data.error, /CLOSED/);
    });

    test("Balanced journal entry succeeds, assigns sequential number and immutable status", async () => {
      const res = await fetch(`${baseUrl}/api/v1/journals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          businessId: biz.id,
          periodId: openPeriod.id,
          description: "Vendor procurement invoice settlement",
          lines: [
            { accountId: accounts[0].id, debit: 25000, credit: 0 },
            { accountId: accounts[1].id, debit: 0, credit: 25000 },
          ],
        }),
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.status, "POSTED");
      assert.equal(data.isImmutable, true);
      assert.ok(data.entryNumber.startsWith("JV-2026-"));
      assert.equal(data.totalDebit, 25000);
      assert.equal(data.totalCredit, 25000);
    });
  });

  describe("6. Immutability of Posted Journal Entries", () => {
    let adminToken: string;
    let postedEntryId: string;

    before(async () => {
      const sess = store.createSession({
        userId: "admin-user",
        userEmail: "admin@siyamgroup.com",
        userDisplayName: "Admin",
        roleId: "admin-role",
        roleName: "Super Administrator",
        organizationId: store.organizations[0].id,
        permissions: ["*"],
      });
      adminToken = sess.token;
      postedEntryId = store.journalEntries[0].id;
    });

    test("PUT /api/v1/journals/:id rejected with 409 RECORD_IMMUTABLE", async () => {
      const res = await fetch(`${baseUrl}/api/v1/journals/${postedEntryId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ totalDebit: 99999999 }),
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.code, "RECORD_IMMUTABLE");
    });

    test("DELETE /api/v1/journals/:id rejected with 409 RECORD_IMMUTABLE", async () => {
      const res = await fetch(`${baseUrl}/api/v1/journals/${postedEntryId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.code, "RECORD_IMMUTABLE");
    });
  });

  describe("7. Idempotency Key Handling & Replay Detection", () => {
    let adminToken: string;
    const biz = store.businesses[0];
    const accounts = store.accounts.filter((a) => a.businessId === biz.id);
    const openPeriod = store.accountingPeriods.find((p) => p.businessId === biz.id && p.status === "open")!;
    const idempotencyKey = `idem-${crypto.randomUUID()}`;

    before(() => {
      const sess = store.createSession({
        userId: "admin-idem",
        userEmail: "admin@siyamgroup.com",
        userDisplayName: "Admin",
        roleId: "admin-role",
        roleName: "Super Administrator",
        organizationId: biz.organizationId,
        permissions: ["*"],
      });
      adminToken = sess.token;
    });

    test("First request executes and succeeds", async () => {
      const res = await fetch(`${baseUrl}/api/v1/journals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
          "Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          businessId: biz.id,
          periodId: openPeriod.id,
          description: "Idempotent payment test",
          lines: [
            { accountId: accounts[0].id, debit: 12000, credit: 0 },
            { accountId: accounts[1].id, debit: 0, credit: 12000 },
          ],
        }),
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(res.headers.get("x-idempotent-replay"), null);
      assert.ok(data.id);
    });

    test("Subsequent duplicate request returns cached response with X-Idempotent-Replay header", async () => {
      const countBefore = store.journalEntries.length;

      const res = await fetch(`${baseUrl}/api/v1/journals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
          "Idempotency-Key": idempotencyKey, // Same key!
        },
        body: JSON.stringify({
          businessId: biz.id,
          periodId: openPeriod.id,
          description: "Idempotent payment test",
          lines: [
            { accountId: accounts[0].id, debit: 12000, credit: 0 },
            { accountId: accounts[1].id, debit: 0, credit: 12000 },
          ],
        }),
      });

      assert.equal(res.status, 201);
      assert.equal(res.headers.get("x-idempotent-replay"), "true");
      // Verify no duplicate journal entry was created
      assert.equal(store.journalEntries.length, countBefore);
    });
  });

  describe("8. Maker-Checker Segregation of Duties", () => {
    let makerToken: string;
    let checkerToken: string;
    const makerId = "maker-user-001";
    const checkerId = "checker-user-002";
    let approvalRequestId: string;

    before(() => {
      const makerSess = store.createSession({
        userId: makerId,
        userEmail: "maker@siyamgroup.com",
        userDisplayName: "Maker Staff",
        roleId: "role-maker",
        roleName: "Staff",
        organizationId: store.organizations[0].id,
        permissions: ["approvals.decide"],
      });
      makerToken = makerSess.token;

      const checkerSess = store.createSession({
        userId: checkerId,
        userEmail: "checker@siyamgroup.com",
        userDisplayName: "Checker Supervisor",
        roleId: "role-checker",
        roleName: "Supervisor",
        organizationId: store.organizations[0].id,
        permissions: ["approvals.decide"],
      });
      checkerToken = checkerSess.token;

      // Seed approval request with makerId
      approvalRequestId = crypto.randomUUID();
      store.approvalRequests.push({
        id: approvalRequestId,
        organizationId: store.organizations[0].id,
        businessId: store.businesses[0].id,
        actionType: "DISCOUNT_OVERRIDE",
        documentId: "INV-9999",
        status: "requested",
        threshold: 50000,
        reason: "Customer high-volume rebate",
        requestedById: makerId, // Created by maker
        requestedByName: "Maker Staff",
        requestedAt: new Date(),
      });
    });

    test("Maker attempting to approve their own request is rejected with 403 MAKER_CHECKER_VIOLATION", async () => {
      const res = await fetch(`${baseUrl}/api/v1/approvals/${approvalRequestId}/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${makerToken}` },
      });

      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, "MAKER_CHECKER_VIOLATION");
    });

    test("Independent checker can approve request and trigger outbox event", async () => {
      const res = await fetch(`${baseUrl}/api/v1/approvals/${approvalRequestId}/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${checkerToken}` },
      });

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, "approved");
      assert.equal(data.approvedById, checkerId);

      // Verify outbox event was recorded
      const outboxEv = store.outboxEvents.find(
        (e) => e.aggregateType === "APPROVAL_REQUEST" && e.aggregateId === approvalRequestId
      );
      assert.ok(outboxEv);
      assert.equal(outboxEv.eventType, "APPROVAL_REQUEST_APPROVED");
    });
  });

  describe("9. Append-Only Tamper-Evident Audit Logging", () => {
    let adminToken: string;
    let auditLogId: string;

    before(() => {
      const sess = store.createSession({
        userId: "admin-audit",
        userEmail: "admin@siyamgroup.com",
        userDisplayName: "Admin",
        roleId: "admin-role",
        roleName: "Super Administrator",
        organizationId: store.organizations[0].id,
        permissions: ["*"],
      });
      adminToken = sess.token;
      auditLogId = store.auditLogs[0].id;
    });

    test("DELETE /api/v1/audit-logs/:id is strictly rejected with 403 AUDIT_APPEND_ONLY", async () => {
      const res = await fetch(`${baseUrl}/api/v1/audit-logs/${auditLogId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, "AUDIT_APPEND_ONLY");
    });

    test("PUT /api/v1/audit-logs/:id is strictly rejected with 403 AUDIT_APPEND_ONLY", async () => {
      const res = await fetch(`${baseUrl}/api/v1/audit-logs/${auditLogId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ reason: "Tampered reason" }),
      });
      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.code, "AUDIT_APPEND_ONLY");
    });
  });

  describe("10. Database Migrations & Engine-Level Constraint Verification", () => {
    let pgDb: PGlite;

    before(async () => {
      pgDb = new PGlite();
    });

    after(async () => {
      if (pgDb) {
        await pgDb.close();
      }
    });

    test("Execute migrations 0000, 0001, 0002 on clean empty database creating all 25 tables", async () => {
      const migrationFiles = [
        "0000_rich_blindfold.sql",
        "0001_hard_kronos.sql",
        "0002_flawless_zodiak.sql",
      ];
      const possibleDirs = [
        path.resolve(process.cwd(), "lib/db/migrations"),
        path.resolve(process.cwd(), "../../lib/db/migrations"),
        path.resolve(process.cwd(), "../lib/db/migrations"),
      ];
      const migrationsDir = possibleDirs.find((d) => fs.existsSync(d)) || possibleDirs[1];

      for (const file of migrationFiles) {
        const sqlContent = fs.readFileSync(path.join(migrationsDir, file), "utf8");
        const statements = sqlContent.split("--> statement-breakpoint");
        for (const stmt of statements) {
          const trimmed = stmt.trim();
          if (trimmed) {
            await pgDb.query(trimmed);
          }
        }
      }

      const res = await pgDb.query(`
        SELECT count(*)::int as count 
        FROM information_schema.tables 
        WHERE table_schema = 'public';
      `);
      assert.equal((res.rows[0] as any).count, 25);
    });

    test("PostgreSQL engine enforces Debit = Credit CHECK constraint on posted journals", async () => {
      // Seed minimal prerequisites
      await pgDb.query(`
        INSERT INTO organizations (id, name, slug, base_currency_code, timezone, status)
        VALUES ('org-db-test', 'Test Org', 'test-org', 'BDT', 'Asia/Dhaka', 'ACTIVE');
      `);
      await pgDb.query(`
        INSERT INTO businesses (id, organization_id, name, code, business_type, base_currency_code, status)
        VALUES ('biz-db-test', 'org-db-test', 'Test Biz', 'TBIZ', 'AGRICULTURE_FARMING', 'BDT', 'ACTIVE');
      `);
      await pgDb.query(`
        INSERT INTO accounting_periods (id, business_id, period_name, starts_on, ends_on, status)
        VALUES ('period-db-test', 'biz-db-test', 'FY26-Q1', '2026-01-01T00:00:00Z', '2026-03-31T23:59:59Z', 'OPEN');
      `);

      // Attempt unbalanced row insertion directly against PostgreSQL
      await assert.rejects(
        async () => {
          await pgDb.query(`
            INSERT INTO journal_entries (id, organization_id, business_id, entry_number, entry_date, period_id, status, description, total_debit, total_credit, is_immutable)
            VALUES ('jv-unbalanced', 'org-db-test', 'biz-db-test', 'JV-ERR-1', NOW(), 'period-db-test', 'POSTED', 'Unbalanced DB Test', 5000, 4000, true);
          `);
        },
        (err: any) => {
          assert.match(err.message, /check constraint "journal_entries_posted_balance_check"/i);
          return true;
        }
      );
    });

    test("PostgreSQL engine enforces foreign key multi-tenant scope isolation", async () => {
      await assert.rejects(
        async () => {
          await pgDb.query(`
            INSERT INTO journal_entries (id, organization_id, business_id, entry_number, entry_date, period_id, status, description, total_debit, total_credit)
            VALUES ('jv-cross', 'org-db-test', 'biz-nonexistent-tenant', 'JV-ERR-2', NOW(), 'period-db-test', 'DRAFT', 'Cross-tenant probe', 0, 0);
          `);
        },
        (err: any) => {
          assert.match(err.message, /foreign key constraint "journal_entries_business_id_businesses_id_fk"/i);
          return true;
        }
      );
    });
  });
});
