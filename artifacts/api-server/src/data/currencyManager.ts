import crypto from "node:crypto";
import { store, JournalEntryRecord, JournalLineRecord } from "./store";
import {
  CurrencyItem,
  ExchangeRateItem,
  CurrencyConversionRecord,
  CurrencyRevaluationRecord,
  ForexGainLossEntryRecord,
  ConvertAmountRequest,
  ConvertAmountResult,
  TriggerRevaluationRequest,
  ForexGainLossReportQuery,
  ForexGainLossReportResponse,
  ExchangeRateSource,
  CurrencyPairStatus,
  RevaluationDetailItem,
} from "./currencyTypes";

interface CachedRate {
  rate: number;
  inverseRate: number;
  source: ExchangeRateSource;
  effectiveDate: Date;
  cachedAt: number;
  isInverse: boolean;
}

export class CurrencyManager {
  private static instance: CurrencyManager | null = null;

  public currencies: Map<string, CurrencyItem> = new Map();
  public exchangeRates: ExchangeRateItem[] = [];
  public currencyConversions: CurrencyConversionRecord[] = [];
  public currencyRevaluations: CurrencyRevaluationRecord[] = [];
  public forexGainLossEntries: ForexGainLossEntryRecord[] = [];

  // In-memory 1-hour TTL Cache for latest rates
  private rateCache: Map<string, CachedRate> = new Map();
  private readonly CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

  private constructor() {
    this.initializeBaselineCurrencies();
    this.initializeBaselineRates();
  }

  public static getInstance(): CurrencyManager {
    if (!CurrencyManager.instance) {
      CurrencyManager.instance = new CurrencyManager();
    }
    return CurrencyManager.instance;
  }

  // ==========================================================================
  // 1. CURRENCY MANAGEMENT
  // ==========================================================================

  private initializeBaselineCurrencies(): void {
    const baseList: CurrencyItem[] = [
      {
        code: "BDT",
        name: "Bangladeshi Taka",
        minorUnit: 2,
        symbol: "৳",
        isBase: true,
        active: true,
        isoNumericCode: "050",
        exchangeRateRounding: 4,
        displayFormat: "symbol_prefix",
        isOperatingCurrency: true,
        updatedAt: new Date(),
      },
      {
        code: "USD",
        name: "United States Dollar",
        minorUnit: 2,
        symbol: "$",
        isBase: false,
        active: true,
        isoNumericCode: "840",
        exchangeRateRounding: 4,
        displayFormat: "symbol_prefix",
        isOperatingCurrency: true,
        updatedAt: new Date(),
      },
      {
        code: "EUR",
        name: "Euro",
        minorUnit: 2,
        symbol: "€",
        isBase: false,
        active: true,
        isoNumericCode: "978",
        exchangeRateRounding: 4,
        displayFormat: "symbol_prefix",
        isOperatingCurrency: true,
        updatedAt: new Date(),
      },
      {
        code: "GBP",
        name: "British Pound",
        minorUnit: 2,
        symbol: "£",
        isBase: false,
        active: true,
        isoNumericCode: "826",
        exchangeRateRounding: 4,
        displayFormat: "symbol_prefix",
        isOperatingCurrency: false,
        updatedAt: new Date(),
      },
      {
        code: "INR",
        name: "Indian Rupee",
        minorUnit: 2,
        symbol: "₹",
        isBase: false,
        active: true,
        isoNumericCode: "356",
        exchangeRateRounding: 4,
        displayFormat: "symbol_prefix",
        isOperatingCurrency: false,
        updatedAt: new Date(),
      },
      {
        code: "AED",
        name: "UAE Dirham",
        minorUnit: 2,
        symbol: "د.إ",
        isBase: false,
        active: true,
        isoNumericCode: "784",
        exchangeRateRounding: 4,
        displayFormat: "symbol_suffix",
        isOperatingCurrency: false,
        updatedAt: new Date(),
      },
    ];

    for (const c of baseList) {
      this.currencies.set(c.code.toUpperCase(), c);
      // Keep store.currencies synchronized
      const existing = store.currencies.find((sc) => sc.code === c.code);
      if (!existing) {
        store.currencies.push({
          code: c.code,
          name: c.name,
          minorUnit: c.minorUnit,
          active: c.active,
        });
      }
    }
  }

  public listCurrencies(activeOnly = false): CurrencyItem[] {
    const list = Array.from(this.currencies.values());
    return activeOnly ? list.filter((c) => c.active) : list;
  }

  public getCurrency(code: string): CurrencyItem | undefined {
    return this.currencies.get(code.toUpperCase());
  }

  public addCurrency(input: Partial<CurrencyItem> & { code: string; name: string }): CurrencyItem {
    const code = input.code.trim().toUpperCase();
    if (!code || code.length !== 3) {
      throw new Error("Currency code must be a valid 3-letter ISO code (e.g., USD, BDT).");
    }
    if (!input.name || !input.name.trim()) {
      throw new Error("Currency name is required.");
    }

    if (this.currencies.has(code)) {
      throw new Error(`Currency ${code} already exists.`);
    }

    const newItem: CurrencyItem = {
      code,
      name: input.name.trim(),
      minorUnit: Number(input.minorUnit) >= 0 ? Number(input.minorUnit) : 2,
      symbol: input.symbol || code,
      isBase: Boolean(input.isBase),
      active: input.active !== undefined ? Boolean(input.active) : true,
      isoNumericCode: input.isoNumericCode || undefined,
      exchangeRateRounding: input.exchangeRateRounding || 4,
      displayFormat: input.displayFormat || "symbol_prefix",
      isOperatingCurrency: Boolean(input.isOperatingCurrency),
      updatedAt: new Date(),
    };

    if (newItem.isBase) {
      // Ensure only one base currency exists across the system
      for (const curr of this.currencies.values()) {
        if (curr.code !== code) {
          curr.isBase = false;
        }
      }
    }

    this.currencies.set(code, newItem);
    store.currencies.push({
      code: newItem.code,
      name: newItem.name,
      minorUnit: newItem.minorUnit,
      active: newItem.active,
    });

    return newItem;
  }

  // ==========================================================================
  // 2. EXCHANGE RATE MANAGEMENT
  // ==========================================================================

  private initializeBaselineRates(): void {
    const baselineDate = new Date("2026-01-01T00:00:00.000Z");
    const defaultOrgId = "00000000-0000-4000-8000-000000000001";

    const baselineRates: Array<{
      from: string;
      to: string;
      rate: number;
      source: ExchangeRateSource;
      sourceReference: string;
    }> = [
      { from: "USD", to: "BDT", rate: 121.5, source: "CENTRAL_BANK", sourceReference: "Bangladesh Bank Benchmark" },
      { from: "EUR", to: "BDT", rate: 132.25, source: "CENTRAL_BANK", sourceReference: "Bangladesh Bank Benchmark" },
      { from: "GBP", to: "BDT", rate: 154.6, source: "CENTRAL_BANK", sourceReference: "Bangladesh Bank Benchmark" },
      { from: "INR", to: "BDT", rate: 1.45, source: "CENTRAL_BANK", sourceReference: "Bangladesh Bank Benchmark" },
      { from: "AED", to: "BDT", rate: 33.08, source: "CENTRAL_BANK", sourceReference: "Bangladesh Bank Benchmark" },
    ];

    for (const b of baselineRates) {
      this.addOrUpdateExchangeRate({
        organizationId: defaultOrgId,
        fromCurrency: b.from,
        toCurrency: b.to,
        rate: b.rate,
        source: b.source,
        sourceReference: b.sourceReference,
        effectiveDate: baselineDate,
        status: "ACTIVE",
      });
    }
  }

  public addOrUpdateExchangeRate(params: {
    id?: string;
    organizationId: string;
    businessId?: string | null;
    fromCurrency: string;
    toCurrency: string;
    rate: number;
    inverseRate?: number;
    source?: ExchangeRateSource;
    sourceReference?: string | null;
    effectiveDate?: Date | string;
    expiryDate?: Date | string | null;
    status?: CurrencyPairStatus;
    createdBy?: string | null;
  }): ExchangeRateItem {
    const from = params.fromCurrency.trim().toUpperCase();
    const to = params.toCurrency.trim().toUpperCase();

    if (!from || !to) {
      throw new Error("Both fromCurrency and toCurrency are required.");
    }
    if (from === to) {
      throw new Error("fromCurrency and toCurrency cannot be the same currency.");
    }
    if (!this.currencies.has(from)) {
      throw new Error(`Currency ${from} is not recognized.`);
    }
    if (!this.currencies.has(to)) {
      throw new Error(`Currency ${to} is not recognized.`);
    }

    const rateNum = Number(params.rate);
    if (isNaN(rateNum) || rateNum <= 0) {
      throw new Error("Exchange rate must be a positive number.");
    }

    const inverseNum = params.inverseRate ? Number(params.inverseRate) : Number((1 / rateNum).toFixed(8));
    const effective = params.effectiveDate ? new Date(params.effectiveDate) : new Date();
    const expiry = params.expiryDate ? new Date(params.expiryDate) : null;
    const status: CurrencyPairStatus = params.status || "ACTIVE";
    const source: ExchangeRateSource = params.source || "MANUAL";

    const rateId = params.id || crypto.randomUUID();

    const newRate: ExchangeRateItem = {
      id: rateId,
      organizationId: params.organizationId,
      businessId: params.businessId || null,
      fromCurrency: from,
      toCurrency: to,
      rate: rateNum,
      inverseRate: inverseNum,
      source,
      sourceReference: params.sourceReference || null,
      effectiveDate: effective,
      expiryDate: expiry,
      status,
      createdBy: params.createdBy || null,
      createdAt: new Date(),
    };

    // If active, deactivate previous overlapping rates for the same pair in this org
    if (status === "ACTIVE") {
      for (const r of this.exchangeRates) {
        if (
          r.organizationId === params.organizationId &&
          r.fromCurrency === from &&
          r.toCurrency === to &&
          r.status === "ACTIVE"
        ) {
          r.status = "INACTIVE";
          r.expiryDate = effective;
        }
      }
    }

    this.exchangeRates.push(newRate);

    // Update in-memory rate cache
    const cacheKey = `${params.organizationId}:${from}:${to}`;
    this.rateCache.set(cacheKey, {
      rate: rateNum,
      inverseRate: inverseNum,
      source,
      effectiveDate: effective,
      cachedAt: Date.now(),
      isInverse: false,
    });

    const inverseCacheKey = `${params.organizationId}:${to}:${from}`;
    this.rateCache.set(inverseCacheKey, {
      rate: inverseNum,
      inverseRate: rateNum,
      source,
      effectiveDate: effective,
      cachedAt: Date.now(),
      isInverse: true,
    });

    return newRate;
  }

  public getExchangeRate(
    from: string,
    to: string,
    date?: Date | string,
    organizationId = "00000000-0000-4000-8000-000000000001",
    _businessId?: string | null
  ): {
    rate: number;
    inverseRate: number;
    source: ExchangeRateSource;
    effectiveDate: Date;
    isInverse: boolean;
  } {
    const fromCur = from.trim().toUpperCase();
    const toCur = to.trim().toUpperCase();

    // 1. Identity pair: 1.0
    if (fromCur === toCur) {
      return {
        rate: 1.0,
        inverseRate: 1.0,
        source: "CENTRAL_BANK",
        effectiveDate: new Date(),
        isInverse: false,
      };
    }

    const targetDate = date ? new Date(date) : new Date();
    const isToday = Math.abs(targetDate.getTime() - Date.now()) < 24 * 60 * 60 * 1000;

    // 2. Check 1-hour cache if lookup is for current date
    const cacheKey = `${organizationId}:${fromCur}:${toCur}`;
    if (isToday) {
      const cached = this.rateCache.get(cacheKey);
      if (cached && Date.now() - cached.cachedAt < this.CACHE_TTL_MS) {
        return {
          rate: cached.rate,
          inverseRate: cached.inverseRate,
          source: cached.source,
          effectiveDate: cached.effectiveDate,
          isInverse: cached.isInverse,
        };
      }
    }

    // 3. Search direct pair in exchangeRates history
    let directMatches = this.exchangeRates
      .filter(
        (r) =>
          r.organizationId === organizationId &&
          r.fromCurrency === fromCur &&
          r.toCurrency === toCur &&
          r.status === "ACTIVE" &&
          new Date(r.effectiveDate) <= targetDate
      )
      .sort((a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime());

    if (directMatches.length === 0) {
      // Fallback to earliest recorded active rate for this pair
      const allActive = this.exchangeRates
        .filter(
          (r) =>
            r.organizationId === organizationId &&
            r.fromCurrency === fromCur &&
            r.toCurrency === toCur &&
            r.status === "ACTIVE"
        )
        .sort((a, b) => new Date(a.effectiveDate).getTime() - new Date(b.effectiveDate).getTime());
      if (allActive.length > 0) {
        directMatches = [allActive[0]];
      }
    }

    if (directMatches.length > 0) {
      const direct = directMatches[0];
      return {
        rate: direct.rate,
        inverseRate: direct.inverseRate,
        source: direct.source,
        effectiveDate: direct.effectiveDate,
        isInverse: false,
      };
    }

    // 4. Search inverse pair (e.g. from BDT to USD when USD to BDT exists)
    let inverseMatches = this.exchangeRates
      .filter(
        (r) =>
          r.organizationId === organizationId &&
          r.fromCurrency === toCur &&
          r.toCurrency === fromCur &&
          r.status === "ACTIVE" &&
          new Date(r.effectiveDate) <= targetDate
      )
      .sort((a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime());

    if (inverseMatches.length === 0) {
      // Fallback to earliest recorded active rate for inverse pair
      const allActiveInv = this.exchangeRates
        .filter(
          (r) =>
            r.organizationId === organizationId &&
            r.fromCurrency === toCur &&
            r.toCurrency === fromCur &&
            r.status === "ACTIVE"
        )
        .sort((a, b) => new Date(a.effectiveDate).getTime() - new Date(b.effectiveDate).getTime());
      if (allActiveInv.length > 0) {
        inverseMatches = [allActiveInv[0]];
      }
    }

    if (inverseMatches.length > 0) {
      const inv = inverseMatches[0];
      return {
        rate: inv.inverseRate,
        inverseRate: inv.rate,
        source: inv.source,
        effectiveDate: inv.effectiveDate,
        isInverse: true,
      };
    }

    // 5. Cross-rate calculation via Base Currency BDT
    if (fromCur !== "BDT" && toCur !== "BDT") {
      try {
        const fromToBase = this.getExchangeRate(fromCur, "BDT", targetDate, organizationId);
        const toToBase = this.getExchangeRate(toCur, "BDT", targetDate, organizationId);
        const crossRate = Number((fromToBase.rate / toToBase.rate).toFixed(8));
        const invCross = Number((1 / crossRate).toFixed(8));
        return {
          rate: crossRate,
          inverseRate: invCross,
          source: fromToBase.source,
          effectiveDate: targetDate,
          isInverse: false,
        };
      } catch {
        // Fall through to error
      }
    }

    throw new Error(
      `No active exchange rate found for currency pair ${fromCur}/${toCur} as of ${targetDate.toISOString().split("T")[0]}.`
    );
  }

  public getLatestRate(
    from: string,
    to: string,
    organizationId = "00000000-0000-4000-8000-000000000001",
    businessId?: string | null
  ): {
    pair: string;
    fromCurrency: string;
    toCurrency: string;
    rate: number;
    inverseRate: number;
    source: ExchangeRateSource;
    effectiveDate: Date;
    isInverse: boolean;
  } {
    const rateInfo = this.getExchangeRate(from, to, new Date(), organizationId, businessId);
    return {
      pair: `${from.toUpperCase()}/${to.toUpperCase()}`,
      fromCurrency: from.toUpperCase(),
      toCurrency: to.toUpperCase(),
      rate: rateInfo.rate,
      inverseRate: rateInfo.inverseRate,
      source: rateInfo.source,
      effectiveDate: rateInfo.effectiveDate,
      isInverse: rateInfo.isInverse,
    };
  }

  public listExchangeRates(filters: {
    fromCurrency?: string;
    toCurrency?: string;
    organizationId?: string;
    businessId?: string;
    status?: CurrencyPairStatus;
    date?: string;
  }): ExchangeRateItem[] {
    let list = [...this.exchangeRates];

    if (filters.organizationId) {
      list = list.filter((r) => r.organizationId === filters.organizationId);
    }
    if (filters.fromCurrency) {
      list = list.filter((r) => r.fromCurrency === filters.fromCurrency!.toUpperCase());
    }
    if (filters.toCurrency) {
      list = list.filter((r) => r.toCurrency === filters.toCurrency!.toUpperCase());
    }
    if (filters.status) {
      list = list.filter((r) => r.status === filters.status);
    }
    if (filters.date) {
      const d = new Date(filters.date);
      list = list.filter((r) => new Date(r.effectiveDate) <= d);
    }

    return list.sort((a, b) => new Date(b.effectiveDate).getTime() - new Date(a.effectiveDate).getTime());
  }

  // ==========================================================================
  // 3. CURRENCY CONVERSION (RUNTIME ENGINE & AUDIT LOGGING)
  // ==========================================================================

  public convertAmount(params: ConvertAmountRequest): ConvertAmountResult {
    const amount = Number(params.amount);
    if (isNaN(amount)) {
      throw new Error("Amount to convert must be a valid number.");
    }

    const orgId = params.organizationId || "00000000-0000-4000-8000-000000000001";
    const rateInfo = this.getExchangeRate(
      params.fromCurrency,
      params.toCurrency,
      params.date,
      orgId,
      params.businessId
    );

    const toCur = this.getCurrency(params.toCurrency);
    const decimals = toCur ? toCur.minorUnit : 2;

    const rawConverted = amount * rateInfo.rate;
    const roundedConverted = Number(rawConverted.toFixed(decimals));

    return {
      fromCurrency: params.fromCurrency.toUpperCase(),
      toCurrency: params.toCurrency.toUpperCase(),
      fromAmount: amount,
      exchangeRate: rateInfo.rate,
      convertedAmount: roundedConverted,
      rateSource: rateInfo.source,
      rateDate: rateInfo.effectiveDate,
      isInverse: rateInfo.isInverse,
    };
  }

  public recordConversion(params: {
    organizationId: string;
    businessId?: string | null;
    branchId?: string | null;
    sourceEntityType: string;
    sourceEntityId: string;
    fromCurrency: string;
    toCurrency: string;
    fromAmount: number;
    exchangeRate?: number;
    convertedAmount?: number;
    rateSource?: ExchangeRateSource;
    conversionPurpose?: string | null;
  }): CurrencyConversionRecord {
    let rate = params.exchangeRate;
    let converted = params.convertedAmount;
    let source = params.rateSource || "CENTRAL_BANK";
    let rateDate = new Date();

    if (rate === undefined || converted === undefined) {
      const conv = this.convertAmount({
        fromCurrency: params.fromCurrency,
        toCurrency: params.toCurrency,
        amount: params.fromAmount,
        organizationId: params.organizationId,
        businessId: params.businessId || undefined,
      });
      rate = conv.exchangeRate;
      converted = conv.convertedAmount;
      source = conv.rateSource;
      rateDate = conv.rateDate;
    }

    const record: CurrencyConversionRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId || null,
      branchId: params.branchId || null,
      sourceEntityType: params.sourceEntityType,
      sourceEntityId: params.sourceEntityId,
      fromCurrency: params.fromCurrency.toUpperCase(),
      toCurrency: params.toCurrency.toUpperCase(),
      fromAmount: Number(params.fromAmount),
      exchangeRate: rate,
      convertedAmount: converted,
      rateSource: source,
      rateDate,
      conversionPurpose: params.conversionPurpose || null,
      createdAt: new Date(),
    };

    this.currencyConversions.push(record);
    return record;
  }

  public listConversions(filters: {
    organizationId?: string;
    businessId?: string;
    sourceEntityType?: string;
    sourceEntityId?: string;
  }): CurrencyConversionRecord[] {
    let list = [...this.currencyConversions];
    if (filters.organizationId) list = list.filter((c) => c.organizationId === filters.organizationId);
    if (filters.businessId) list = list.filter((c) => c.businessId === filters.businessId);
    if (filters.sourceEntityType) list = list.filter((c) => c.sourceEntityType === filters.sourceEntityType);
    if (filters.sourceEntityId) list = list.filter((c) => c.sourceEntityId === filters.sourceEntityId);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // ==========================================================================
  // 4. CRITICAL: V5 MULTI-CURRENCY JOURNAL ENTRY INTEGRATION
  // ==========================================================================

  public postMultiCurrencyJournalEntry(params: {
    organizationId: string;
    businessId: string;
    branchId?: string | null;
    entryDate: Date;
    periodId: string;
    description: string;
    currency: string;
    exchangeRate?: number;
    lines: Array<{
      accountId: string;
      debit: number;
      credit: number;
      foreignAmount?: number;
      description?: string;
      branchId?: string | null;
      warehouseId?: string | null;
    }>;
    actorId: string;
    actorName: string;
  }): JournalEntryRecord & {
    baseAmount: number;
    exchangeRate: number;
    baseCurrency: string;
  } {
    const currency = params.currency.trim().toUpperCase();
    const isBaseCurrency = currency === "BDT";

    let rate = params.exchangeRate;
    if (rate === undefined || rate <= 0) {
      if (isBaseCurrency) {
        rate = 1.0;
      } else {
        const rateInfo = this.getExchangeRate(currency, "BDT", params.entryDate, params.organizationId, params.businessId);
        rate = rateInfo.rate;
      }
    }

    if (!params.lines || params.lines.length < 2) {
      throw new Error("Double-entry violation: Journal entry must have at least 2 lines.");
    }

    // 1. Validate Transaction Currency Double-Entry (Debit == Credit)
    const totalTxDebit = params.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
    const totalTxCredit = params.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);

    if (Math.abs(totalTxDebit - totalTxCredit) > 0.0001) {
      throw new Error(
        `Multi-Currency Double-Entry violation: Transaction currency debits (${totalTxDebit.toFixed(
          2
        )} ${currency}) must equal credits (${totalTxCredit.toFixed(2)} ${currency}).`
      );
    }

    // 2. Compute and Validate Functional Base Currency (BDT) Double-Entry (Base Debit == Base Credit)
    const baseLines = params.lines.map((l, idx) => {
      const d = Number(l.debit) || 0;
      const c = Number(l.credit) || 0;
      const baseDebit = Number((d * rate!).toFixed(4));
      const baseCredit = Number((c * rate!).toFixed(4));
      return {
        ...l,
        debit: d,
        credit: c,
        baseDebit,
        baseCredit,
        lineOrder: idx + 1,
      };
    });

    const totalBaseDebit = baseLines.reduce((s, l) => s + l.baseDebit, 0);
    const totalBaseCredit = baseLines.reduce((s, l) => s + l.baseCredit, 0);

    if (Math.abs(totalBaseDebit - totalBaseCredit) > 0.01) {
      throw new Error(
        `Multi-Currency Double-Entry violation: Converted base currency debits (${totalBaseDebit.toFixed(
          2
        )} BDT) must equal credits (${totalBaseCredit.toFixed(2)} BDT).`
      );
    }

    // 3. Post to general ledger via store (which validates period status & account ownership)
    const standardLines = baseLines.map((l) => ({
      accountId: l.accountId,
      branchId: l.branchId ?? params.branchId ?? null,
      warehouseId: l.warehouseId ?? null,
      debit: l.baseDebit,
      credit: l.baseCredit,
      description: `${l.description || params.description} [${l.debit > 0 ? l.debit : l.credit} ${currency} @ ${rate}]`,
    }));

    const baseJournal = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId ?? null,
      entryDate: params.entryDate,
      periodId: params.periodId,
      description: `${params.description} (${currency} @ ${rate})`,
      currency: "BDT",
      lines: standardLines,
      actorId: params.actorId,
      actorName: params.actorName,
    });

    const enrichedEntry = Object.assign(baseJournal, {
      baseAmount: totalBaseDebit,
      exchangeRate: rate,
      baseCurrency: "BDT",
      transactionCurrency: currency,
      transactionAmount: totalTxDebit,
    });

    return enrichedEntry;
  }

  // ==========================================================================
  // 5. FOREX GAIN / LOSS RECOGNITION (SETTLEMENT EVENT)
  // ==========================================================================

  public recognizeSettlementGainLoss(params: {
    organizationId: string;
    businessId: string;
    branchId?: string | null;
    invoiceId: string;
    sourceEntityType?: string;
    partyId?: string | null;
    partyType?: string | null;
    foreignCurrency: string;
    foreignAmount: number;
    bookingExchangeRate: number;
    settlementExchangeRate: number;
    destinationAccountId?: string;
    arAccountId?: string;
    actorId: string;
    actorName: string;
    notes?: string | null;
  }): { entry: ForexGainLossEntryRecord; journalEntryId?: string } {
    const foreignCur = params.foreignCurrency.trim().toUpperCase();
    const foreignAmt = Number(params.foreignAmount);
    const bookingRate = Number(params.bookingExchangeRate);
    const settlementRate = Number(params.settlementExchangeRate);

    const baseBookedAmount = Number((foreignAmt * bookingRate).toFixed(4));
    const baseSettledAmount = Number((foreignAmt * settlementRate).toFixed(4));
    const diff = Number((baseSettledAmount - baseBookedAmount).toFixed(4));

    // Resolve Account 7200 (Forex Gain/Loss)
    const forexAccount = store.resolveAccount(params.businessId, null, "7200");
    const destAccount = params.destinationAccountId
      ? store.accounts.find((a) => a.id === params.destinationAccountId)!
      : store.resolveAccount(params.businessId, null, "1000"); // Cash / Bank
    const arAccount = params.arAccountId
      ? store.accounts.find((a) => a.id === params.arAccountId)!
      : store.resolveAccount(params.businessId, null, "1100"); // Accounts Receivable

    let journalEntryId: string | null = null;

    // Post double-entry settlement journal including Realized Forex Gain/Loss
    if (Math.abs(diff) >= 0.0001) {
      const openPeriod = store.accountingPeriods.find(
        (p) => p.businessId === params.businessId && p.status === "open"
      );
      if (openPeriod) {
        const lines: Array<{ accountId: string; debit: number; credit: number; description: string }> = [];

        // Debit Bank for the actual converted cash collected
        lines.push({
          accountId: destAccount.id,
          debit: baseSettledAmount,
          credit: 0,
          description: `Foreign currency collection (${foreignAmt} ${foreignCur} @ ${settlementRate})`,
        });

        // Credit Accounts Receivable for the original booked amount
        lines.push({
          accountId: arAccount.id,
          debit: 0,
          credit: baseBookedAmount,
          description: `Settle receivable booked at ${bookingRate} BDT/${foreignCur}`,
        });

        if (diff > 0) {
          // GAIN: Credit Account 7200 (Normal Balance: Credit)
          lines.push({
            accountId: forexAccount.id,
            debit: 0,
            credit: diff,
            description: `Realized foreign exchange gain on ${params.invoiceId}`,
          });
        } else {
          // LOSS: Debit Account 7200
          lines.push({
            accountId: forexAccount.id,
            debit: Math.abs(diff),
            credit: 0,
            description: `Realized foreign exchange loss on ${params.invoiceId}`,
          });
        }

        const journal = store.postJournalEntry({
          organizationId: params.organizationId,
          businessId: params.businessId,
          branchId: params.branchId ?? null,
          entryDate: new Date(),
          periodId: openPeriod.id,
          description: `Settlement & Forex Gain/Loss for ${params.invoiceId}`,
          currency: "BDT",
          lines,
          actorId: params.actorId,
          actorName: params.actorName,
        });

        journalEntryId = journal.id;
      }
    }

    const entryRecord: ForexGainLossEntryRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId || null,
      sourceEntityType: params.sourceEntityType || "SALES_INVOICE",
      sourceEntityId: params.invoiceId,
      partyId: params.partyId || null,
      partyType: params.partyType || "CUSTOMER",
      journalEntryId,
      revaluationId: null,
      gainLossType: "REALIZED",
      foreignCurrency: foreignCur,
      foreignAmount: foreignAmt,
      bookingExchangeRate: bookingRate,
      settlementExchangeRate: settlementRate,
      baseBookedAmount,
      baseSettledAmount,
      gainLossBaseAmount: diff,
      glAccountId: forexAccount.id,
      notes: params.notes || `Realized Forex Gain/Loss upon settlement at ${settlementRate} vs ${bookingRate}`,
      createdAt: new Date(),
    };

    this.forexGainLossEntries.push(entryRecord);
    return { entry: entryRecord, journalEntryId: journalEntryId || undefined };
  }

  // ==========================================================================
  // 6. PERIOD-END BALANCE SHEET REVALUATION ENGINE
  // ==========================================================================

  public triggerPeriodEndRevaluation(
    params: TriggerRevaluationRequest & { actorId?: string; actorName?: string }
  ): CurrencyRevaluationRecord {
    const orgId = params.organizationId || "00000000-0000-4000-8000-000000000001";
    const bizId = params.businessId;
    const cutoff = new Date(params.cutoffDate);

    // Identify period
    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => p.businessId === bizId && p.status === "open"
      );
      if (!activePeriod) {
        throw new Error("No open accounting period found for revaluation.");
      }
      periodId = activePeriod.id;
    }

    const revalSeq = this.currencyRevaluations.filter((r) => r.businessId === bizId).length + 1;
    const revalNumber = `REV-${cutoff.getFullYear()}-${String(revalSeq).padStart(3, "0")}`;

    // Scan open foreign-currency sales invoices (foreign AR)
    const openForeignInvoices = store.salesInvoices.filter(
      (inv) =>
        inv.businessId === bizId &&
        inv.currency !== "BDT" &&
        inv.balanceAmount > 0 &&
        new Date(inv.invoiceDate) <= cutoff
    );

    const details: RevaluationDetailItem[] = [];
    let totalUnrealizedGain = 0;
    let totalUnrealizedLoss = 0;

    for (const inv of openForeignInvoices) {
      const curr = inv.currency;
      const foreignBal = inv.balanceAmount;
      const originalRate = (inv as any).exchangeRate || 1.0;
      const originalBase = Number((foreignBal * originalRate).toFixed(4));

      // Get closing spot rate as of cutoffDate
      let spotRate = originalRate;
      try {
        const spot = this.getExchangeRate(curr, "BDT", cutoff, orgId, bizId);
        spotRate = spot.rate;
      } catch {
        spotRate = originalRate;
      }

      const revaluedBase = Number((foreignBal * spotRate).toFixed(4));
      const unrealizedDiff = Number((revaluedBase - originalBase).toFixed(4));

      if (unrealizedDiff > 0) {
        totalUnrealizedGain += unrealizedDiff;
      } else {
        totalUnrealizedLoss += Math.abs(unrealizedDiff);
      }

      const arAcc = store.resolveAccount(bizId, null, "1100");
      details.push({
        accountId: arAcc.id,
        accountCode: arAcc.code,
        accountName: `AR - Foreign (${curr})`,
        foreignCurrency: curr,
        foreignBalance: foreignBal,
        originalBookingRate: originalRate,
        closingExchangeRate: spotRate,
        originalBaseAmount: originalBase,
        revaluedBaseAmount: revaluedBase,
        unrealizedGainLossBase: unrealizedDiff,
      });
    }

    const netUnrealized = Number((totalUnrealizedGain - totalUnrealizedLoss).toFixed(4));
    const shouldPost = params.autoPost !== false;

    let postedJournalId: string | null = null;
    let reversalJournalId: string | null = null;

    if (shouldPost && details.length > 0 && Math.abs(netUnrealized) > 0.0001) {
      const forexAcc = store.resolveAccount(bizId, null, "7200");
      const arAcc = store.resolveAccount(bizId, null, "1100");

      // 1. Post adjusting journal entry at period end
      const adjustingLines =
        netUnrealized > 0
          ? [
              {
                accountId: arAcc.id,
                debit: netUnrealized,
                credit: 0,
                description: `Unrealized Forex Gain adjustment on foreign AR as of ${cutoff.toISOString().split("T")[0]}`,
              },
              {
                accountId: forexAcc.id,
                debit: 0,
                credit: netUnrealized,
                description: `Unrealized Forex Gain recognized in Account 7200`,
              },
            ]
          : [
              {
                accountId: forexAcc.id,
                debit: Math.abs(netUnrealized),
                credit: 0,
                description: `Unrealized Forex Loss recognized in Account 7200`,
              },
              {
                accountId: arAcc.id,
                debit: 0,
                credit: Math.abs(netUnrealized),
                description: `Unrealized Forex Loss adjustment on foreign AR as of ${cutoff.toISOString().split("T")[0]}`,
              },
            ];

      const adjJournal = store.postJournalEntry({
        organizationId: orgId,
        businessId: bizId,
        entryDate: cutoff,
        periodId: periodId!,
        description: `Period-End Revaluation ${revalNumber} adjustments`,
        currency: "BDT",
        lines: adjustingLines,
        actorId: params.actorId || "system",
        actorName: params.actorName || "Currency Revaluation Engine",
      });
      postedJournalId = adjJournal.id;

      // 2. Automatically generate reversal entry for day 1 of the following period
      const nextDay = new Date(cutoff.getTime() + 24 * 60 * 60 * 1000);
      const reversalLines = adjustingLines.map((l) => ({
        accountId: l.accountId,
        debit: l.credit,
        credit: l.debit,
        description: `Auto-reversal of ${revalNumber}: ${l.description}`,
      }));

      const revJournal = store.postJournalEntry({
        organizationId: orgId,
        businessId: bizId,
        entryDate: nextDay,
        periodId: periodId!,
        description: `Auto-reversal of Revaluation ${revalNumber}`,
        currency: "BDT",
        lines: reversalLines,
        actorId: params.actorId || "system",
        actorName: params.actorName || "Currency Revaluation Engine",
      });
      reversalJournalId = revJournal.id;

      // Log into forex_gain_loss_entries as UNREALIZED
      this.forexGainLossEntries.push({
        id: crypto.randomUUID(),
        organizationId: orgId,
        businessId: bizId,
        branchId: null,
        sourceEntityType: "PERIOD_REVALUATION",
        sourceEntityId: revalNumber,
        partyId: null,
        partyType: null,
        journalEntryId: postedJournalId,
        revaluationId: null,
        gainLossType: "UNREALIZED",
        foreignCurrency: "USD",
        foreignAmount: details.reduce((s, d) => s + d.foreignBalance, 0),
        bookingExchangeRate: details[0]?.originalBookingRate || 1.0,
        settlementExchangeRate: details[0]?.closingExchangeRate || 1.0,
        baseBookedAmount: details.reduce((s, d) => s + d.originalBaseAmount, 0),
        baseSettledAmount: details.reduce((s, d) => s + d.revaluedBaseAmount, 0),
        gainLossBaseAmount: netUnrealized,
        glAccountId: forexAcc.id,
        notes: `Unrealized balance sheet revaluation ${revalNumber} as of ${cutoff.toISOString().split("T")[0]}`,
        createdAt: new Date(),
      });
    }

    const revalRecord: CurrencyRevaluationRecord = {
      id: crypto.randomUUID(),
      organizationId: orgId,
      businessId: bizId,
      revaluationNumber: revalNumber,
      accountingPeriodId: periodId,
      cutoffDate: cutoff,
      status: shouldPost ? "POSTED" : "DRAFT",
      totalAccountsRevalued: details.length,
      totalUnrealizedGainBase: Number(totalUnrealizedGain.toFixed(4)),
      totalUnrealizedLossBase: Number(totalUnrealizedLoss.toFixed(4)),
      netUnrealizedGainLossBase: netUnrealized,
      journalEntryId: postedJournalId,
      reversalJournalEntryId: reversalJournalId,
      revaluedBy: params.revaluedBy || params.actorName || "System",
      approvedBy: shouldPost ? params.actorName || "System" : null,
      postedAt: shouldPost ? new Date() : null,
      createdAt: new Date(),
      details,
    };

    this.currencyRevaluations.push(revalRecord);
    return revalRecord;
  }

  public getRevaluation(id: string): CurrencyRevaluationRecord | undefined {
    return this.currencyRevaluations.find((r) => r.id === id);
  }

  public listRevaluations(businessId?: string, organizationId?: string): CurrencyRevaluationRecord[] {
    let list = [...this.currencyRevaluations];
    if (organizationId) list = list.filter((r) => r.organizationId === organizationId);
    if (businessId) list = list.filter((r) => r.businessId === businessId);
    return list.sort((a, b) => new Date(b.cutoffDate).getTime() - new Date(a.cutoffDate).getTime());
  }

  // ==========================================================================
  // 7. MULTI-CURRENCY REPORTING
  // ==========================================================================

  public getForexGainLossReport(filters: ForexGainLossReportQuery): ForexGainLossReportResponse {
    let entries = [...this.forexGainLossEntries];

    if (filters.organizationId) {
      entries = entries.filter((e) => e.organizationId === filters.organizationId);
    }
    if (filters.businessId) {
      entries = entries.filter((e) => e.businessId === filters.businessId);
    }
    if (filters.gainLossType) {
      entries = entries.filter((e) => e.gainLossType === filters.gainLossType);
    }
    if (filters.currency) {
      entries = entries.filter((e) => e.foreignCurrency === filters.currency!.toUpperCase());
    }
    if (filters.startDate) {
      const s = new Date(filters.startDate);
      entries = entries.filter((e) => new Date(e.createdAt) >= s);
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      entries = entries.filter((e) => new Date(e.createdAt) <= end);
    }

    let totalRealizedGain = 0;
    let totalRealizedLoss = 0;
    let totalUnrealizedGain = 0;
    let totalUnrealizedLoss = 0;

    for (const entry of entries) {
      const diff = entry.gainLossBaseAmount;
      if (entry.gainLossType === "REALIZED") {
        if (diff > 0) totalRealizedGain += diff;
        else totalRealizedLoss += Math.abs(diff);
      } else {
        if (diff > 0) totalUnrealizedGain += diff;
        else totalUnrealizedLoss += Math.abs(diff);
      }
    }

    return {
      organizationId: filters.organizationId,
      businessId: filters.businessId,
      baseCurrency: "BDT",
      startDate: filters.startDate,
      endDate: filters.endDate,
      totalRealizedGain: Number(totalRealizedGain.toFixed(4)),
      totalRealizedLoss: Number(totalRealizedLoss.toFixed(4)),
      netRealizedGainLoss: Number((totalRealizedGain - totalRealizedLoss).toFixed(4)),
      totalUnrealizedGain: Number(totalUnrealizedGain.toFixed(4)),
      totalUnrealizedLoss: Number(totalUnrealizedLoss.toFixed(4)),
      netUnrealizedGainLoss: Number((totalUnrealizedGain - totalUnrealizedLoss).toFixed(4)),
      totalNetForexGainLoss: Number(
        (totalRealizedGain - totalRealizedLoss + (totalUnrealizedGain - totalUnrealizedLoss)).toFixed(4)
      ),
      entries,
    };
  }
}

export const currencyManager = CurrencyManager.getInstance();
