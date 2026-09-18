export type PeriodClosingType = "MONTH_END" | "QUARTER_END" | "YEAR_END";
export type PeriodClosingStatus = "CLOSED" | "LOCKED" | "REOPENED";
export type BankStatementStatus = "DRAFT" | "IMPORTED" | "RECONCILED" | "CANCELLED";
export type BankReconciliationStatus = "DRAFT" | "RECONCILED" | "LOCKED" | "CANCELLED";
export type BankStatementLineMatchStatus = "UNMATCHED" | "MATCHED" | "MANUALLY_CLEARED";

export interface AccountPeriodBalanceRecord {
  id: string;
  organizationId: string;
  businessId: string;
  periodId: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  normalBalance: "DEBIT" | "CREDIT";
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
  netBalance: number;
  lastCalculatedAt: Date;
}

export interface PeriodClosingSnapshotRecord {
  id: string;
  organizationId: string;
  businessId: string;
  periodId: string;
  periodName: string;
  closingType: PeriodClosingType;
  status: PeriodClosingStatus;
  totalRevenue: number;
  totalCogs: number;
  totalExpense: number;
  netProfitLoss: number;
  retainedEarningsEntryId?: string | null;
  closedBy: string;
  closedByName: string;
  closedAt: Date;
  notes?: string | null;
  reopenedBy?: string | null;
  reopenedByName?: string | null;
  reopenedAt?: Date | null;
  reopenReason?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BankStatementLineRecord {
  id: string;
  bankStatementId: string;
  transactionDate: Date;
  valueDate?: Date | null;
  description: string;
  reference?: string | null;
  amount: number; // Positive = credit/deposit, negative = debit/withdrawal
  matchStatus: BankStatementLineMatchStatus;
  matchedJournalLineId?: string | null;
  reconciliationId?: string | null;
  reconciledAt?: Date | null;
  lineOrder: number;
}

export interface BankStatementRecord {
  id: string;
  organizationId: string;
  businessId: string;
  bankAccountId: string;
  statementNumber: string;
  startDate: Date;
  endDate: Date;
  openingBalance: number;
  closingBalance: number;
  status: BankStatementStatus;
  lines: BankStatementLineRecord[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BankReconciliationRecord {
  id: string;
  organizationId: string;
  businessId: string;
  bankAccountId: string;
  statementId?: string | null;
  reconciliationNumber: string;
  statementDate: Date;
  statementEndingBalance: number;
  glEndingBalance: number;
  reconciledBalance: number;
  difference: number;
  status: BankReconciliationStatus;
  reconciledBy?: string | null;
  reconciledByName?: string | null;
  reconciledAt?: Date | null;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface GeneralLedgerLineView {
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
  runningBalance: number;
}

export interface GeneralLedgerReport {
  businessId: string;
  accountId?: string;
  accountCode?: string;
  accountName?: string;
  periodId?: string;
  fromDate?: Date;
  toDate?: Date;
  openingBalance: number;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  lines: GeneralLedgerLineView[];
  pagination: {
    totalItems: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface TrialBalanceItem {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  normalBalance: "DEBIT" | "CREDIT";
  openingBalance: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
  netBalance: number;
}

export interface TrialBalanceReport {
  businessId: string;
  periodId?: string;
  asOfDate: Date;
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  difference: number;
  items: TrialBalanceItem[];
  source?: "MATERIALIZED_AGGREGATION" | "TRANSACTION_LEDGER";
}

export interface ProfitLossReport {
  businessId: string;
  periodId?: string;
  fromDate: Date;
  toDate: Date;
  revenue: {
    items: { accountId: string; code: string; name: string; amount: number }[];
    total: number;
  };
  costOfGoodsSold: {
    items: { accountId: string; code: string; name: string; amount: number }[];
    total: number;
  };
  grossProfit: number;
  grossMarginPercentage: number;
  operatingExpenses: {
    items: { accountId: string; code: string; name: string; amount: number }[];
    total: number;
  };
  operatingIncome: number;
  netProfitLoss: number;
}

export interface BalanceSheetReport {
  businessId: string;
  asOfDate: Date;
  assets: {
    currentAssets: { items: { accountId: string; code: string; name: string; amount: number }[]; total: number };
    nonCurrentAssets: { items: { accountId: string; code: string; name: string; amount: number }[]; total: number };
    totalAssets: number;
  };
  liabilities: {
    currentLiabilities: { items: { accountId: string; code: string; name: string; amount: number }[]; total: number };
    nonCurrentLiabilities: { items: { accountId: string; code: string; name: string; amount: number }[]; total: number };
    totalLiabilities: number;
  };
  equity: {
    items: { accountId: string; code: string; name: string; amount: number }[];
    currentPeriodEarnings: number;
    totalEquity: number;
  };
  totalLiabilitiesAndEquity: number;
  isBalanced: boolean;
  difference: number;
}

export interface CashFlowReport {
  businessId: string;
  method: "DIRECT" | "INDIRECT";
  fromDate: Date;
  toDate: Date;
  openingCash: number;
  operatingActivities: {
    items: { label: string; amount: number }[];
    netOperatingCashFlow: number;
  };
  investingActivities: {
    items: { label: string; amount: number }[];
    netInvestingCashFlow: number;
  };
  financingActivities: {
    items: { label: string; amount: number }[];
    netFinancingCashFlow: number;
  };
  netCashIncreaseDecrease: number;
  closingCash: number;
  reconciledCashDifference: number;
}
