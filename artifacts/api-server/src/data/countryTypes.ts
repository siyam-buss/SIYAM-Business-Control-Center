/**
 * Multi-Country Types & Interfaces (V10 Sub-Module 6)
 */

export type AccountingStandardType =
  | "BFRS"
  | "IFRS"
  | "US_GAAP"
  | "UK_GAAP"
  | "SFRS";

export type TaxFrameworkType =
  | "VAT"
  | "GST"
  | "SALES_TAX"
  | "NONE";

export type NumberSystemType =
  | "LAKH_CRORE"
  | "MILLION_BILLION";

export type DateFormatType =
  | "DD_MM_YYYY"
  | "MM_DD_YYYY"
  | "YYYY_MM_DD";

export type SubdivisionType =
  | "DIVISION"
  | "DISTRICT"
  | "STATE"
  | "PROVINCE"
  | "EMIRATE";

export interface CountryItem {
  code: string; // ISO 3166-1 alpha-2, e.g. 'BD', 'AE', 'GB', 'SG', 'US'
  alpha3Code: string; // ISO 3166-1 alpha-3, e.g. 'BGD', 'ARE', 'GBR'
  numericCode?: string; // e.g. '050'
  name: string; // e.g. 'Bangladesh'
  officialName?: string;
  defaultCurrencyCode: string; // e.g. 'BDT', 'AED', 'GBP', 'SGD', 'USD'
  defaultTimezone: string; // e.g. 'Asia/Dhaka'
  defaultLanguageCode: string; // e.g. 'bn', 'en-US'
  phoneCountryCode?: string; // e.g. '+880'
  isOperatingCountry: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CountryLocalizationRule {
  id: string;
  countryCode: string;
  dateFormat: DateFormatType;
  timeFormat: "12H" | "24H";
  numberSystem: NumberSystemType;
  decimalSeparator: string;
  thousandSeparator: string;
  addressFormat: string;
  weekends: string[]; // e.g. ["FRIDAY", "SATURDAY"] or ["SATURDAY", "SUNDAY"]
  workingHoursPerWeek: number; // e.g. 48.00, 40.00
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CountryAccountingStandard {
  id: string;
  countryCode: string;
  primaryStandard: AccountingStandardType;
  localStandardName?: string;
  statutoryFiscalYearStartMonth: number; // 1-12 (e.g. 7 for July in BD, 4 for April in UK, 1 for Jan)
  statutoryFiscalYearStartDay: number; // e.g. 1
  fiscalYearNaming: "CALENDAR" | "SPLIT_YEAR";
  mandatoryStatementTypes: string[]; // ["BALANCE_SHEET", "PROFIT_LOSS", "CASH_FLOW", "CHANGES_IN_EQUITY"]
  mandatoryInventoryValuation: "FIFO" | "WEIGHTED_AVERAGE" | "SPECIFIC_IDENTIFICATION";
  depreciationMethodDefault: string; // "STRAIGHT_LINE" | "MACRS_STRAIGHT_LINE"
  statutoryRetentionYears: number; // e.g. 7, 5, 6
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CountryTaxFramework {
  id: string;
  countryCode: string;
  taxSystemType: TaxFrameworkType;
  taxAuthorityName: string; // e.g. 'National Board of Revenue (NBR)'
  taxAuthorityCode: string; // e.g. 'NBR', 'FTA', 'HMRC', 'IRAS', 'IRS'
  taxIdentificationLabel: string; // e.g. 'BIN / TIN', 'TRN', 'VAT Registration Number'
  taxIdentificationRegex?: string;
  standardTaxRate: number; // e.g. 15.00 for BD, 5.00 for AE, 20.00 for GB, 9.00 for SG, 0.00 for US
  withholdingTaxApplicable: boolean;
  withholdingStandardRate?: number; // e.g. 5.00 for BD AIT (Advance Income Tax / Source Tax)
  electronicInvoicingMandate: boolean;
  invoiceNamingConvention?: string; // e.g. 'Mushak 6.3', 'Tax Invoice', 'VAT Invoice'
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CountrySubdivision {
  id: string;
  countryCode: string;
  code: string; // e.g. 'BD-DHA', 'AE-DXB', 'US-CA'
  name: string; // e.g. 'Dhaka Division', 'Dubai', 'California'
  type: SubdivisionType;
  parentSubdivisionId?: string | null;
  isActive: boolean;
  createdAt?: Date;
}

export interface OrganizationCountrySetting {
  id: string;
  organizationId: string;
  countryCode: string;
  isPrimaryCountry: boolean;
  localRegistrationNumber?: string;
  localTaxIdentifier?: string;
  customFiscalYearStartMonth?: number | null;
  customAccountingStandard?: AccountingStandardType | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type TransactionTaxType =
  | "STANDARD"
  | "ZERO_RATED"
  | "EXEMPT"
  | "REVERSE_CHARGE"
  | "WITHHOLDING";

export interface CalculateTaxRequest {
  countryCode?: string;
  amount: number;
  transactionType?: TransactionTaxType;
  customTaxRate?: number;
  isExport?: boolean;
  isTaxExempt?: boolean;
  applyWithholding?: boolean;
  withholdingRate?: number;
  partyTaxIdentifier?: string;
}

export interface CalculateTaxResponse {
  countryCode: string;
  taxSystemType: TaxFrameworkType;
  taxAuthorityName: string;
  taxAuthorityCode: string;
  transactionType: TransactionTaxType;
  taxableBaseAmount: number;
  appliedTaxRate: number; // percentage, e.g. 15
  taxAmount: number;
  grossAmount: number; // taxableBaseAmount + taxAmount
  isWithholdingApplicable: boolean;
  withholdingTaxRate: number;
  withholdingTaxAmount: number;
  netPayableAmount: number; // grossAmount - withholdingTaxAmount (if withholding applies)
  invoiceNamingConvention: string;
  isZeroRated: boolean;
  isExempt: boolean;
  validationMessages: string[];
}

export interface CountryDetailsResponse {
  country: CountryItem;
  localization: CountryLocalizationRule;
  accountingStandard: CountryAccountingStandard;
  taxFramework: CountryTaxFramework;
  subdivisionsCount: number;
}
