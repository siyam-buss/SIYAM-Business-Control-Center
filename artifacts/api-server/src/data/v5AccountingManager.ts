import crypto from "crypto";
import { store, JournalEntryRecord, JournalLineRecord } from "./store";
import {
  PeriodClosingType,
  PeriodClosingStatus,
  BankStatementStatus,
  BankReconciliationStatus,
  AccountPeriodBalanceRecord,
  PeriodClosingSnapshotRecord,
  BankStatementRecord,
  BankStatementLineRecord,
  BankReconciliationRecord,
  GeneralLedgerReport,
  TrialBalanceReport,
  TrialBalanceItem,
  ProfitLossReport,
  BalanceSheetReport,
  CashFlowReport,
} from "./v5AccountingTypes";

export class V5EnterpriseAccountingManager {
  public accountPeriodBalances: Map<string, AccountPeriodBalanceRecord> = new Map();
  public periodClosingSnapshots: PeriodClosingSnapshotRecord[] = [];
  public bankStatements: BankStatementRecord[] = [];
  public bankStatementLines: BankStatementLineRecord[] = [];
  public bankReconciliations: BankReconciliationRecord[] = [];

  private balanceKey(businessId: string, periodId: string, accountId: string): string {
    return `${businessId}:${periodId}:${accountId}`;
  }

  // ============================================================================
  // 1. MATERIALIZED AGGREGATION ENGINE (account_period_balances)
  // ============================================================================

  /**
   * Incrementally updates account_period_balances when a journal entry posts
   */
  public updateBalancesForJournalEntry(entry: JournalEntryRecord): void {
    if (entry.status !== "POSTED") return;

    for (const line of entry.lines) {
      const key = this.balanceKey(entry.businessId, entry.periodId, line.accountId);
      const acc = store.accounts.find((a) => a.id === line.accountId);
      if (!acc) continue;

      let bal = this.accountPeriodBalances.get(key);
      if (!bal) {
        bal = {
          id: crypto.randomUUID(),
          organizationId: entry.organizationId,
          businessId: entry.businessId,
          periodId: entry.periodId,
          accountId: line.accountId,
          accountCode: acc.code,
          accountName: acc.name,
          accountType: acc.accountType,
          normalBalance: acc.normalBalance as "DEBIT" | "CREDIT",
          openingDebit: 0,
          openingCredit: 0,
          periodDebit: 0,
          periodCredit: 0,
          closingDebit: 0,
          closingCredit: 0,
          netBalance: 0,
          lastCalculatedAt: new Date(),
        };
        this.accountPeriodBalances.set(key, bal);
      }

      bal.periodDebit = Number((bal.periodDebit + line.debit).toFixed(4));
      bal.periodCredit = Number((bal.periodCredit + line.credit).toFixed(4));
      bal.closingDebit = Number((bal.openingDebit + bal.periodDebit).toFixed(4));
      bal.closingCredit = Number((bal.openingCredit + bal.periodCredit).toFixed(4));

      if (bal.normalBalance === "DEBIT") {
        bal.netBalance = Number((bal.closingDebit - bal.closingCredit).toFixed(4));
      } else {
        bal.netBalance = Number((bal.closingCredit - bal.closingDebit).toFixed(4));
      }
      bal.lastCalculatedAt = new Date();
    }
  }

  /**
   * Rebuilds materialized balances for a business/period from raw posted journal lines
   */
  public rebuildPeriodBalances(businessId: string, periodId?: string): void {
    const entries = store.journalEntries.filter(
      (j) => j.businessId === businessId && j.status === "POSTED" && (!periodId || j.periodId === periodId)
    );

    // Clear matching keys first
    for (const [k, v] of this.accountPeriodBalances.entries()) {
      if (v.businessId === businessId && (!periodId || v.periodId === periodId)) {
        this.accountPeriodBalances.delete(k);
      }
    }

    for (const e of entries) {
      this.updateBalancesForJournalEntry(e);
    }
  }

  // ============================================================================
  // 2. GENERAL LEDGER
  // ============================================================================

  public getGeneralLedger(params: {
    businessId: string;
    accountId?: string;
    periodId?: string;
    fromDate?: Date;
    toDate?: Date;
    page?: number;
    limit?: number;
  }): GeneralLedgerReport {
    const page = Math.max(1, params.page || 1);
    const limit = Math.max(1, Math.min(100, params.limit || 20));

    let entries = store.journalEntries.filter(
      (j) => j.businessId === params.businessId && j.status === "POSTED"
    );

    if (params.periodId) {
      entries = entries.filter((j) => j.periodId === params.periodId);
    }
    if (params.fromDate) {
      entries = entries.filter((j) => new Date(j.entryDate) >= params.fromDate!);
    }
    if (params.toDate) {
      entries = entries.filter((j) => new Date(j.entryDate) <= params.toDate!);
    }

    entries.sort((a, b) => new Date(a.entryDate).getTime() - new Date(b.entryDate).getTime());

    let targetAccount = params.accountId ? store.accounts.find((a) => a.id === params.accountId) : undefined;

    const allLines: {
      journalEntryId: string;
      entryNumber: string;
      entryDate: Date;
      periodId: string;
      description: string;
      accountId: string;
      accountCode: string;
      accountName: string;
      branchId?: string | null;
      debit: number;
      credit: number;
    }[] = [];

    for (const e of entries) {
      for (const line of e.lines) {
        if (!params.accountId || line.accountId === params.accountId) {
          allLines.push({
            journalEntryId: e.id,
            entryNumber: e.entryNumber,
            entryDate: e.entryDate,
            periodId: e.periodId,
            description: line.description || e.description,
            accountId: line.accountId,
            accountCode: line.accountCode,
            accountName: line.accountName,
            branchId: line.branchId,
            debit: line.debit,
            credit: line.credit,
          });
        }
      }
    }

    let running = 0;
    const normalBalance = targetAccount?.normalBalance ?? "DEBIT";

    const computedLines = allLines.map((l) => {
      if (normalBalance === "DEBIT") {
        running += l.debit - l.credit;
      } else {
        running += l.credit - l.debit;
      }
      return {
        ...l,
        runningBalance: Number(running.toFixed(4)),
      };
    });

    const totalDebit = Number(allLines.reduce((sum, l) => sum + l.debit, 0).toFixed(4));
    const totalCredit = Number(allLines.reduce((sum, l) => sum + l.credit, 0).toFixed(4));
    const totalItems = computedLines.length;
    const totalPages = Math.ceil(totalItems / limit) || 1;
    const offset = (page - 1) * limit;
    const paginatedLines = computedLines.slice(offset, offset + limit);

    return {
      businessId: params.businessId,
      accountId: targetAccount?.id,
      accountCode: targetAccount?.code,
      accountName: targetAccount?.name,
      periodId: params.periodId,
      fromDate: params.fromDate,
      toDate: params.toDate,
      openingBalance: 0,
      totalDebit,
      totalCredit,
      closingBalance: running,
      lines: paginatedLines,
      pagination: {
        totalItems,
        page,
        limit,
        totalPages,
      },
    };
  }

  // ============================================================================
  // 3. TRIAL BALANCE
  // ============================================================================

  public getTrialBalance(params: {
    businessId: string;
    periodId?: string;
    asOfDate?: Date;
    includeZeroBalances?: boolean;
  }): TrialBalanceReport {
    const asOfDate = params.asOfDate || new Date();

    // Query all posted entries up to asOfDate
    const entries = store.journalEntries.filter((j) => {
      if (j.businessId !== params.businessId || j.status !== "POSTED") return false;
      if (params.periodId && j.periodId !== params.periodId) return false;
      return new Date(j.entryDate) <= asOfDate;
    });

    const bizAccounts = store.accounts.filter((a) => a.businessId === params.businessId);

    const accountMap = new Map<
      string,
      {
        account: typeof bizAccounts[0];
        periodDebit: number;
        periodCredit: number;
      }
    >();

    for (const acc of bizAccounts) {
      accountMap.set(acc.id, {
        account: acc,
        periodDebit: 0,
        periodCredit: 0,
      });
    }

    // Materialized Aggregation optimization: read directly from account_period_balances if periodId is provided without custom asOfDate
    const periodBalances = params.periodId
      ? Array.from(this.accountPeriodBalances.values()).filter(
          (b) => b.businessId === params.businessId && b.periodId === params.periodId
        )
      : [];

    const useMaterialized = periodBalances.length > 0 && !params.asOfDate;

    if (useMaterialized) {
      for (const pb of periodBalances) {
        const item = accountMap.get(pb.accountId);
        if (item) {
          item.periodDebit += pb.periodDebit;
          item.periodCredit += pb.periodCredit;
        }
      }
    } else {
      for (const e of entries) {
        for (const line of e.lines) {
          const item = accountMap.get(line.accountId);
          if (item) {
            item.periodDebit += line.debit;
            item.periodCredit += line.credit;
          }
        }
      }
    }

    let totalDebit = 0;
    let totalCredit = 0;
    const items: TrialBalanceItem[] = [];

    for (const [, item] of accountMap.entries()) {
      const d = Number(item.periodDebit.toFixed(4));
      const c = Number(item.periodCredit.toFixed(4));

      if (!params.includeZeroBalances && d === 0 && c === 0) {
        continue;
      }

      totalDebit += d;
      totalCredit += c;

      const normal = item.account.normalBalance as "DEBIT" | "CREDIT";
      const net = normal === "DEBIT" ? d - c : c - d;

      items.push({
        accountId: item.account.id,
        accountCode: item.account.code,
        accountName: item.account.name,
        accountType: item.account.accountType,
        normalBalance: normal,
        openingBalance: 0,
        periodDebit: d,
        periodCredit: c,
        closingDebit: d,
        closingCredit: c,
        netBalance: Number(net.toFixed(4)),
      });
    }

    items.sort((a, b) => a.accountCode.localeCompare(b.accountCode));

    totalDebit = Number(totalDebit.toFixed(4));
    totalCredit = Number(totalCredit.toFixed(4));
    const difference = Number(Math.abs(totalDebit - totalCredit).toFixed(4));
    const isBalanced = difference <= 0.0001;

    return {
      businessId: params.businessId,
      periodId: params.periodId,
      asOfDate,
      totalDebit,
      totalCredit,
      isBalanced,
      difference,
      items,
      source: useMaterialized ? "MATERIALIZED_AGGREGATION" : "TRANSACTION_LEDGER",
    };
  }

  // ============================================================================
  // 4. PROFIT & LOSS STATEMENT (Revenue - COGS - Expenses)
  // ============================================================================

  public getProfitAndLoss(params: {
    businessId: string;
    periodId?: string;
    fromDate?: Date;
    toDate?: Date;
  }): ProfitLossReport {
    const fromDate = params.fromDate || new Date("2000-01-01T00:00:00.000Z");
    const toDate = params.toDate || new Date("2099-12-31T23:59:59.999Z");

    const entries = store.journalEntries.filter((j) => {
      if (j.businessId !== params.businessId || j.status !== "POSTED") return false;
      if (params.periodId && j.periodId !== params.periodId) return false;
      const d = new Date(j.entryDate);
      return d >= fromDate && d <= toDate;
    });

    const revenueMap = new Map<string, { accountId: string; code: string; name: string; amount: number }>();
    const cogsMap = new Map<string, { accountId: string; code: string; name: string; amount: number }>();
    const expenseMap = new Map<string, { accountId: string; code: string; name: string; amount: number }>();

    for (const e of entries) {
      for (const line of e.lines) {
        const acc = store.accounts.find((a) => a.id === line.accountId);
        if (!acc) continue;

        const type = acc.accountType.toUpperCase();
        const code = acc.code;

        // Revenue: Type REVENUE or 4xxx
        if (type === "REVENUE" || code.startsWith("4")) {
          const cur = revenueMap.get(acc.id) || { accountId: acc.id, code: acc.code, name: acc.name, amount: 0 };
          // Normal balance credit: Credit increases revenue, Debit reduces
          cur.amount += line.credit - line.debit;
          revenueMap.set(acc.id, cur);
        } else if (type === "COGS" || code.startsWith("50") || code === "5000") {
          // COGS: Debit increases COGS, Credit reduces
          const cur = cogsMap.get(acc.id) || { accountId: acc.id, code: acc.code, name: acc.name, amount: 0 };
          cur.amount += line.debit - line.credit;
          cogsMap.set(acc.id, cur);
        } else if (type === "EXPENSE" || code.startsWith("5") || code.startsWith("6")) {
          // Operating Expenses: Debit increases expense, Credit reduces
          const cur = expenseMap.get(acc.id) || { accountId: acc.id, code: acc.code, name: acc.name, amount: 0 };
          cur.amount += line.debit - line.credit;
          expenseMap.set(acc.id, cur);
        }
      }
    }

    const revenueItems = Array.from(revenueMap.values())
      .map((i) => ({ ...i, amount: Number(i.amount.toFixed(4)) }))
      .filter((i) => i.amount !== 0);
    const cogsItems = Array.from(cogsMap.values())
      .map((i) => ({ ...i, amount: Number(i.amount.toFixed(4)) }))
      .filter((i) => i.amount !== 0);
    const expenseItems = Array.from(expenseMap.values())
      .map((i) => ({ ...i, amount: Number(i.amount.toFixed(4)) }))
      .filter((i) => i.amount !== 0);

    const totalRevenue = Number(revenueItems.reduce((sum, i) => sum + i.amount, 0).toFixed(4));
    const totalCogs = Number(cogsItems.reduce((sum, i) => sum + i.amount, 0).toFixed(4));
    const grossProfit = Number((totalRevenue - totalCogs).toFixed(4));
    const grossMarginPercentage = totalRevenue > 0 ? Number(((grossProfit / totalRevenue) * 100).toFixed(2)) : 0;

    const totalExpense = Number(expenseItems.reduce((sum, i) => sum + i.amount, 0).toFixed(4));
    const operatingIncome = Number((grossProfit - totalExpense).toFixed(4));
    const netProfitLoss = operatingIncome;

    return {
      businessId: params.businessId,
      periodId: params.periodId,
      fromDate,
      toDate,
      revenue: { items: revenueItems, total: totalRevenue },
      costOfGoodsSold: { items: cogsItems, total: totalCogs },
      grossProfit,
      grossMarginPercentage,
      operatingExpenses: { items: expenseItems, total: totalExpense },
      operatingIncome,
      netProfitLoss,
    };
  }

  // ============================================================================
  // 5. BALANCE SHEET (Assets = Liabilities + Equity)
  // ============================================================================

  public getBalanceSheet(params: {
    businessId: string;
    asOfDate?: Date;
  }): BalanceSheetReport {
    const asOfDate = params.asOfDate || new Date();

    const entries = store.journalEntries.filter((j) => {
      if (j.businessId !== params.businessId || j.status !== "POSTED") return false;
      return new Date(j.entryDate) <= asOfDate;
    });

    const assetMap = new Map<string, { accountId: string; code: string; name: string; amount: number; isNonCurrent: boolean }>();
    const liabilityMap = new Map<string, { accountId: string; code: string; name: string; amount: number; isNonCurrent: boolean }>();
    const equityMap = new Map<string, { accountId: string; code: string; name: string; amount: number }>();

    let totalRevenue = 0;
    let totalExpenses = 0;

    for (const e of entries) {
      for (const line of e.lines) {
        const acc = store.accounts.find((a) => a.id === line.accountId);
        if (!acc) continue;

        const type = acc.accountType.toUpperCase();
        const code = acc.code;

        if (type === "ASSET" || code.startsWith("1")) {
          const cur = assetMap.get(acc.id) || {
            accountId: acc.id,
            code: acc.code,
            name: acc.name,
            amount: 0,
            isNonCurrent: code.startsWith("15") || code.startsWith("16") || code.startsWith("17"),
          };
          cur.amount += line.debit - line.credit; // Asset normal balance: Debit
          assetMap.set(acc.id, cur);
        } else if (type === "LIABILITY" || code.startsWith("2")) {
          const cur = liabilityMap.get(acc.id) || {
            accountId: acc.id,
            code: acc.code,
            name: acc.name,
            amount: 0,
            isNonCurrent: code.startsWith("25") || code.startsWith("26"),
          };
          cur.amount += line.credit - line.debit; // Liability normal balance: Credit
          liabilityMap.set(acc.id, cur);
        } else if (type === "EQUITY" || code.startsWith("3")) {
          const cur = equityMap.get(acc.id) || { accountId: acc.id, code: acc.code, name: acc.name, amount: 0 };
          cur.amount += line.credit - line.debit; // Equity normal balance: Credit
          equityMap.set(acc.id, cur);
        } else if (type === "REVENUE" || code.startsWith("4")) {
          totalRevenue += line.credit - line.debit;
        } else if (type === "EXPENSE" || type === "COGS" || code.startsWith("5") || code.startsWith("6")) {
          totalExpenses += line.debit - line.credit;
        }
      }
    }

    const currentPeriodEarnings = Number((totalRevenue - totalExpenses).toFixed(4));

    const allAssets = Array.from(assetMap.values()).map((a) => ({
      ...a,
      amount: Number(a.amount.toFixed(4)),
    }));
    const currentAssets = allAssets.filter((a) => !a.isNonCurrent && a.amount !== 0);
    const nonCurrentAssets = allAssets.filter((a) => a.isNonCurrent && a.amount !== 0);
    const totalCurrentAssets = Number(currentAssets.reduce((sum, a) => sum + a.amount, 0).toFixed(4));
    const totalNonCurrentAssets = Number(nonCurrentAssets.reduce((sum, a) => sum + a.amount, 0).toFixed(4));
    const totalAssets = Number((totalCurrentAssets + totalNonCurrentAssets).toFixed(4));

    const allLiabilities = Array.from(liabilityMap.values()).map((l) => ({
      ...l,
      amount: Number(l.amount.toFixed(4)),
    }));
    const currentLiabilities = allLiabilities.filter((l) => !l.isNonCurrent && l.amount !== 0);
    const nonCurrentLiabilities = allLiabilities.filter((l) => l.isNonCurrent && l.amount !== 0);
    const totalCurrentLiabilities = Number(currentLiabilities.reduce((sum, l) => sum + l.amount, 0).toFixed(4));
    const totalNonCurrentLiabilities = Number(nonCurrentLiabilities.reduce((sum, l) => sum + l.amount, 0).toFixed(4));
    const totalLiabilities = Number((totalCurrentLiabilities + totalNonCurrentLiabilities).toFixed(4));

    const equityItems = Array.from(equityMap.values())
      .map((e) => ({ ...e, amount: Number(e.amount.toFixed(4)) }))
      .filter((e) => e.amount !== 0);
    const statedEquity = Number(equityItems.reduce((sum, e) => sum + e.amount, 0).toFixed(4));
    const totalEquity = Number((statedEquity + currentPeriodEarnings).toFixed(4));

    const totalLiabilitiesAndEquity = Number((totalLiabilities + totalEquity).toFixed(4));
    const difference = Number(Math.abs(totalAssets - totalLiabilitiesAndEquity).toFixed(4));
    const isBalanced = difference <= 0.0001;

    return {
      businessId: params.businessId,
      asOfDate,
      assets: {
        currentAssets: { items: currentAssets, total: totalCurrentAssets },
        nonCurrentAssets: { items: nonCurrentAssets, total: totalNonCurrentAssets },
        totalAssets,
      },
      liabilities: {
        currentLiabilities: { items: currentLiabilities, total: totalCurrentLiabilities },
        nonCurrentLiabilities: { items: nonCurrentLiabilities, total: totalNonCurrentLiabilities },
        totalLiabilities,
      },
      equity: {
        items: equityItems,
        currentPeriodEarnings,
        totalEquity,
      },
      totalLiabilitiesAndEquity,
      isBalanced,
      difference,
    };
  }

  // ============================================================================
  // 6. CASH FLOW STATEMENT (Direct + Indirect)
  // ============================================================================

  public getCashFlowStatement(params: {
    businessId: string;
    method?: "DIRECT" | "INDIRECT";
    fromDate?: Date;
    toDate?: Date;
  }): CashFlowReport {
    const method = params.method || "DIRECT";
    const fromDate = params.fromDate || new Date("2000-01-01T00:00:00.000Z");
    const toDate = params.toDate || new Date("2099-12-31T23:59:59.999Z");

    const cashAccounts = store.accounts.filter(
      (a) => a.businessId === params.businessId && (a.code.startsWith("11") || a.name.toLowerCase().includes("cash") || a.name.toLowerCase().includes("bank"))
    );
    const cashAccountIds = new Set(cashAccounts.map((a) => a.id));

    // Calculate opening cash before fromDate
    const priorEntries = store.journalEntries.filter(
      (j) => j.businessId === params.businessId && j.status === "POSTED" && new Date(j.entryDate) < fromDate
    );
    let openingCash = 0;
    for (const pe of priorEntries) {
      for (const line of pe.lines) {
        if (cashAccountIds.has(line.accountId)) {
          openingCash += line.debit - line.credit;
        }
      }
    }
    openingCash = Number(openingCash.toFixed(4));

    // Period entries
    const periodEntries = store.journalEntries.filter((j) => {
      if (j.businessId !== params.businessId || j.status !== "POSTED") return false;
      const d = new Date(j.entryDate);
      return d >= fromDate && d <= toDate;
    });

    const operatingItems: { label: string; amount: number }[] = [];
    const investingItems: { label: string; amount: number }[] = [];
    const financingItems: { label: string; amount: number }[] = [];

    // Calculate actual GL cash ending balance up to toDate
    let actualGlEndingCash = 0;
    const allCashEntries = store.journalEntries.filter(
      (j) => j.businessId === params.businessId && j.status === "POSTED" && new Date(j.entryDate) <= toDate
    );
    for (const ce of allCashEntries) {
      for (const line of ce.lines) {
        if (cashAccountIds.has(line.accountId)) {
          actualGlEndingCash += line.debit - line.credit;
        }
      }
    }
    actualGlEndingCash = Number(actualGlEndingCash.toFixed(4));

    let capitalInjections = 0;
    let ownerDrawings = 0;
    let fixedAssetCash = 0;

    // Direct items
    let customerCollections = 0;
    let supplierPayments = 0;
    let operatingExpensesPaid = 0;
    let taxPaid = 0;

    for (const e of periodEntries) {
      const hasCashMovement = e.lines.some((l) => cashAccountIds.has(l.accountId));
      if (!hasCashMovement) continue;

      // Classify based on opposing lines
      const nonCashLines = e.lines.filter((l) => !cashAccountIds.has(l.accountId));

      for (const ncl of nonCashLines) {
        const acc = store.accounts.find((a) => a.id === ncl.accountId);
        if (!acc) continue;
        const code = acc.code;
        const type = acc.accountType.toUpperCase();

        if (type === "REVENUE" || code.startsWith("4") || code === "1200") {
          // Direct cash collection from customers or AR
          customerCollections += (ncl.credit - ncl.debit);
        } else if (type === "LIABILITY" && (code === "2000" || code.startsWith("21"))) {
          // Supplier payment (AP debit)
          supplierPayments += (ncl.debit - ncl.credit);
        } else if (type === "EXPENSE" || code.startsWith("51") || code.startsWith("52") || code === "5000") {
          operatingExpensesPaid += (ncl.debit - ncl.credit);
        } else if (code === "2200" || code === "1310") {
          taxPaid += (ncl.debit - ncl.credit);
        } else if (type === "EQUITY" || code.startsWith("3")) {
          if (code === "3300") {
            ownerDrawings += (ncl.debit - ncl.credit);
          } else {
            capitalInjections += (ncl.credit - ncl.debit);
          }
        } else if (code.startsWith("15") || code.startsWith("16")) {
          // Fixed assets (investing)
          fixedAssetCash += (ncl.credit - ncl.debit);
        }
      }
    }

    if (fixedAssetCash !== 0) {
      investingItems.push({ label: "Capital Expenditures / Property & Equipment", amount: Number(fixedAssetCash.toFixed(4)) });
    }

    if (capitalInjections !== 0) {
      financingItems.push({ label: "Capital Contributions from Owners", amount: Number(capitalInjections.toFixed(4)) });
    }
    if (ownerDrawings !== 0) {
      financingItems.push({ label: "Owner Drawings & Distributions", amount: -Number(ownerDrawings.toFixed(4)) });
    }

    if (method === "INDIRECT") {
      const pl = this.getProfitAndLoss({ businessId: params.businessId, fromDate, toDate });
      operatingItems.push({ label: "Net Profit / (Loss)", amount: pl.netProfitLoss });

      let depreciationAmortization = 0;
      let changeInAR = 0;
      let changeInInventory = 0;
      let changeInAP = 0;
      let changeInTaxes = 0;

      for (const e of periodEntries) {
        for (const line of e.lines) {
          const acc = store.accounts.find((a) => a.id === line.accountId);
          if (!acc) continue;
          const code = acc.code;
          if (acc.name.toLowerCase().includes("depreciation") || code.startsWith("159") || code === "5190") {
            depreciationAmortization += line.debit - line.credit;
          } else if (code === "1200" || acc.name.toLowerCase().includes("receivable")) {
            changeInAR -= (line.debit - line.credit);
          } else if (code === "1400" || acc.name.toLowerCase().includes("inventory")) {
            changeInInventory -= (line.debit - line.credit);
          } else if (code === "2000" || acc.name.toLowerCase().includes("payable")) {
            changeInAP += (line.credit - line.debit);
          } else if (code === "2200" || acc.name.toLowerCase().includes("tax")) {
            changeInTaxes += (line.credit - line.debit);
          }
        }
      }

      if (depreciationAmortization !== 0) {
        operatingItems.push({ label: "Adjustments for Non-Cash Depreciation & Amortization", amount: Number(depreciationAmortization.toFixed(4)) });
      }
      if (changeInAR !== 0) {
        operatingItems.push({ label: "Change in Accounts Receivable", amount: Number(changeInAR.toFixed(4)) });
      }
      if (changeInInventory !== 0) {
        operatingItems.push({ label: "Change in Inventory", amount: Number(changeInInventory.toFixed(4)) });
      }
      if (changeInAP !== 0) {
        operatingItems.push({ label: "Change in Accounts Payable", amount: Number(changeInAP.toFixed(4)) });
      }
      if (changeInTaxes !== 0) {
        operatingItems.push({ label: "Change in Taxes Payable", amount: Number(changeInTaxes.toFixed(4)) });
      }
    } else {
      if (customerCollections !== 0) {
        operatingItems.push({ label: "Cash Receipts from Customers", amount: Number(customerCollections.toFixed(4)) });
      }
      if (supplierPayments !== 0) {
        operatingItems.push({ label: "Cash Paid to Suppliers", amount: -Number(supplierPayments.toFixed(4)) });
      }
      if (operatingExpensesPaid !== 0) {
        operatingItems.push({ label: "Operating & Administrative Expenses Paid", amount: -Number(operatingExpensesPaid.toFixed(4)) });
      }
      if (taxPaid !== 0) {
        operatingItems.push({ label: "Taxes Paid", amount: -Number(taxPaid.toFixed(4)) });
      }
    }

    const netOperatingCashFlow = Number(operatingItems.reduce((sum, i) => sum + i.amount, 0).toFixed(4));
    const netInvestingCashFlow = Number(investingItems.reduce((sum, i) => sum + i.amount, 0).toFixed(4));
    const netFinancingCashFlow = Number(financingItems.reduce((sum, i) => sum + i.amount, 0).toFixed(4));

    const netCashIncreaseDecrease = Number((netOperatingCashFlow + netInvestingCashFlow + netFinancingCashFlow).toFixed(4));
    const closingCash = Number((openingCash + netCashIncreaseDecrease).toFixed(4));
    const reconciledCashDifference = Number(Math.abs(closingCash - actualGlEndingCash).toFixed(4));

    return {
      businessId: params.businessId,
      method,
      fromDate,
      toDate,
      openingCash,
      operatingActivities: { items: operatingItems, netOperatingCashFlow },
      investingActivities: { items: investingItems, netInvestingCashFlow },
      financingActivities: { items: financingItems, netFinancingCashFlow },
      netCashIncreaseDecrease,
      closingCash,
      reconciledCashDifference,
    };
  }

  // ============================================================================
  // 7. ACCOUNTING PERIOD CLOSING & REOPENING (MAKER-CHECKER)
  // ============================================================================

  public closePeriod(params: {
    businessId: string;
    periodId: string;
    closingType?: PeriodClosingType;
    actorId: string;
    actorName: string;
    notes?: string;
  }): PeriodClosingSnapshotRecord {
    const period = store.accountingPeriods.find((p) => p.id === params.periodId);
    if (!period) {
      throw new Error(`Accounting period ${params.periodId} not found.`);
    }
    if (period.businessId !== params.businessId) {
      throw new Error("Accounting period does not belong to the specified business unit.");
    }
    if (period.status === "closed" || period.status === "locked") {
      throw new Error(`Period '${period.periodName}' is already ${period.status.toUpperCase()}.`);
    }

    // Calculate P&L summary for period
    const pl = this.getProfitAndLoss({
      businessId: params.businessId,
      periodId: params.periodId,
    });

    const snapshot: PeriodClosingSnapshotRecord = {
      id: crypto.randomUUID(),
      organizationId: store.businesses.find((b) => b.id === params.businessId)?.organizationId || "org-siyam",
      businessId: params.businessId,
      periodId: params.periodId,
      periodName: period.periodName,
      closingType: params.closingType || "MONTH_END",
      status: "FINAL",
      totalRevenue: pl.revenue.total,
      totalCogs: pl.costOfGoodsSold.total,
      totalExpense: pl.operatingExpenses.total,
      netProfitLoss: pl.netProfitLoss,
      closedBy: params.actorId,
      closedByName: params.actorName,
      closedAt: new Date(),
      notes: params.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Lock the accounting period in core store
    period.status = "closed";

    this.periodClosingSnapshots.push(snapshot);

    store.recordAuditLog({
      action: "ACCOUNTING_PERIOD_CLOSED",
      entityType: "ACCOUNTING_PERIOD",
      entityId: params.periodId,
      reason: `Closed period '${period.periodName}': Net P&L = ${pl.netProfitLoss} BDT`,
      businessId: params.businessId,
    });

    return snapshot;
  }

  public reopenPeriod(params: {
    businessId: string;
    periodId: string;
    makerId: string;
    checkerId: string;
    checkerName: string;
    reason: string;
  }): PeriodClosingSnapshotRecord {
    if (params.makerId === params.checkerId) {
      throw new Error("Segregation of duties violation: Maker cannot authorize their own period reopening.");
    }
    if (!params.reason || params.reason.trim().length < 10) {
      throw new Error("A comprehensive justification reason (minimum 10 characters) is required to reopen a closed period.");
    }

    const period = store.accountingPeriods.find((p) => p.id === params.periodId);
    if (!period) {
      throw new Error(`Accounting period ${params.periodId} not found.`);
    }
    if (period.status !== "closed" && period.status !== "locked") {
      throw new Error(`Accounting period '${period.periodName}' is not currently closed or locked.`);
    }

    const snapshot = this.periodClosingSnapshots.find(
      (s) => s.businessId === params.businessId && s.periodId === params.periodId
    );

    if (snapshot) {
      snapshot.status = "REOPENED";
      snapshot.reopenedBy = params.checkerId;
      snapshot.reopenedByName = params.checkerName;
      snapshot.reopenedAt = new Date();
      snapshot.reopenReason = params.reason;
      snapshot.updatedAt = new Date();
    }

    // Unlock period in core store
    period.status = "open";

    store.recordAuditLog({
      action: "ACCOUNTING_PERIOD_REOPENED",
      entityType: "ACCOUNTING_PERIOD",
      entityId: params.periodId,
      reason: `Period reopened by checker '${params.checkerName}': ${params.reason}`,
      businessId: params.businessId,
    });

    return (
      snapshot || {
        id: crypto.randomUUID(),
        organizationId: "org-siyam",
        businessId: params.businessId,
        periodId: params.periodId,
        periodName: period.periodName,
        closingType: "MONTH_END",
        status: "REOPENED",
        totalRevenue: 0,
        totalCogs: 0,
        totalExpense: 0,
        netProfitLoss: 0,
        closedBy: params.makerId,
        closedByName: "Maker",
        closedAt: new Date(),
        reopenedBy: params.checkerId,
        reopenedByName: params.checkerName,
        reopenedAt: new Date(),
        reopenReason: params.reason,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );
  }

  // ============================================================================
  // 8. YEAR-END CLOSING (TRANSFER P&L TO RETAINED EARNINGS)
  // ============================================================================

  public performYearEndClose(params: {
    businessId: string;
    fiscalYear: string;
    periodId: string;
    actorId: string;
    actorName: string;
    notes?: string;
  }): { closingJournalEntry: JournalEntryRecord; snapshot: PeriodClosingSnapshotRecord } {
    const pl = this.getProfitAndLoss({
      businessId: params.businessId,
      periodId: params.periodId,
    });

    const retainedEarningsAccount = store.accounts.find(
      (a) => a.businessId === params.businessId && (a.code === "3200" || a.name.toLowerCase().includes("retained earnings"))
    );
    if (!retainedEarningsAccount) {
      throw new Error("Retained Earnings account (3200) not found for this business unit.");
    }

    // Zero out temporary accounts
    const closingLines: { accountId: string; debit: number; credit: number; description: string }[] = [];

    // 1. Zero out revenue (DR Revenue for credit balance)
    for (const r of pl.revenue.items) {
      if (r.amount > 0) {
        closingLines.push({
          accountId: r.accountId,
          debit: r.amount,
          credit: 0,
          description: `Year-end closing zero-out: ${r.name}`,
        });
      }
    }

    // 2. Zero out COGS (CR COGS for debit balance)
    for (const c of pl.costOfGoodsSold.items) {
      if (c.amount > 0) {
        closingLines.push({
          accountId: c.accountId,
          debit: 0,
          credit: c.amount,
          description: `Year-end closing zero-out: ${c.name}`,
        });
      }
    }

    // 3. Zero out operating expenses (CR Expense for debit balance)
    for (const exp of pl.operatingExpenses.items) {
      if (exp.amount > 0) {
        closingLines.push({
          accountId: exp.accountId,
          debit: 0,
          credit: exp.amount,
          description: `Year-end closing zero-out: ${exp.name}`,
        });
      }
    }

    // 4. Balancing figure to Retained Earnings
    if (pl.netProfitLoss > 0) {
      // Net Profit: Credit Retained Earnings
      closingLines.push({
        accountId: retainedEarningsAccount.id,
        debit: 0,
        credit: pl.netProfitLoss,
        description: `Net Profit allocation to Retained Earnings for FY ${params.fiscalYear}`,
      });
    } else if (pl.netProfitLoss < 0) {
      // Net Loss: Debit Retained Earnings
      closingLines.push({
        accountId: retainedEarningsAccount.id,
        debit: Math.abs(pl.netProfitLoss),
        credit: 0,
        description: `Net Loss allocation to Retained Earnings for FY ${params.fiscalYear}`,
      });
    }

    let closingEntry: JournalEntryRecord;

    if (closingLines.length > 0) {
      closingEntry = store.postJournalEntry({
        organizationId: "org-siyam",
        businessId: params.businessId,
        entryDate: new Date(),
        periodId: params.periodId,
        description: `Fiscal Year ${params.fiscalYear} Closing Journal Entry`,
        currency: "BDT",
        lines: closingLines,
        actorId: params.actorId,
        actorName: params.actorName,
      });
    } else {
      throw new Error("No revenue or expense activity to close for the selected fiscal year.");
    }

    const snapshot = this.closePeriod({
      businessId: params.businessId,
      periodId: params.periodId,
      closingType: "YEAR_END",
      actorId: params.actorId,
      actorName: params.actorName,
      notes: params.notes || `Year-end close for FY ${params.fiscalYear}`,
    });

    snapshot.retainedEarningsEntryId = closingEntry.id;

    return { closingJournalEntry: closingEntry, snapshot };
  }

  // ============================================================================
  // 9. BANK RECONCILIATION FOUNDATION
  // ============================================================================

  public createBankStatement(params: {
    organizationId?: string;
    businessId: string;
    bankAccountId: string;
    statementNumber: string;
    startDate: Date;
    endDate: Date;
    openingBalance: number;
    closingBalance: number;
    lines: {
      transactionDate: Date;
      valueDate?: Date | null;
      description: string;
      reference?: string | null;
      amount: number;
    }[];
    createdBy: string;
  }): BankStatementRecord {
    const existing = this.bankStatements.find(
      (s) => s.businessId === params.businessId && s.statementNumber === params.statementNumber
    );
    if (existing) {
      throw new Error(`Bank statement '${params.statementNumber}' already exists for this business.`);
    }

    const stmtId = crypto.randomUUID();
    const statementLines: BankStatementLineRecord[] = params.lines.map((l, idx) => ({
      id: crypto.randomUUID(),
      bankStatementId: stmtId,
      transactionDate: new Date(l.transactionDate),
      valueDate: l.valueDate ? new Date(l.valueDate) : null,
      description: l.description,
      reference: (l as any).reference || (l as any).referenceNumber || null,
      amount: Number(l.amount) || 0,
      matchStatus: "UNMATCHED",
      matchedJournalLineId: null,
      reconciliationId: null,
      reconciledAt: null,
      lineOrder: idx + 1,
    }));

    const stmt: BankStatementRecord = {
      id: stmtId,
      organizationId: params.organizationId || "org-siyam",
      businessId: params.businessId,
      bankAccountId: params.bankAccountId,
      statementNumber: params.statementNumber,
      startDate: new Date(params.startDate),
      endDate: new Date(params.endDate),
      openingBalance: Number(params.openingBalance) || 0,
      closingBalance: Number(params.closingBalance) || 0,
      status: "IMPORTED",
      lines: statementLines,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.bankStatements.push(stmt);
    this.bankStatementLines.push(...statementLines);

    return stmt;
  }

  public matchBankStatementLine(params: {
    statementLineId: string;
    journalLineId: string;
    actorId: string;
  }): BankStatementLineRecord {
    const line = this.bankStatementLines.find((l) => l.id === params.statementLineId);
    if (!line) {
      throw new Error(`Bank statement line ${params.statementLineId} not found.`);
    }

    // Verify journal line
    let foundJl: JournalLineRecord | undefined;
    for (const j of store.journalEntries) {
      const jl = j.lines.find((l) => l.id === params.journalLineId);
      if (jl) {
        foundJl = jl;
        break;
      }
    }
    if (!foundJl) {
      throw new Error(`Journal line ${params.journalLineId} not found.`);
    }

    line.matchStatus = "MATCHED";
    line.matchedJournalLineId = params.journalLineId;
    line.reconciledAt = new Date();

    return line;
  }

  public createBankReconciliation(params: {
    businessId: string;
    bankAccountId: string;
    statementId?: string;
    statementDate: Date;
    statementEndingBalance: number;
    glEndingBalance: number;
    reconciledBalance: number;
    notes?: string;
    actorId: string;
    actorName: string;
  }): BankReconciliationRecord {
    const diff = Number((params.statementEndingBalance - params.reconciledBalance).toFixed(4));
    const recNumber = `BR-${Date.now()}`;

    const rec: BankReconciliationRecord = {
      id: crypto.randomUUID(),
      organizationId: "org-siyam",
      businessId: params.businessId,
      bankAccountId: params.bankAccountId,
      statementId: params.statementId || null,
      reconciliationNumber: recNumber,
      statementDate: new Date(params.statementDate),
      statementEndingBalance: Number(params.statementEndingBalance) || 0,
      glEndingBalance: Number(params.glEndingBalance) || 0,
      reconciledBalance: Number(params.reconciledBalance) || 0,
      difference: diff,
      status: diff === 0 ? "RECONCILED" : "DRAFT",
      reconciledBy: params.actorId,
      reconciledByName: params.actorName,
      reconciledAt: diff === 0 ? new Date() : null,
      notes: params.notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.bankReconciliations.push(rec);

    store.recordAuditLog({
      action: "BANK_RECONCILIATION_PERFORMED",
      entityType: "BANK_RECONCILIATION",
      entityId: rec.id,
      reason: `Bank reconciliation ${recNumber}: diff = ${diff} BDT`,
      businessId: params.businessId,
    });

    return rec;
  }
}

export const v5AccountingManager = new V5EnterpriseAccountingManager();
