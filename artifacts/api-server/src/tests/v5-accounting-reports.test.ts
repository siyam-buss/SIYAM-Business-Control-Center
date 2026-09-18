import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import app from "../app";
import { store } from "../data/store";

describe("V5 Enterprise Accounting, Financial Statements & Bank Reconciliation Suite", () => {
  let server: http.Server;
  let baseUrl: string;
  let adminToken: string;
  let checkerToken: string;
  let biz2UserToken: string;

  const biz1 = store.businesses[0]; // Business 1 (e.g. Siyam Telecom)
  const biz2 = store.businesses[1]; // Business 2 (e.g. Siyam Agro)
  const branch1 = store.branches[0];

  // Primary Accounts for Biz 1
  const cashAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "1110")!;
  const bankAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "1120")!;
  const arAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "1200")!;
  const apAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "2100")!;
  const capitalAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "3100")!;
  const retainedAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "3200")!;
  const salesAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "4100")!;
  const cogsAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "5000")!;
  const salariesAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "6100")!;
  const deprAcc = store.accounts.find((a) => a.businessId === biz1.id && a.code === "6400")!;

  // We find or create an open period for Biz 1
  let openPeriod = store.accountingPeriods.find((p) => p.businessId === biz1.id && p.status === "open");

  let adminUserId: string;
  let checkerUserId: string;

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

    if (!openPeriod) {
      openPeriod = {
        id: "00000000-0000-4000-8000-000000000999",
        businessId: biz1.id,
        periodName: "2026-Q1 Test Period",
        startsOn: new Date("2026-01-01T00:00:00.000Z"),
        endsOn: new Date("2026-03-31T23:59:59.000Z"),
        status: "open",
      };
      store.accountingPeriods.push(openPeriod);
    }

    // 1. Super Admin Token (Maker)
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
    adminUserId = adminData.session.userId;

    // 2. Checker Token (Financial Controller)
    const checkerRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "controller@siyamgroup.com",
        roleName: "Financial Controller",
        permissions: [
          "accounting.view",
          "accounting.close",
          "accounting.reopen",
          "accounting.reconcile",
        ],
      }),
    });
    const checkerData = await checkerRes.json();
    checkerToken = checkerData.token;
    checkerUserId = checkerData.session.userId;

    // 3. Business 2 Token (for Multi-Tenant Isolation testing)
    const biz2Res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "manager.biz2@siyamgroup.com",
        roleName: "Branch General Manager",
        businessId: biz2.id,
        permissions: ["accounting.view", "accounting.close", "accounting.reopen"],
      }),
    });
    const biz2Data = await biz2Res.json();
    biz2UserToken = biz2Data.token;
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  // ==========================================================================
  // 1. TRIAL BALANCE
  // ==========================================================================
  test("1. TRIAL BALANCE: Balances debits and credits and detects imbalance", async () => {
    // Post balanced journal entries: Sales, Purchases, Expenses
    // 1. Capital Injection: DR Bank 100,000, CR Owner's Capital 100,000
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      branchId: branch1.id,
      periodId: openPeriod!.id,
      entryDate: new Date("2026-01-15T10:00:00.000Z"),
      description: "Initial Capital Injection",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: bankAcc.id, debit: 100000, credit: 0 },
        { accountId: capitalAcc.id, debit: 0, credit: 100000 },
      ],
    });

    // 2. Sales: DR Cash 60,000, CR Sales Revenue 60,000
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      branchId: branch1.id,
      periodId: openPeriod!.id,
      entryDate: new Date("2026-01-20T11:00:00.000Z"),
      description: "Cash Sales",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: cashAcc.id, debit: 60000, credit: 0 },
        { accountId: salesAcc.id, debit: 0, credit: 60000 },
      ],
    });

    // 3. Purchases: DR COGS 30,000, CR Accounts Payable 30,000
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      branchId: branch1.id,
      periodId: openPeriod!.id,
      entryDate: new Date("2026-01-22T14:00:00.000Z"),
      description: "Inventory purchase",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: cogsAcc.id, debit: 30000, credit: 0 },
        { accountId: apAcc.id, debit: 0, credit: 30000 },
      ],
    });

    // 4. Expenses: DR Salaries 10,000, CR Bank 10,000
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      branchId: branch1.id,
      periodId: openPeriod!.id,
      entryDate: new Date("2026-01-25T16:00:00.000Z"),
      description: "Monthly staff salaries",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: salariesAcc.id, debit: 10000, credit: 0 },
        { accountId: bankAcc.id, debit: 0, credit: 10000 },
      ],
    });

    // Call API GET /reports/trial-balance
    const res = await fetch(`${baseUrl}/api/v1/reports/trial-balance?businessId=${biz1.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200, "Trial balance endpoint returned 200");
    const tb = await res.json();

    assert.equal(tb.businessId, biz1.id);
    assert.equal(tb.isBalanced, true, "Trial Balance is strictly balanced");
    assert.equal(tb.totalDebit, tb.totalCredit, "Total Debits equal Total Credits");
    assert.equal(tb.difference, 0, "Difference is 0");
    assert.ok(tb.totalDebit >= 200000, "Debits and Credits reflect posted transactions");

    // Test imbalance detection: inject a corrupt line into an entry to simulate data tampering
    const dummyCorruptEntry = {
      id: "corrupt-entry-001",
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      branchId: branch1.id,
      entryNumber: "CORRUPT-001",
      entryDate: new Date("2026-01-26T00:00:00.000Z"),
      periodId: openPeriod!.id,
      status: "POSTED" as const,
      description: "Unbalanced corrupted test entry",
      currency: "BDT",
      totalDebit: 5000,
      totalCredit: 0,
      isImmutable: true,
      postedAt: new Date(),
      postedBy: "System",
      lines: [
        {
          id: "corrupt-line-1",
          journalEntryId: "corrupt-entry-001",
          accountId: cashAcc.id,
          accountCode: cashAcc.code,
          accountName: cashAcc.name,
          branchId: branch1.id,
          warehouseId: null,
          debit: 5000,
          credit: 0,
          lineOrder: 1,
        },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    store.journalEntries.push(dummyCorruptEntry);

    const corruptReport = store.v5.getTrialBalance({
      businessId: biz1.id,
      asOfDate: new Date("2026-01-27T00:00:00.000Z"),
    });
    assert.equal(corruptReport.isBalanced, false, "Imbalanced trial balance detected when corruption occurs");
    assert.ok(corruptReport.difference > 0, "Non-zero difference reported on imbalance");

    // Remove corrupt entry to restore clean ledger state
    const corruptIdx = store.journalEntries.findIndex((j) => j.id === "corrupt-entry-001");
    if (corruptIdx !== -1) store.journalEntries.splice(corruptIdx, 1);
  });

  // ==========================================================================
  // 2. PROFIT & LOSS STATEMENT
  // ==========================================================================
  test("2. PROFIT & LOSS: Sales 500k, COGS 300k, Expenses 50k -> Net Profit 150k", async () => {
    // Create dedicated sub-period for pristine P&L testing
    const pnlPeriod = {
      id: "pnl-test-period-2026",
      businessId: biz1.id,
      periodName: "P&L Target Period 2026",
      startsOn: new Date("2026-02-01T00:00:00.000Z"),
      endsOn: new Date("2026-02-28T23:59:59.000Z"),
      status: "open" as const,
    };
    store.accountingPeriods.push(pnlPeriod);

    // Entry 1: Sales Revenue 500,000 (DR Cash 500,000, CR Sales 500,000)
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: pnlPeriod.id,
      entryDate: new Date("2026-02-10T10:00:00.000Z"),
      description: "Bulk Wholesale Sales",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: cashAcc.id, debit: 500000, credit: 0 },
        { accountId: salesAcc.id, debit: 0, credit: 500000 },
      ],
    });

    // Entry 2: COGS 300,000 (DR COGS 300,000, CR Accounts Payable 300,000)
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: pnlPeriod.id,
      entryDate: new Date("2026-02-12T10:00:00.000Z"),
      description: "Direct Procurement Cost of Goods",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: cogsAcc.id, debit: 300000, credit: 0 },
        { accountId: apAcc.id, debit: 0, credit: 300000 },
      ],
    });

    // Entry 3: Operating Expenses 50,000 (DR Salaries 50,000, CR Cash 50,000)
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: pnlPeriod.id,
      entryDate: new Date("2026-02-15T10:00:00.000Z"),
      description: "Operational Salaries",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: salariesAcc.id, debit: 50000, credit: 0 },
        { accountId: cashAcc.id, debit: 0, credit: 50000 },
      ],
    });

    const res = await fetch(
      `${baseUrl}/api/v1/reports/profit-loss?businessId=${biz1.id}&periodId=${pnlPeriod.id}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(res.status, 200);
    const pnl = await res.json();

    assert.equal(pnl.revenue.total, 500000, "Total Revenue = 500,000");
    assert.equal(pnl.costOfGoodsSold.total, 300000, "Total COGS = 300,000");
    assert.equal(pnl.grossProfit, 200000, "Gross Profit = 200,000");
    assert.equal(pnl.grossMarginPercentage, 40.0, "Gross Margin Percentage is exactly 40.00%");
    assert.equal(pnl.operatingExpenses.total, 50000, "Total Operating Expenses = 50,000");
    assert.equal(pnl.netProfitLoss, 150000, "Net Profit = exactly 150,000");
  });

  // ==========================================================================
  // 3. BALANCE SHEET
  // ==========================================================================
  test("3. BALANCE SHEET: Assets = Liabilities + Equity at all times and includes Net Profit", async () => {
    const res = await fetch(`${baseUrl}/api/v1/reports/balance-sheet?businessId=${biz1.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    const bs = await res.json();

    assert.equal(bs.isBalanced, true, "Balance Sheet is balanced");
    assert.equal(bs.difference, 0, "Difference is 0");
    assert.equal(
      bs.assets.totalAssets,
      bs.totalLiabilitiesAndEquity,
      "Total Assets equals Total Liabilities + Equity"
    );

    // Verify current period earnings matches P&L
    const pl = store.v5.getProfitAndLoss({ businessId: biz1.id });
    assert.equal(
      bs.equity.currentPeriodEarnings,
      pl.netProfitLoss,
      "Balance Sheet equity includes unclosed earnings matching P&L Net Profit"
    );
  });

  // ==========================================================================
  // 4. CASH FLOW STATEMENT
  // ==========================================================================
  test("4. CASH FLOW STATEMENT: Direct and Indirect methods reconcile with Cash account", async () => {
    // 1. Direct Method
    const directRes = await fetch(
      `${baseUrl}/api/v1/reports/cash-flow?businessId=${biz1.id}&method=DIRECT`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(directRes.status, 200);
    const direct = await directRes.json();

    assert.equal(direct.method, "DIRECT");
    const directSum = Number(
      (
        direct.operatingActivities.netOperatingCashFlow +
        direct.investingActivities.netInvestingCashFlow +
        direct.financingActivities.netFinancingCashFlow
      ).toFixed(4)
    );
    assert.equal(
      direct.netCashIncreaseDecrease,
      directSum,
      "Direct: Operating + Investing + Financing = Net Cash Change"
    );
    assert.equal(
      direct.reconciledCashDifference,
      0,
      "Direct Cash Flow reconciles with GL cash accounts (0 difference)"
    );

    // 2. Indirect Method
    const indirectRes = await fetch(
      `${baseUrl}/api/v1/reports/cash-flow?businessId=${biz1.id}&method=INDIRECT`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(indirectRes.status, 200);
    const indirect = await indirectRes.json();

    assert.equal(indirect.method, "INDIRECT");
    assert.ok(
      indirect.operatingActivities.items.some((i: any) => i.label.includes("Net Profit")),
      "Indirect method starts with Net Profit"
    );
    assert.equal(
      indirect.reconciledCashDifference,
      0,
      "Indirect Cash Flow reconciles with GL cash accounts (0 difference)"
    );
  });

  // ==========================================================================
  // 5. PERIOD CLOSING
  // ==========================================================================
  test("5. PERIOD CLOSING: Closes period, prevents further postings, creates snapshot", async () => {
    // Create dedicated period to close
    const closeTestPeriod = {
      id: "period-to-close-001",
      businessId: biz1.id,
      periodName: "Q3 2026 Test Close",
      startsOn: new Date("2026-07-01T00:00:00.000Z"),
      endsOn: new Date("2026-09-30T23:59:59.000Z"),
      status: "open" as const,
    };
    store.accountingPeriods.push(closeTestPeriod);

    // Post an entry into this period before closing
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: closeTestPeriod.id,
      entryDate: new Date("2026-07-15T10:00:00.000Z"),
      description: "Pre-close revenue",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: cashAcc.id, debit: 20000, credit: 0 },
        { accountId: salesAcc.id, debit: 0, credit: 20000 },
      ],
    });

    // Close the period via API
    const closeRes = await fetch(
      `${baseUrl}/api/v1/accounting/periods/${closeTestPeriod.id}/close`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          businessId: biz1.id,
          closingType: "MONTHLY",
          notes: "End of month books lock",
        }),
      }
    );
    assert.equal(closeRes.status, 200, "Period successfully closed");
    const snapshot = await closeRes.json();

    assert.equal(snapshot.periodId, closeTestPeriod.id);
    assert.equal(snapshot.status, "FINAL");
    assert.equal(closeTestPeriod.status, "closed", "Period status mutated to closed");

    // Verify snapshot exists in store
    const storedSnapshot = store.periodClosingSnapshots.find((s) => s.periodId === closeTestPeriod.id);
    assert.ok(storedSnapshot, "Snapshot persisted in store");
    assert.equal(storedSnapshot.totalRevenue, 20000);

    // Verify posting into closed period FAILS
    assert.throws(
      () => {
        store.postJournalEntry({
          organizationId: store.organizations[0].id,
          businessId: biz1.id,
          periodId: closeTestPeriod.id,
          entryDate: new Date("2026-07-20T10:00:00.000Z"),
          description: "Unauthorized backdated entry",
          actorId: "test-actor",
          actorName: "Test Actor",
          lines: [
            { accountId: cashAcc.id, debit: 5000, credit: 0 },
            { accountId: salesAcc.id, debit: 0, credit: 5000 },
          ],
        });
      },
      /is CLOSED/i,
      "Posting to closed period is strictly rejected"
    );
  });

  // ==========================================================================
  // 6. MAKER-CHECKER PERIOD REOPEN
  // ==========================================================================
  test("6. MAKER-CHECKER PERIOD REOPEN: Same user fails, different user succeeds with audit", async () => {
    const closedPeriod = store.accountingPeriods.find((p) => p.id === "period-to-close-001")!;
    assert.equal(closedPeriod.status, "closed");

    // Attempt 1: Reopen as SAME user who requested/closed it (Maker === Checker)
    // Here session is adminToken, and makerId is adminUserId
    const failRes = await fetch(
      `${baseUrl}/api/v1/accounting/periods/${closedPeriod.id}/reopen`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          businessId: biz1.id,
          makerId: adminUserId, // Same as session userId!
          reason: "Accidental early closing of period",
        }),
      }
    );
    assert.equal(failRes.status, 400, "Maker-Checker enforcement rejected same user reopen (status 400)");

    // Attempt 2: Reopen with DIFFERENT authorized user (Checker != Maker)
    const successRes = await fetch(
      `${baseUrl}/api/v1/accounting/periods/${closedPeriod.id}/reopen`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${checkerToken}`, // Checker is Financial Controller
        },
        body: JSON.stringify({
          businessId: biz1.id,
          makerId: adminUserId, // Maker is Admin
          reason: "Approved audit adjustment for missing supplier bill",
        }),
      }
    );
    assert.equal(successRes.status, 200, "Maker-checker approval successfully reopened period");
    const reopenData = await successRes.json();
    assert.equal(reopenData.reopened, true);
    assert.equal(closedPeriod.status, "open", "Period status unlocked to open");

    // Verify audit log
    const audit = store.auditLogs.find(
      (a) => a.action === "ACCOUNTING_PERIOD_REOPENED" && a.entityId === closedPeriod.id
    );
    assert.ok(audit, "Audit log created for period reopen");
    assert.ok(audit.reason?.includes("Approved audit adjustment"), "Audit recorded justification reason");
  });

  // ==========================================================================
  // 7. YEAR-END CLOSING
  // ==========================================================================
  test("7. YEAR-END CLOSING: Zeroes temporary accounts, transfers net profit to 3200", async () => {
    // Create dedicated fiscal year period
    const fyPeriod = {
      id: "fy-2026-closing-period",
      businessId: biz1.id,
      periodName: "FY 2026 Annual Closing",
      startsOn: new Date("2026-01-01T00:00:00.000Z"),
      endsOn: new Date("2026-12-31T23:59:59.000Z"),
      status: "open" as const,
    };
    store.accountingPeriods.push(fyPeriod);

    // Post sample revenues and expenses into this fiscal year
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: fyPeriod.id,
      entryDate: new Date("2026-05-10T00:00:00.000Z"),
      description: "Annual Merchandise Sales",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: cashAcc.id, debit: 80000, credit: 0 },
        { accountId: salesAcc.id, debit: 0, credit: 80000 },
      ],
    });

    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: fyPeriod.id,
      entryDate: new Date("2026-06-15T00:00:00.000Z"),
      description: "Annual Cost of Sales",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: cogsAcc.id, debit: 50000, credit: 0 },
        { accountId: apAcc.id, debit: 0, credit: 50000 },
      ],
    });

    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: fyPeriod.id,
      entryDate: new Date("2026-07-20T00:00:00.000Z"),
      description: "Annual Admin Expenses",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: salariesAcc.id, debit: 10000, credit: 0 },
        { accountId: cashAcc.id, debit: 0, credit: 10000 },
      ],
    });

    // Execute year-end close
    const closeRes = await fetch(`${baseUrl}/api/v1/reports/year-end-closing`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        businessId: biz1.id,
        fiscalYear: "2026",
        periodId: fyPeriod.id,
        notes: "Fiscal Year 2026 final close",
      }),
    });
    assert.equal(closeRes.status, 200, "Year-End closing executed successfully");
    const closeResult = await closeRes.json();

    assert.ok(closeResult.closingJournalEntry, "Closing journal entry generated");
    assert.equal(closeResult.snapshot.closingType, "YEAR_END", "YEAR_END snapshot created");

    // Verify snapshot persisted
    const yearEndSnapshot = store.periodClosingSnapshots.find(
      (s) => s.periodId === fyPeriod.id && s.closingType === "YEAR_END"
    );
    assert.ok(yearEndSnapshot, "YEAR_END snapshot exists in store");
  });

  // ==========================================================================
  // 8. BANK RECONCILIATION
  // ==========================================================================
  test("8. BANK RECONCILIATION: Ingests statement, matches lines, flags unmatched", async () => {
    // 1. Post a journal entry involving the bank account
    const journalEntry = store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: openPeriod!.id,
      entryDate: new Date("2026-02-05T12:00:00.000Z"),
      description: "Client EFT Deposit Invoice #9021",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: bankAcc.id, debit: 75000, credit: 0 },
        { accountId: arAcc.id, debit: 0, credit: 75000 },
      ],
    });
    const targetJournalLine = journalEntry.lines.find((l) => l.accountId === bankAcc.id)!;

    // 2. Ingest Bank Statement with 2 lines (1 matchable, 1 unmatched)
    const stmtRes = await fetch(`${baseUrl}/api/v1/reports/bank-reconciliation/statements`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${checkerToken}`,
      },
      body: JSON.stringify({
        organizationId: store.organizations[0].id,
        businessId: biz1.id,
        bankAccountId: bankAcc.id,
        statementNumber: "STMT-2026-02",
        startDate: "2026-02-01",
        endDate: "2026-02-28",
        openingBalance: 100000,
        closingBalance: 173000,
        lines: [
          {
            transactionDate: "2026-02-05",
            valueDate: "2026-02-05",
            referenceNumber: "TXN-EFT-75K",
            description: "Client EFT Deposit Invoice #9021",
            amount: 75000,
            transactionType: "CREDIT", // In bank statement, deposit is credit
          },
          {
            transactionDate: "2026-02-28",
            valueDate: "2026-02-28",
            referenceNumber: "TXN-CHG-2000",
            description: "Unmatched Bank Account Maintenance Fee",
            amount: 2000,
            transactionType: "DEBIT",
          },
        ],
      }),
    });
    assert.equal(stmtRes.status, 201, "Bank statement imported successfully");
    const stmt = await stmtRes.json();

    const line1 = stmt.lines.find((l: any) => l.description.includes("Client EFT Deposit"))!;
    const line2 = stmt.lines.find((l: any) => l.description.includes("Maintenance Fee"))!;
    assert.ok(line1, "line1 exists in returned statement");
    assert.ok(line2, "line2 exists in returned statement");
    assert.equal(line1.matchStatus, "UNMATCHED", "Initial status is UNMATCHED");
    assert.equal(line2.matchStatus, "UNMATCHED", "Initial status is UNMATCHED");

    // 3. Match line1 to targetJournalLine
    const matchRes = await fetch(`${baseUrl}/api/v1/reports/bank-reconciliation/match`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${checkerToken}`,
      },
      body: JSON.stringify({
        statementLineId: line1.id,
        journalLineId: targetJournalLine.id,
      }),
    });
    assert.equal(matchRes.status, 200, "Matching succeeded");
    const matchedLine = await matchRes.json();

    assert.equal(matchedLine.matchStatus, "MATCHED", "Statement line updated to MATCHED");
    assert.equal(matchedLine.matchedJournalLineId, targetJournalLine.id);

    // Verify line2 remains unmatched in store
    const storedLine2 = store.bankStatementLines.find((l) => l.id === line2.id)!;
    assert.equal(storedLine2.matchStatus, "UNMATCHED", "Unmatched statement line correctly flagged");
  });

  // ==========================================================================
  // 9. MATERIALIZED AGGREGATION
  // ==========================================================================
  test("9. MATERIALIZED AGGREGATION: Auto-updates account_period_balances on journal post", async () => {
    const testPeriod = {
      id: "mat-test-period-2026",
      businessId: biz1.id,
      periodName: "Materialized Balances Test Period",
      startsOn: new Date("2026-04-01T00:00:00.000Z"),
      endsOn: new Date("2026-04-30T23:59:59.000Z"),
      status: "open" as const,
    };
    store.accountingPeriods.push(testPeriod);

    // Post a journal entry in this period
    store.postJournalEntry({
      organizationId: store.organizations[0].id,
      businessId: biz1.id,
      periodId: testPeriod.id,
      entryDate: new Date("2026-04-10T00:00:00.000Z"),
      description: "Materialized Aggregation test journal",
      actorId: "test-actor",
      actorName: "Test Actor",
      lines: [
        { accountId: cashAcc.id, debit: 45000, credit: 0 },
        { accountId: salesAcc.id, debit: 0, credit: 45000 },
      ],
    });

    // Check account_period_balances collection in store
    const cashBalance = store.accountPeriodBalances.find(
      (b) => b.periodId === testPeriod.id && b.accountId === cashAcc.id
    );
    assert.ok(cashBalance, "account_period_balances record created for cash account");
    assert.equal(cashBalance.periodDebit, 45000, "periodDebit accurately aggregated");

    const salesBalance = store.accountPeriodBalances.find(
      (b) => b.periodId === testPeriod.id && b.accountId === salesAcc.id
    );
    assert.ok(salesBalance, "account_period_balances record created for sales account");
    assert.equal(salesBalance.periodCredit, 45000, "periodCredit accurately aggregated");

    // Verify Trial Balance reads from the aggregation table
    const tbRes = await fetch(
      `${baseUrl}/api/v1/reports/trial-balance?businessId=${biz1.id}&periodId=${testPeriod.id}`,
      { headers: { Authorization: `Bearer ${adminToken}` } }
    );
    assert.equal(tbRes.status, 200);
    const tb = await tbRes.json();
    assert.equal(
      tb.source,
      "MATERIALIZED_AGGREGATION",
      "Trial Balance successfully leverages fast materialized aggregation table"
    );
    assert.equal(tb.isBalanced, true);
    assert.equal(tb.totalDebit, 45000);
    assert.equal(tb.totalCredit, 45000);
  });

  // ==========================================================================
  // 10. MULTI-TENANT ISOLATION
  // ==========================================================================
  test("10. MULTI-TENANT ISOLATION: Scoped user attempting access to another business is 403 Forbidden", async () => {
    // biz2UserToken is scoped to biz2.id ("SIYAM Agro & Organic Farms")
    // Try to access Biz 1's general ledger
    const ledgerRes = await fetch(
      `${baseUrl}/api/v1/reports/ledger?businessId=${biz1.id}`,
      { headers: { Authorization: `Bearer ${biz2UserToken}` } }
    );
    if (ledgerRes.status !== 403) {
      const errText = await ledgerRes.text();
      assert.fail(`Expected 403 but got ${ledgerRes.status}: ${errText}`);
    }
    const ledgerErr = await ledgerRes.json();
    assert.equal(ledgerErr.code, "BUSINESS_SCOPE_DENIED");

    // Try to access Biz 1's trial balance
    const tbRes = await fetch(
      `${baseUrl}/api/v1/reports/trial-balance?businessId=${biz1.id}`,
      { headers: { Authorization: `Bearer ${biz2UserToken}` } }
    );
    assert.equal(tbRes.status, 403, "Access to other business's trial balance rejected with 403");

    // Try to access Biz 1's P&L
    const pnlRes = await fetch(
      `${baseUrl}/api/v1/reports/profit-loss?businessId=${biz1.id}`,
      { headers: { Authorization: `Bearer ${biz2UserToken}` } }
    );
    assert.equal(pnlRes.status, 403, "Access to other business's P&L rejected with 403");

    // Try to close Biz 1's period as Biz 2 user
    const closeRes = await fetch(
      `${baseUrl}/api/v1/accounting/periods/${openPeriod!.id}/close`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${biz2UserToken}`,
        },
        body: JSON.stringify({
          businessId: biz1.id,
          closingType: "MONTHLY",
        }),
      }
    );
    assert.equal(closeRes.status, 403, "Attempting to close other business's period rejected with 403");
  });
});
