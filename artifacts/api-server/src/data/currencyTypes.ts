export type CurrencyPairStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
export type ExchangeRateSource = "CENTRAL_BANK" | "MANUAL" | "API_FEED" | "COMMERCIAL_BANK";
export type RevaluationStatus = "DRAFT" | "POSTED" | "REVERSED";
export type ForexGainLossType = "REALIZED" | "UNREALIZED";

export interface CurrencyItem {
  code: string;
  name: string;
  minorUnit: number;
  symbol: string;
  isBase: boolean;
  active: boolean;
  isoNumericCode?: string;
  exchangeRateRounding?: number;
  displayFormat?: string;
  isOperatingCurrency?: boolean;
  updatedAt?: Date;
}

export interface ExchangeRateItem {
  id: string;
  organizationId: string;
  businessId?: string | null;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  inverseRate: number;
  source: ExchangeRateSource;
  sourceReference?: string | null;
  effectiveDate: Date;
  expiryDate?: Date | null;
  status: CurrencyPairStatus;
  createdBy?: string | null;
  createdAt: Date;
}

export interface CurrencyConversionRecord {
  id: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  sourceEntityType: string;
  sourceEntityId: string;
  fromCurrency: string;
  toCurrency: string;
  fromAmount: number;
  exchangeRate: number;
  convertedAmount: number;
  rateSource: ExchangeRateSource;
  rateDate: Date;
  conversionPurpose?: string | null;
  createdAt: Date;
}

export interface RevaluationDetailItem {
  accountId: string;
  accountCode: string;
  accountName: string;
  foreignCurrency: string;
  foreignBalance: number;
  originalBookingRate: number;
  closingExchangeRate: number;
  originalBaseAmount: number;
  revaluedBaseAmount: number;
  unrealizedGainLossBase: number;
}

export interface CurrencyRevaluationRecord {
  id: string;
  organizationId: string;
  businessId: string;
  revaluationNumber: string;
  accountingPeriodId?: string | null;
  cutoffDate: Date;
  status: RevaluationStatus;
  totalAccountsRevalued: number;
  totalUnrealizedGainBase: number;
  totalUnrealizedLossBase: number;
  netUnrealizedGainLossBase: number;
  journalEntryId?: string | null;
  reversalJournalEntryId?: string | null;
  revaluedBy?: string | null;
  approvedBy?: string | null;
  postedAt?: Date | null;
  createdAt: Date;
  details?: RevaluationDetailItem[];
}

export interface ForexGainLossEntryRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId?: string | null;
  sourceEntityType: string;
  sourceEntityId: string;
  partyId?: string | null;
  partyType?: string | null;
  journalEntryId?: string | null;
  revaluationId?: string | null;
  gainLossType: ForexGainLossType;
  foreignCurrency: string;
  foreignAmount: number;
  bookingExchangeRate: number;
  settlementExchangeRate: number;
  baseBookedAmount: number;
  baseSettledAmount: number;
  gainLossBaseAmount: number;
  glAccountId?: string | null;
  notes?: string | null;
  createdAt: Date;
}

export interface ConvertAmountRequest {
  fromCurrency: string;
  toCurrency: string;
  amount: number;
  organizationId?: string;
  businessId?: string;
  date?: string | Date;
}

export interface ConvertAmountResult {
  fromCurrency: string;
  toCurrency: string;
  fromAmount: number;
  exchangeRate: number;
  convertedAmount: number;
  rateSource: ExchangeRateSource;
  rateDate: Date;
  isInverse: boolean;
}

export interface TriggerRevaluationRequest {
  organizationId?: string;
  businessId: string;
  periodId?: string;
  cutoffDate: string | Date;
  autoPost?: boolean;
  revaluedBy?: string;
  notes?: string;
}

export interface ForexGainLossReportQuery {
  organizationId?: string;
  businessId?: string;
  startDate?: string;
  endDate?: string;
  gainLossType?: ForexGainLossType;
  currency?: string;
}

export interface ForexGainLossReportResponse {
  organizationId?: string;
  businessId?: string;
  baseCurrency: string;
  startDate?: string;
  endDate?: string;
  totalRealizedGain: number;
  totalRealizedLoss: number;
  netRealizedGainLoss: number;
  totalUnrealizedGain: number;
  totalUnrealizedLoss: number;
  netUnrealizedGainLoss: number;
  totalNetForexGainLoss: number;
  entries: ForexGainLossEntryRecord[];
}
