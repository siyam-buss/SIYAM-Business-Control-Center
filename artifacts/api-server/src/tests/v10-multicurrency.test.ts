import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import crypto from "node:crypto";
import app from "../app";
import { store } from "../data/store";
import { currencyManager } from "../data/currencyManager";

describe("V10 Wave 1 - Sub-module 5: Multi-Currency API & Business Logic Comprehensive Test Suite", () => {
  let server: http.Server;
  let baseUrl: string;

  let ownerToken: string;
  let accountantToken: string;
  let unauthorizedToken: string;

  const org1 = store.organizations[0];
  const biz1 = store.businesses[0];
  const branch1 = store.branches[0];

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

    // 1. Owner Token (Full wildcard permissions)
    const ownerRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "owner@siyamgroup.com",
        roleName: "Super Administrator",
        organizationId: org1.id,
        permissions: ["*"],
      }),
    });
    const ownerData = await ownerRes.json();
    ownerToken = ownerData.token;

    // 2. Accountant Token (accounting permissions)
    const accRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "accountant@siyamgroup.com",
        roleName: "Senior Accountant",
        organizationId: org1.id,
        businessId: biz1.id,
        permissions: ["accounting.view", "accounting.create", "accounting.post"],
      }),
    });
    const accData = await accRes.json();
    accountantToken = accData.token;

    // 3. Unauthorized User Token (no accounting permissions)
    const unauthRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "guest@siyamgroup.com",
        roleName: "Guest Viewer",
        organizationId: org1.id,
        permissions: ["inventory.view"],
      }),
    });
    const unauthData = await unauthRes.json();
    unauthorizedToken = unauthData.token;

    // Ensure GL Accounts 7200 (Forex Gain/Loss), 1100 (AR), and 1000 (Cash/Bank) exist for biz1
    if (!store.accounts.some((a) => a.businessId === biz1.id && a.code === "7200")) {
      store.accounts.push({
        id: crypto.randomUUID(),
        organizationId: org1.id,
        businessId: biz1.id,
        code: "7200",
        name: "Foreign Exchange Gain / Loss",
        accountType: "OTHER_INCOME" as any,
        normalBalance: "CREDIT",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);
    }

    // Ensure an open accounting period exists for biz1
    let openPeriod = store.accountingPeriods.find((p) => p.businessId === biz1.id && p.status === "open");
    if (!openPeriod) {
      openPeriod = {
        id: "period-fy2026-q1",
        organizationId: org1.id,
        businessId: biz1.id,
        periodName: "FY2026-Q1",
        periodType: "QUARTERLY",
        fiscalYear: 2026,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2026-03-31"),
        status: "open",
        closedAt: null,
        closedBy: null,
        closingNotes: null,
      } as any;
      store.accountingPeriods.push(openPeriod!);
    }
  });

  after(() => {
    if (server) {
      server.close();
    }
  });

  // ==========================================================================
  // SECTION 1: CURRENCY DIRECTORY API
  // ==========================================================================
  describe("1. Currency Directory Endpoints", () => {
    test("1.1 GET /currencies lists baseline system currencies with BDT as base", async () => {
      const res = await fetch(`${baseUrl}/api/v1/currencies`);
      assert.equal(res.status, 200);
      const list = await res.json();
      assert.ok(Array.isArray(list));
      assert.ok(list.length >= 3);

      const bdt = list.find((c: any) => c.code === "BDT");
      assert.ok(bdt, "BDT must exist");
      assert.equal(bdt.isBase, true);
      assert.equal(bdt.symbol, "৳");

      const usd = list.find((c: any) => c.code === "USD");
      assert.ok(usd, "USD must exist");
      assert.equal(usd.isBase, false);
      assert.equal(usd.symbol, "$");
    });

    test("1.2 POST /currencies creates new supported currency with ISO numeric code & minor unit", async () => {
      const res = await fetch(`${baseUrl}/api/v1/currencies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          code: "JPY",
          name: "Japanese Yen",
          minorUnit: 0,
          symbol: "¥",
          isoNumericCode: "392",
          exchangeRateRounding: 4,
          displayFormat: "symbol_prefix",
          isOperatingCurrency: true,
        }),
      });
      assert.equal(res.status, 201);
      const created = await res.json();
      assert.equal(created.code, "JPY");
      assert.equal(created.minorUnit, 0);
      assert.equal(created.isoNumericCode, "392");

      // Verify in list
      const getRes = await fetch(`${baseUrl}/api/v1/currencies`);
      const list = await getRes.json();
      assert.ok(list.some((c: any) => c.code === "JPY"));
    });

    test("1.3 POST /currencies rejects duplicate currency code with 409 Conflict", async () => {
      const res = await fetch(`${baseUrl}/api/v1/currencies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          code: "USD",
          name: "United States Dollar Duplicate",
        }),
      });
      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.code, "CONFLICT");
    });

    test("1.4 POST /currencies rejects missing or invalid ISO code with 400 Bad Request", async () => {
      const res = await fetch(`${baseUrl}/api/v1/currencies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          code: "US", // Invalid 2-letter code
          name: "Invalid",
        }),
      });
      assert.equal(res.status, 400);
    });
  });

  // ==========================================================================
  // SECTION 2: EXCHANGE RATE MANAGEMENT API
  // ==========================================================================
  describe("2. Exchange Rate Management Endpoints", () => {
    test("2.1 POST /exchange-rates records a spot exchange rate and calculates inverse rate", async () => {
      const res = await fetch(`${baseUrl}/api/v1/exchange-rates`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          organizationId: org1.id,
          businessId: biz1.id,
          fromCurrency: "USD",
          toCurrency: "BDT",
          rate: 122.5,
          source: "CENTRAL_BANK",
          sourceReference: "Central Bank Bulletin Ref 2026-01",
          status: "ACTIVE",
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.fromCurrency, "USD");
      assert.equal(data.toCurrency, "BDT");
      assert.equal(data.rate, 122.5);
      assert.ok(data.inverseRate > 0.008 && data.inverseRate < 0.0082);
    });

    test("2.2 GET /exchange-rates/latest returns current latest rate for USD/BDT", async () => {
      const res = await fetch(`${baseUrl}/api/v1/exchange-rates/latest?from=USD&to=BDT&organizationId=${org1.id}`);
      assert.equal(res.status, 200);
      const rate = await res.json();
      assert.equal(rate.pair, "USD/BDT");
      assert.equal(rate.rate, 122.5);
      assert.equal(rate.isInverse, false);
    });

    test("2.3 GET /currencies/exchange-rates/latest supports pair query syntax ?pair=USD/BDT", async () => {
      const res = await fetch(`${baseUrl}/api/v1/currencies/exchange-rates/latest?pair=USD/BDT&organizationId=${org1.id}`);
      assert.equal(res.status, 200);
      const rate = await res.json();
      assert.equal(rate.fromCurrency, "USD");
      assert.equal(rate.toCurrency, "BDT");
      assert.equal(rate.rate, 122.5);
    });

    test("2.4 GET /exchange-rates/latest resolves Inverse Rate (BDT/USD)", async () => {
      const res = await fetch(`${baseUrl}/api/v1/exchange-rates/latest?from=BDT&to=USD&organizationId=${org1.id}`);
      assert.equal(res.status, 200);
      const inv = await res.json();
      assert.equal(inv.fromCurrency, "BDT");
      assert.equal(inv.toCurrency, "USD");
      assert.equal(inv.isInverse, true);
      assert.ok(inv.rate > 0.008 && inv.rate < 0.0082);
    });

    test("2.5 GET /exchange-rates/latest calculates Cross-Rate between non-base currencies (USD/EUR via BDT)", async () => {
      // Seed EUR/BDT at 132.25
      await fetch(`${baseUrl}/api/v1/exchange-rates`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          organizationId: org1.id,
          businessId: biz1.id,
          fromCurrency: "EUR",
          toCurrency: "BDT",
          rate: 132.25,
          source: "CENTRAL_BANK",
        }),
      });

      // Query USD/EUR (Neither is base currency BDT)
      const res = await fetch(`${baseUrl}/api/v1/exchange-rates/latest?from=USD&to=EUR&organizationId=${org1.id}`);
      assert.equal(res.status, 200);
      const cross = await res.json();
      assert.equal(cross.pair, "USD/EUR");
      // 122.5 / 132.25 = ~0.926276
      const expected = Number((122.5 / 132.25).toFixed(4));
      const actual = Number(cross.rate.toFixed(4));
      assert.equal(actual, expected);
    });

    test("2.6 GET /exchange-rates/latest returns 404 for unrecognized currency pair", async () => {
      const res = await fetch(`${baseUrl}/api/v1/exchange-rates/latest?from=XYZ&to=BDT&organizationId=${org1.id}`);
      assert.equal(res.status, 404);
      const data = await res.json();
      assert.equal(data.code, "RATE_NOT_FOUND");
    });
  });

  // ==========================================================================
  // SECTION 3: CURRENCY CONVERSION ENGINE
  // ==========================================================================
  describe("3. Currency Conversion Engine (Preview & Audit Logging)", () => {
    test("3.1 POST /forex/convert previews conversion of foreign amount to functional base currency", async () => {
      const res = await fetch(`${baseUrl}/api/v1/forex/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromCurrency: "USD",
          toCurrency: "BDT",
          amount: 5000,
          organizationId: org1.id,
        }),
      });
      assert.equal(res.status, 200);
      const preview = await res.json();
      assert.equal(preview.fromCurrency, "USD");
      assert.equal(preview.toCurrency, "BDT");
      assert.equal(preview.fromAmount, 5000);
      assert.equal(preview.exchangeRate, 122.5);
      // 5,000 * 122.5 = 612,500
      assert.equal(preview.convertedAmount, 612500);
    });

    test("3.2 POST /forex/convert respects target currency minor units (e.g. JPY zero decimals)", async () => {
      // 1 JPY = ~0.80 BDT => 10,000 BDT to JPY
      await fetch(`${baseUrl}/api/v1/exchange-rates`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          organizationId: org1.id,
          businessId: biz1.id,
          fromCurrency: "JPY",
          toCurrency: "BDT",
          rate: 0.8125,
          source: "CENTRAL_BANK",
        }),
      });

      const res = await fetch(`${baseUrl}/api/v1/forex/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromCurrency: "BDT",
          toCurrency: "JPY",
          amount: 5000,
          organizationId: org1.id,
        }),
      });
      assert.equal(res.status, 200);
      const conv = await res.json();
      assert.equal(conv.toCurrency, "JPY");
      // JPY minor unit is 0: must not have decimal fraction
      assert.equal(conv.convertedAmount, Math.round(conv.convertedAmount));
    });

    test("3.3 POST /forex/conversions records persistent conversion audit trail", async () => {
      const res = await fetch(`${baseUrl}/api/v1/forex/conversions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          organizationId: org1.id,
          businessId: biz1.id,
          branchId: branch1.id,
          sourceEntityType: "SALES_INVOICE",
          sourceEntityId: "INV-EXP-TEST-001",
          fromCurrency: "USD",
          toCurrency: "BDT",
          fromAmount: 10000,
          conversionPurpose: "Export invoice currency conversion audit",
        }),
      });
      assert.equal(res.status, 201);
      const audit = await res.json();
      assert.ok(audit.id);
      assert.equal(audit.sourceEntityType, "SALES_INVOICE");
      assert.equal(audit.sourceEntityId, "INV-EXP-TEST-001");
      assert.equal(audit.fromAmount, 10000);
      assert.equal(audit.convertedAmount, 1225000);
    });

    test("3.4 GET /forex/conversions lists conversion audit logs filtered by sourceEntityType", async () => {
      const res = await fetch(
        `${baseUrl}/api/v1/forex/conversions?sourceEntityType=SALES_INVOICE&organizationId=${org1.id}`,
        {
          headers: { Authorization: `Bearer ${accountantToken}` },
        }
      );
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.ok(Array.isArray(data.items));
      assert.ok(data.items.some((i: any) => i.sourceEntityId === "INV-EXP-TEST-001"));
    });
  });

  // ==========================================================================
  // SECTION 4: MULTI-CURRENCY DOUBLE-ENTRY JOURNAL INTEGRATION
  // ==========================================================================
  describe("4. Multi-Currency Double-Entry Journal Integration", () => {
    test("4.1 CurrencyManager posts balanced double-entry in foreign and base currencies", () => {
      const cashAcc = store.resolveAccount(biz1.id, null, "1000");
      const salesAcc = store.resolveAccount(biz1.id, null, "4100");
      const openPeriod = store.accountingPeriods.find((p) => p.businessId === biz1.id && p.status === "open")!;

      const journal = currencyManager.postMultiCurrencyJournalEntry({
        organizationId: org1.id,
        businessId: biz1.id,
        branchId: branch1.id,
        entryDate: new Date(),
        periodId: openPeriod.id,
        description: "Export sale foreign currency transaction",
        currency: "USD",
        exchangeRate: 122.5,
        lines: [
          {
            accountId: cashAcc.id,
            debit: 2000, // $2,000 USD
            credit: 0,
            description: "Cash received in USD",
          },
          {
            accountId: salesAcc.id,
            debit: 0,
            credit: 2000, // $2,000 USD
            description: "Export sales revenue in USD",
          },
        ],
        actorId: "actor-test-01",
        actorName: "Test Accountant",
      });

      assert.ok(journal.id);
      assert.equal(journal.currency, "BDT");
      // Functional base currency amount = 2,000 * 122.5 = 245,000 BDT
      assert.equal(journal.baseAmount, 245000);
      assert.equal(journal.exchangeRate, 122.5);

      // Verify lines in general ledger
      const lines = journal.lines || [];
      assert.equal(lines.length, 2);
      assert.equal(lines[0].debit, 245000);
      assert.equal(lines[1].credit, 245000);
    });

    test("4.2 Rejects unbalanced multi-currency transaction with double-entry violation", () => {
      const cashAcc = store.resolveAccount(biz1.id, null, "1000");
      const salesAcc = store.resolveAccount(biz1.id, null, "4100");
      const openPeriod = store.accountingPeriods.find((p) => p.businessId === biz1.id && p.status === "open")!;

      assert.throws(() => {
        currencyManager.postMultiCurrencyJournalEntry({
          organizationId: org1.id,
          businessId: biz1.id,
          branchId: branch1.id,
          entryDate: new Date(),
          periodId: openPeriod.id,
          description: "Unbalanced USD journal",
          currency: "USD",
          exchangeRate: 122.5,
          lines: [
            { accountId: cashAcc.id, debit: 2000, credit: 0 },
            { accountId: salesAcc.id, debit: 0, credit: 1500 }, // Mismatch: 2000 vs 1500
          ],
          actorId: "actor-test-01",
          actorName: "Test Accountant",
        });
      }, /Multi-Currency Double-Entry violation/);
    });
  });

  // ==========================================================================
  // SECTION 5: REALIZED FOREX GAIN / LOSS ON SETTLEMENT
  // ==========================================================================
  describe("5. Realized Forex Gain/Loss Settlement Recognition", () => {
    test("5.1 POST /forex/settlement-gain-loss recognizes REALIZED GAIN when exchange rate increases", async () => {
      // Booked at 120.00 BDT/USD, Settled at 122.50 BDT/USD ($5,000 foreign invoice)
      // Gain = 5,000 * (122.50 - 120.00) = +৳12,500 BDT
      const res = await fetch(`${baseUrl}/api/v1/forex/settlement-gain-loss`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          organizationId: org1.id,
          businessId: biz1.id,
          branchId: branch1.id,
          invoiceId: "INV-EXP-GAIN-001",
          foreignCurrency: "USD",
          foreignAmount: 5000,
          bookingExchangeRate: 120.0,
          settlementExchangeRate: 122.5,
          notes: "Export settlement realized forex gain",
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.ok(data.entry);
      assert.equal(data.entry.gainLossType, "REALIZED");
      assert.equal(data.entry.baseBookedAmount, 600000);
      assert.equal(data.entry.baseSettledAmount, 612500);
      assert.equal(data.entry.gainLossBaseAmount, 12500);
      assert.ok(data.journalEntryId);

      // Verify the posted journal entry credits Account 7200 for 12,500
      const journal = store.journalEntries.find((j) => j.id === data.journalEntryId);
      assert.ok(journal);
      const forexAcc = store.resolveAccount(biz1.id, null, "7200");
      const glLines = journal.lines || [];
      const forexCreditLine = glLines.find((l) => l.accountId === forexAcc.id);
      assert.ok(forexCreditLine);
      assert.equal(forexCreditLine.credit, 12500);
    });

    test("5.2 POST /forex/settlement-gain-loss recognizes REALIZED LOSS when exchange rate drops", async () => {
      // Booked at 122.00 BDT/USD, Settled at 119.00 BDT/USD ($4,000 foreign invoice)
      // Loss = 4,000 * (119.00 - 122.00) = -৳12,000 BDT
      const res = await fetch(`${baseUrl}/api/v1/forex/settlement-gain-loss`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          organizationId: org1.id,
          businessId: biz1.id,
          branchId: branch1.id,
          invoiceId: "INV-EXP-LOSS-001",
          foreignCurrency: "USD",
          foreignAmount: 4000,
          bookingExchangeRate: 122.0,
          settlementExchangeRate: 119.0,
          notes: "Export settlement realized forex loss",
        }),
      });
      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.entry.gainLossType, "REALIZED");
      assert.equal(data.entry.gainLossBaseAmount, -12000);

      // Verify GL debits Account 7200 for 12,000
      const forexAcc = store.resolveAccount(biz1.id, null, "7200");
      const journal = store.journalEntries.find((j) => j.id === data.journalEntryId);
      assert.ok(journal);
      const glLines = journal.lines || [];
      const forexDebitLine = glLines.find((l) => l.accountId === forexAcc.id);
      assert.ok(forexDebitLine);
      assert.equal(forexDebitLine.debit, 12000);
    });
  });

  // ==========================================================================
  // SECTION 6: PERIOD-END BALANCE SHEET REVALUATION ENGINE
  // ==========================================================================
  describe("6. Period-End Balance Sheet Revaluation Engine", () => {
    test("6.1 POST /forex/revaluation triggers revaluation of open foreign AR with auto-reversing entries", async () => {
      const openPeriod = store.accountingPeriods.find((p) => p.businessId === biz1.id && p.status === "open")!;
      // Seed an open foreign currency sales invoice in store: $10,000 USD booked @ 120.00 BDT/USD
      const foreignInvId = crypto.randomUUID();
      store.salesInvoices.push({
        id: foreignInvId,
        organizationId: org1.id,
        businessId: biz1.id,
        branchId: branch1.id,
        warehouseId: "wh-test-01",
        invoiceNumber: "INV-USD-REVAL-01",
        invoiceType: "CREDIT_SALE",
        status: "APPROVED",
        invoiceDate: new Date("2026-02-15"),
        dueDate: new Date("2026-04-15"),
        periodId: openPeriod.id,
        currency: "USD",
        subtotalAmount: 10000,
        discountAmount: 0,
        taxAmount: 0,
        totalAmount: 10000,
        paidAmount: 0,
        balanceAmount: 10000, // Open $10,000 USD
        totalCogsAmount: 800000,
        isImmutable: false,
        overrideCreditLimit: false,
        createdAt: new Date("2026-02-15"),
        updatedAt: new Date("2026-02-15"),
        exchangeRate: 120.0,
      } as any);

      // Trigger revaluation as of now (Current spot rate USD/BDT is 122.50)
      // Original Base: $10,000 * 120.00 = ৳1,200,000
      // Revalued Base: $10,000 * 122.50 = ৳1,225,000
      // Net Unrealized Gain = +৳25,000
      const res = await fetch(`${baseUrl}/api/v1/forex/revaluation`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          organizationId: org1.id,
          businessId: biz1.id,
          periodId: openPeriod.id,
          cutoffDate: new Date().toISOString(),
          autoPost: true,
          notes: "Foreign receivables balance sheet revaluation",
        }),
      });
      assert.equal(res.status, 201);
      const reval = await res.json();
      assert.ok(reval.id);
      assert.equal(reval.status, "POSTED");
      assert.ok(reval.totalAccountsRevalued >= 1);
      assert.equal(reval.netUnrealizedGainLossBase, 25000);
      assert.ok(reval.journalEntryId, "Period-end adjusting journal must be created");
      assert.ok(reval.reversalJournalEntryId, "Day-1 reversal journal must be created");

      // Verify adjusting journal in GL
      const adjJournal = store.journalEntries.find((j) => j.id === reval.journalEntryId);
      assert.ok(adjJournal);
      const revJournal = store.journalEntries.find((j) => j.id === reval.reversalJournalEntryId);
      assert.ok(revJournal);

      // Verify GET /forex/revaluation/:id returns revaluation details
      const detailRes = await fetch(`${baseUrl}/api/v1/forex/revaluation/${reval.id}`, {
        headers: { Authorization: `Bearer ${accountantToken}` },
      });
      assert.equal(detailRes.status, 200);
      const detailData = await detailRes.json();
      assert.equal(detailData.id, reval.id);
      assert.ok(detailData.details.length >= 1);
      assert.equal(detailData.details[0].unrealizedGainLossBase, 25000);
    });

    test("6.2 GET /forex/revaluations lists historical revaluations for the business", async () => {
      const res = await fetch(`${baseUrl}/api/v1/forex/revaluations?businessId=${biz1.id}`, {
        headers: { Authorization: `Bearer ${accountantToken}` },
      });
      assert.equal(res.status, 200);
      const list = await res.json();
      assert.ok(Array.isArray(list.items));
      assert.ok(list.totalCount >= 1);
    });
  });

  // ==========================================================================
  // SECTION 7: FOREX GAIN / LOSS REPORTING
  // ==========================================================================
  describe("7. Forex Gain / Loss Reporting", () => {
    test("7.1 GET /forex/gain-loss aggregates Realized, Unrealized, and Total Net Forex Gain/Loss", async () => {
      const res = await fetch(`${baseUrl}/api/v1/forex/gain-loss?businessId=${biz1.id}`, {
        headers: { Authorization: `Bearer ${accountantToken}` },
      });
      assert.equal(res.status, 200);
      const report = await res.json();
      assert.equal(report.baseCurrency, "BDT");
      // Realized: +12,500 (gain) - 12,000 (loss) = +500 net realized
      assert.equal(report.netRealizedGainLoss, 500);
      // Unrealized: +25,000 from revaluation
      assert.equal(report.netUnrealizedGainLoss, 25000);
      // Total Net: 500 + 25,000 = 25,500
      assert.equal(report.totalNetForexGainLoss, 25500);
      assert.ok(report.entries.length >= 3);
    });

    test("7.2 GET /forex/gain-loss filters by gainLossType=REALIZED", async () => {
      const res = await fetch(`${baseUrl}/api/v1/forex/gain-loss?businessId=${biz1.id}&gainLossType=REALIZED`, {
        headers: { Authorization: `Bearer ${accountantToken}` },
      });
      assert.equal(res.status, 200);
      const report = await res.json();
      assert.ok(report.entries.every((e: any) => e.gainLossType === "REALIZED"));
    });
  });

  // ==========================================================================
  // SECTION 8: MULTI-TENANT RBAC & SECURITY SCOPING
  // ==========================================================================
  describe("8. Multi-Tenant RBAC & Security Scoping", () => {
    test("8.1 User lacking accounting.view permission is blocked with 403 Forbidden", async () => {
      const res = await fetch(`${baseUrl}/api/v1/forex/gain-loss?businessId=${biz1.id}`, {
        headers: { Authorization: `Bearer ${unauthorizedToken}` },
      });
      assert.equal(res.status, 403);
    });

    test("8.2 Unauthenticated request without token is blocked with 401 Unauthorized", async () => {
      const res = await fetch(`${baseUrl}/api/v1/forex/gain-loss?businessId=${biz1.id}`);
      assert.equal(res.status, 401);
    });
  });
});
