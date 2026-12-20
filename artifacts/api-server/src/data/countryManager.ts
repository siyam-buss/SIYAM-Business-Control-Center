import crypto from "node:crypto";
import { store } from "./store";
import {
  CountryItem,
  CountryLocalizationRule,
  CountryAccountingStandard,
  CountryTaxFramework,
  CountrySubdivision,
  OrganizationCountrySetting,
  CalculateTaxRequest,
  CalculateTaxResponse,
  CountryDetailsResponse,
  SubdivisionType,
  TransactionTaxType,
} from "./countryTypes";

export class CountryManager {
  private static instance: CountryManager | null = null;

  public countries: Map<string, CountryItem> = new Map();
  public localizationRules: Map<string, CountryLocalizationRule> = new Map();
  public accountingStandards: Map<string, CountryAccountingStandard> = new Map();
  public taxFrameworks: Map<string, CountryTaxFramework> = new Map();
  public subdivisions: CountrySubdivision[] = [];
  public organizationCountrySettings: OrganizationCountrySetting[] = [];

  private constructor() {
    this.initializeBaselineCountries();
    this.initializeBaselineLocalization();
    this.initializeBaselineAccountingStandards();
    this.initializeBaselineTaxFrameworks();
    this.initializeBaselineSubdivisions();
    this.initializeBaselineOrgSettings();
  }

  public static getInstance(): CountryManager {
    if (!CountryManager.instance) {
      CountryManager.instance = new CountryManager();
    }
    return CountryManager.instance;
  }

  // ==========================================================================
  // 1. BASELINE SEEDING
  // ==========================================================================

  private initializeBaselineCountries(): void {
    const list: CountryItem[] = [
      {
        code: "BD",
        alpha3Code: "BGD",
        numericCode: "050",
        name: "Bangladesh",
        officialName: "People's Republic of Bangladesh",
        defaultCurrencyCode: "BDT",
        defaultTimezone: "Asia/Dhaka",
        defaultLanguageCode: "bn",
        phoneCountryCode: "+880",
        isOperatingCountry: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        code: "US",
        alpha3Code: "USA",
        numericCode: "840",
        name: "United States",
        officialName: "United States of America",
        defaultCurrencyCode: "USD",
        defaultTimezone: "America/New_York",
        defaultLanguageCode: "en-US",
        phoneCountryCode: "+1",
        isOperatingCountry: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        code: "GB",
        alpha3Code: "GBR",
        numericCode: "826",
        name: "United Kingdom",
        officialName: "United Kingdom of Great Britain and Northern Ireland",
        defaultCurrencyCode: "GBP",
        defaultTimezone: "Europe/London",
        defaultLanguageCode: "en-GB",
        phoneCountryCode: "+44",
        isOperatingCountry: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        code: "AE",
        alpha3Code: "ARE",
        numericCode: "784",
        name: "United Arab Emirates",
        officialName: "United Arab Emirates",
        defaultCurrencyCode: "AED",
        defaultTimezone: "Asia/Dubai",
        defaultLanguageCode: "ar-AE",
        phoneCountryCode: "+971",
        isOperatingCountry: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        code: "SG",
        alpha3Code: "SGP",
        numericCode: "702",
        name: "Singapore",
        officialName: "Republic of Singapore",
        defaultCurrencyCode: "SGD",
        defaultTimezone: "Asia/Singapore",
        defaultLanguageCode: "en-SG",
        phoneCountryCode: "+65",
        isOperatingCountry: true,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    for (const item of list) {
      this.countries.set(item.code.toUpperCase(), item);
    }
  }

  private initializeBaselineLocalization(): void {
    const list: CountryLocalizationRule[] = [
      {
        id: "loc-rule-bd",
        countryCode: "BD",
        dateFormat: "DD_MM_YYYY",
        timeFormat: "12H",
        numberSystem: "LAKH_CRORE",
        decimalSeparator: ".",
        thousandSeparator: ",",
        addressFormat: "VILLAGE_THANA_DISTRICT_DIVISION",
        weekends: ["FRIDAY", "SATURDAY"],
        workingHoursPerWeek: 48.0,
      },
      {
        id: "loc-rule-us",
        countryCode: "US",
        dateFormat: "MM_DD_YYYY",
        timeFormat: "12H",
        numberSystem: "MILLION_BILLION",
        decimalSeparator: ".",
        thousandSeparator: ",",
        addressFormat: "STREET_CITY_STATE_ZIP",
        weekends: ["SATURDAY", "SUNDAY"],
        workingHoursPerWeek: 40.0,
      },
      {
        id: "loc-rule-gb",
        countryCode: "GB",
        dateFormat: "DD_MM_YYYY",
        timeFormat: "24H",
        numberSystem: "MILLION_BILLION",
        decimalSeparator: ".",
        thousandSeparator: ",",
        addressFormat: "STREET_TOWN_COUNTY_POSTCODE",
        weekends: ["SATURDAY", "SUNDAY"],
        workingHoursPerWeek: 37.5,
      },
      {
        id: "loc-rule-ae",
        countryCode: "AE",
        dateFormat: "DD_MM_YYYY",
        timeFormat: "12H",
        numberSystem: "MILLION_BILLION",
        decimalSeparator: ".",
        thousandSeparator: ",",
        addressFormat: "BUILDING_STREET_EMIRATE",
        weekends: ["SATURDAY", "SUNDAY"],
        workingHoursPerWeek: 48.0,
      },
      {
        id: "loc-rule-sg",
        countryCode: "SG",
        dateFormat: "DD_MM_YYYY",
        timeFormat: "24H",
        numberSystem: "MILLION_BILLION",
        decimalSeparator: ".",
        thousandSeparator: ",",
        addressFormat: "POSTAL_BLOCK_STREET",
        weekends: ["SATURDAY", "SUNDAY"],
        workingHoursPerWeek: 44.0,
      },
    ];

    for (const item of list) {
      this.localizationRules.set(item.countryCode.toUpperCase(), item);
    }
  }

  private initializeBaselineAccountingStandards(): void {
    const list: CountryAccountingStandard[] = [
      {
        id: "acc-std-bd",
        countryCode: "BD",
        primaryStandard: "BFRS",
        localStandardName: "Bangladesh Financial Reporting Standards (BFRS / BAS)",
        statutoryFiscalYearStartMonth: 7, // July
        statutoryFiscalYearStartDay: 1,
        fiscalYearNaming: "SPLIT_YEAR",
        mandatoryStatementTypes: ["BALANCE_SHEET", "PROFIT_LOSS", "CASH_FLOW", "CHANGES_IN_EQUITY"],
        mandatoryInventoryValuation: "FIFO",
        depreciationMethodDefault: "STRAIGHT_LINE",
        statutoryRetentionYears: 7,
      },
      {
        id: "acc-std-us",
        countryCode: "US",
        primaryStandard: "US_GAAP",
        localStandardName: "US Generally Accepted Accounting Principles (US GAAP)",
        statutoryFiscalYearStartMonth: 1, // January
        statutoryFiscalYearStartDay: 1,
        fiscalYearNaming: "CALENDAR",
        mandatoryStatementTypes: ["BALANCE_SHEET", "INCOME_STATEMENT", "CASH_FLOW", "STOCKHOLDERS_EQUITY"],
        mandatoryInventoryValuation: "FIFO",
        depreciationMethodDefault: "MACRS_STRAIGHT_LINE",
        statutoryRetentionYears: 7,
      },
      {
        id: "acc-std-gb",
        countryCode: "GB",
        primaryStandard: "UK_GAAP",
        localStandardName: "UK GAAP (FRS 102)",
        statutoryFiscalYearStartMonth: 4, // April
        statutoryFiscalYearStartDay: 6,
        fiscalYearNaming: "SPLIT_YEAR",
        mandatoryStatementTypes: ["BALANCE_SHEET", "PROFIT_LOSS", "CASH_FLOW", "CHANGES_IN_EQUITY"],
        mandatoryInventoryValuation: "FIFO",
        depreciationMethodDefault: "STRAIGHT_LINE",
        statutoryRetentionYears: 6,
      },
      {
        id: "acc-std-ae",
        countryCode: "AE",
        primaryStandard: "IFRS",
        localStandardName: "International Financial Reporting Standards (IFRS)",
        statutoryFiscalYearStartMonth: 1, // January
        statutoryFiscalYearStartDay: 1,
        fiscalYearNaming: "CALENDAR",
        mandatoryStatementTypes: ["BALANCE_SHEET", "STATEMENT_OF_COMPREHENSIVE_INCOME", "CASH_FLOW", "CHANGES_IN_EQUITY"],
        mandatoryInventoryValuation: "WEIGHTED_AVERAGE",
        depreciationMethodDefault: "STRAIGHT_LINE",
        statutoryRetentionYears: 5,
      },
      {
        id: "acc-std-sg",
        countryCode: "SG",
        primaryStandard: "SFRS",
        localStandardName: "Singapore Financial Reporting Standards (SFRS)",
        statutoryFiscalYearStartMonth: 1, // January
        statutoryFiscalYearStartDay: 1,
        fiscalYearNaming: "CALENDAR",
        mandatoryStatementTypes: ["BALANCE_SHEET", "PROFIT_LOSS", "CASH_FLOW", "CHANGES_IN_EQUITY"],
        mandatoryInventoryValuation: "FIFO",
        depreciationMethodDefault: "STRAIGHT_LINE",
        statutoryRetentionYears: 5,
      },
    ];

    for (const item of list) {
      this.accountingStandards.set(item.countryCode.toUpperCase(), item);
    }
  }

  private initializeBaselineTaxFrameworks(): void {
    const list: CountryTaxFramework[] = [
      {
        id: "tax-fw-bd",
        countryCode: "BD",
        taxSystemType: "VAT",
        taxAuthorityName: "National Board of Revenue (NBR)",
        taxAuthorityCode: "NBR",
        taxIdentificationLabel: "BIN / TIN",
        taxIdentificationRegex: "^[0-9]{9,13}$",
        standardTaxRate: 15.0,
        withholdingTaxApplicable: true,
        withholdingStandardRate: 5.0, // Standard 5% Advance Income Tax (AIT / Source Tax)
        electronicInvoicingMandate: true,
        invoiceNamingConvention: "Mushak 6.3",
      },
      {
        id: "tax-fw-us",
        countryCode: "US",
        taxSystemType: "SALES_TAX",
        taxAuthorityName: "Internal Revenue Service (IRS) & State Revenue Departments",
        taxAuthorityCode: "IRS",
        taxIdentificationLabel: "EIN / SSN",
        taxIdentificationRegex: "^[0-9]{2}-[0-9]{7}$",
        standardTaxRate: 0.0, // State-dependent, base 0%
        withholdingTaxApplicable: true,
        withholdingStandardRate: 7.0,
        electronicInvoicingMandate: false,
        invoiceNamingConvention: "Sales Tax Invoice",
      },
      {
        id: "tax-fw-gb",
        countryCode: "GB",
        taxSystemType: "VAT",
        taxAuthorityName: "HM Revenue & Customs (HMRC)",
        taxAuthorityCode: "HMRC",
        taxIdentificationLabel: "VAT Registration Number",
        taxIdentificationRegex: "^GB[0-9]{9}$",
        standardTaxRate: 20.0,
        withholdingTaxApplicable: false,
        electronicInvoicingMandate: true,
        invoiceNamingConvention: "VAT Invoice",
      },
      {
        id: "tax-fw-ae",
        countryCode: "AE",
        taxSystemType: "VAT",
        taxAuthorityName: "Federal Tax Authority (FTA)",
        taxAuthorityCode: "FTA",
        taxIdentificationLabel: "TRN (Tax Registration Number)",
        taxIdentificationRegex: "^[0-9]{15}$",
        standardTaxRate: 5.0,
        withholdingTaxApplicable: false,
        electronicInvoicingMandate: true,
        invoiceNamingConvention: "Tax Invoice",
      },
      {
        id: "tax-fw-sg",
        countryCode: "SG",
        taxSystemType: "GST",
        taxAuthorityName: "Inland Revenue Authority of Singapore (IRAS)",
        taxAuthorityCode: "IRAS",
        taxIdentificationLabel: "UEN / GST Registration Number",
        taxIdentificationRegex: "^[0-9]{8,9}[A-Z]$",
        standardTaxRate: 9.0,
        withholdingTaxApplicable: true,
        withholdingStandardRate: 10.0,
        electronicInvoicingMandate: true,
        invoiceNamingConvention: "Tax Invoice",
      },
    ];

    for (const item of list) {
      this.taxFrameworks.set(item.countryCode.toUpperCase(), item);
    }
  }

  private initializeBaselineSubdivisions(): void {
    const list: CountrySubdivision[] = [
      // Bangladesh 8 Divisions
      { id: "subdiv-bd-dha", countryCode: "BD", code: "BD-DHA", name: "Dhaka Division", type: "DIVISION", isActive: true },
      { id: "subdiv-bd-ctg", countryCode: "BD", code: "BD-CTG", name: "Chattogram Division", type: "DIVISION", isActive: true },
      { id: "subdiv-bd-raj", countryCode: "BD", code: "BD-RAJ", name: "Rajshahi Division", type: "DIVISION", isActive: true },
      { id: "subdiv-bd-khu", countryCode: "BD", code: "BD-KHU", name: "Khulna Division", type: "DIVISION", isActive: true },
      { id: "subdiv-bd-bar", countryCode: "BD", code: "BD-BAR", name: "Barishal Division", type: "DIVISION", isActive: true },
      { id: "subdiv-bd-syl", countryCode: "BD", code: "BD-SYL", name: "Sylhet Division", type: "DIVISION", isActive: true },
      { id: "subdiv-bd-ran", countryCode: "BD", code: "BD-RAN", name: "Rangpur Division", type: "DIVISION", isActive: true },
      { id: "subdiv-bd-mym", countryCode: "BD", code: "BD-MYM", name: "Mymensingh Division", type: "DIVISION", isActive: true },

      // Key Bangladesh Districts
      { id: "subdiv-bd-dist-dha", countryCode: "BD", code: "BD-13", name: "Dhaka District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-dha", isActive: true },
      { id: "subdiv-bd-dist-gaz", countryCode: "BD", code: "BD-18", name: "Gazipur District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-dha", isActive: true },
      { id: "subdiv-bd-dist-nar", countryCode: "BD", code: "BD-40", name: "Narayanganj District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-dha", isActive: true },
      { id: "subdiv-bd-dist-ctg", countryCode: "BD", code: "BD-10", name: "Chattogram District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-ctg", isActive: true },
      { id: "subdiv-bd-dist-cox", countryCode: "BD", code: "BD-11", name: "Cox's Bazar District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-ctg", isActive: true },
      { id: "subdiv-bd-dist-raj", countryCode: "BD", code: "BD-54", name: "Rajshahi District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-raj", isActive: true },
      { id: "subdiv-bd-dist-bog", countryCode: "BD", code: "BD-03", name: "Bogura District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-raj", isActive: true },
      { id: "subdiv-bd-dist-din", countryCode: "BD", code: "BD-14", name: "Dinajpur District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-ran", isActive: true },
      { id: "subdiv-bd-dist-ran", countryCode: "BD", code: "BD-55", name: "Rangpur District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-ran", isActive: true },
      { id: "subdiv-bd-dist-khu", countryCode: "BD", code: "BD-27", name: "Khulna District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-khu", isActive: true },
      { id: "subdiv-bd-dist-jes", countryCode: "BD", code: "BD-23", name: "Jashore District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-khu", isActive: true },
      { id: "subdiv-bd-dist-syl", countryCode: "BD", code: "BD-60", name: "Sylhet District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-syl", isActive: true },
      { id: "subdiv-bd-dist-bar", countryCode: "BD", code: "BD-06", name: "Barishal District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-bar", isActive: true },
      { id: "subdiv-bd-dist-mym", countryCode: "BD", code: "BD-39", name: "Mymensingh District", type: "DISTRICT", parentSubdivisionId: "subdiv-bd-mym", isActive: true },

      // UAE 7 Emirates
      { id: "subdiv-ae-auh", countryCode: "AE", code: "AE-AZ", name: "Abu Dhabi", type: "EMIRATE", isActive: true },
      { id: "subdiv-ae-dxb", countryCode: "AE", code: "AE-DU", name: "Dubai", type: "EMIRATE", isActive: true },
      { id: "subdiv-ae-shj", countryCode: "AE", code: "AE-SH", name: "Sharjah", type: "EMIRATE", isActive: true },
      { id: "subdiv-ae-ajm", countryCode: "AE", code: "AE-AJ", name: "Ajman", type: "EMIRATE", isActive: true },
      { id: "subdiv-ae-uaq", countryCode: "AE", code: "AE-UQ", name: "Umm Al Quwain", type: "EMIRATE", isActive: true },
      { id: "subdiv-ae-rak", countryCode: "AE", code: "AE-RK", name: "Ras Al Khaimah", type: "EMIRATE", isActive: true },
      { id: "subdiv-ae-fuj", countryCode: "AE", code: "AE-FU", name: "Fujairah", type: "EMIRATE", isActive: true },

      // US Key States
      { id: "subdiv-us-ny", countryCode: "US", code: "US-NY", name: "New York", type: "STATE", isActive: true },
      { id: "subdiv-us-ca", countryCode: "US", code: "US-CA", name: "California", type: "STATE", isActive: true },
      { id: "subdiv-us-tx", countryCode: "US", code: "US-TX", name: "Texas", type: "STATE", isActive: true },
      { id: "subdiv-us-fl", countryCode: "US", code: "US-FL", name: "Florida", type: "STATE", isActive: true },

      // UK Nations
      { id: "subdiv-gb-eng", countryCode: "GB", code: "GB-ENG", name: "England", type: "PROVINCE", isActive: true },
      { id: "subdiv-gb-sct", countryCode: "GB", code: "GB-SCT", name: "Scotland", type: "PROVINCE", isActive: true },
      { id: "subdiv-gb-wls", countryCode: "GB", code: "GB-WLS", name: "Wales", type: "PROVINCE", isActive: true },
      { id: "subdiv-gb-nir", countryCode: "GB", code: "GB-NIR", name: "Northern Ireland", type: "PROVINCE", isActive: true },

      // SG Regions
      { id: "subdiv-sg-ctr", countryCode: "SG", code: "SG-01", name: "Central Region", type: "DISTRICT", isActive: true },
      { id: "subdiv-sg-est", countryCode: "SG", code: "SG-02", name: "East Region", type: "DISTRICT", isActive: true },
      { id: "subdiv-sg-nth", countryCode: "SG", code: "SG-03", name: "North Region", type: "DISTRICT", isActive: true },
    ];

    this.subdivisions = [...list];
  }

  private initializeBaselineOrgSettings(): void {
    const orgId = store.organizations[0]?.id || "00000000-0000-4000-8000-000000000001";
    this.organizationCountrySettings.push({
      id: "org-country-setting-default",
      organizationId: orgId,
      countryCode: "BD",
      isPrimaryCountry: true,
      localRegistrationNumber: "REG-BD-SIYAM-001",
      localTaxIdentifier: "BIN-1002938471",
      customFiscalYearStartMonth: 7,
      customAccountingStandard: "BFRS",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  // ==========================================================================
  // 2. JURISDICTIONS (COUNTRIES) MANAGEMENT
  // ==========================================================================

  public listCountries(operatingOnly = false): CountryItem[] {
    const all = Array.from(this.countries.values());
    if (operatingOnly) {
      return all.filter((c) => c.isOperatingCountry && c.isActive);
    }
    return all.filter((c) => c.isActive);
  }

  public getCountry(code: string): CountryItem | undefined {
    if (!code) return undefined;
    return this.countries.get(code.toUpperCase());
  }

  public getCountryDetails(code: string): CountryDetailsResponse | undefined {
    const c = this.getCountry(code);
    if (!c) return undefined;

    const upperCode = c.code.toUpperCase();
    const localization = this.localizationRules.get(upperCode) || {
      id: `loc-${upperCode}`,
      countryCode: upperCode,
      dateFormat: "DD_MM_YYYY",
      timeFormat: "24H",
      numberSystem: "MILLION_BILLION",
      decimalSeparator: ".",
      thousandSeparator: ",",
      addressFormat: "STANDARD",
      weekends: ["SATURDAY", "SUNDAY"],
      workingHoursPerWeek: 40.0,
    };

    const accountingStandard = this.accountingStandards.get(upperCode) || {
      id: `acc-${upperCode}`,
      countryCode: upperCode,
      primaryStandard: "IFRS",
      localStandardName: "International Financial Reporting Standards",
      statutoryFiscalYearStartMonth: 1,
      statutoryFiscalYearStartDay: 1,
      fiscalYearNaming: "CALENDAR",
      mandatoryStatementTypes: ["BALANCE_SHEET", "PROFIT_LOSS", "CASH_FLOW"],
      mandatoryInventoryValuation: "FIFO",
      depreciationMethodDefault: "STRAIGHT_LINE",
      statutoryRetentionYears: 5,
    };

    const taxFramework = this.taxFrameworks.get(upperCode) || {
      id: `tax-${upperCode}`,
      countryCode: upperCode,
      taxSystemType: "VAT",
      taxAuthorityName: "General Tax Authority",
      taxAuthorityCode: "TAX",
      taxIdentificationLabel: "Tax Identification Number",
      standardTaxRate: 0.0,
      withholdingTaxApplicable: false,
      electronicInvoicingMandate: false,
    };

    const subdivisionsCount = this.subdivisions.filter(
      (s) => s.countryCode.toUpperCase() === upperCode && s.isActive
    ).length;

    return {
      country: c,
      localization,
      accountingStandard,
      taxFramework,
      subdivisionsCount,
    };
  }

  public addOrUpdateCountry(data: Partial<CountryItem> & { code: string; name: string }): CountryItem {
    const code = data.code.toUpperCase();
    const existing = this.countries.get(code);

    const country: CountryItem = {
      code,
      alpha3Code: (data.alpha3Code || code.padEnd(3, "X")).toUpperCase(),
      numericCode: data.numericCode || existing?.numericCode,
      name: data.name,
      officialName: data.officialName || existing?.officialName || data.name,
      defaultCurrencyCode: (data.defaultCurrencyCode || existing?.defaultCurrencyCode || "USD").toUpperCase(),
      defaultTimezone: data.defaultTimezone || existing?.defaultTimezone || "UTC",
      defaultLanguageCode: data.defaultLanguageCode || existing?.defaultLanguageCode || "en",
      phoneCountryCode: data.phoneCountryCode || existing?.phoneCountryCode,
      isOperatingCountry: data.isOperatingCountry !== undefined ? data.isOperatingCountry : (existing?.isOperatingCountry ?? true),
      isActive: data.isActive !== undefined ? data.isActive : (existing?.isActive ?? true),
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    this.countries.set(code, country);
    return country;
  }

  // ==========================================================================
  // 3. LOCALIZATION ENGINE (Number System & Weekend Resolution)
  // ==========================================================================

  public getLocalizationRule(countryCode: string): CountryLocalizationRule | undefined {
    return this.localizationRules.get(countryCode.toUpperCase());
  }

  /**
   * Format number according to country standard:
   * - Bangladesh: Lakh / Crore system (e.g. 12,34,567.89)
   * - US / GB / AE / SG: Million / Billion system (e.g. 1,234,567.89)
   */
  public formatNumber(
    value: number,
    countryCode: string,
    options?: { decimals?: number; currencySymbol?: string }
  ): string {
    const rule = this.getLocalizationRule(countryCode);
    const decimals = options?.decimals !== undefined ? options.decimals : 2;
    const isNegative = value < 0;
    const absVal = Math.abs(value);

    const fixedStr = absVal.toFixed(decimals);
    const [intPart, decPart] = fixedStr.split(".");

    let formattedInt = "";

    if (rule?.numberSystem === "LAKH_CRORE") {
      // South Asian Lakh / Crore formatting:
      // The last 3 digits grouped, then grouped by 2
      if (intPart.length <= 3) {
        formattedInt = intPart;
      } else {
        const lastThree = intPart.substring(intPart.length - 3);
        const remaining = intPart.substring(0, intPart.length - 3);
        // regex to group remaining digits in pairs of 2 from right
        const pairs = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
        formattedInt = `${pairs},${lastThree}`;
      }
    } else {
      // Standard Western grouping (thousands)
      formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    const decSeparator = rule?.decimalSeparator || ".";
    const result = decPart !== undefined && decimals > 0
      ? `${formattedInt}${decSeparator}${decPart}`
      : formattedInt;

    const prefix = isNegative ? "-" : "";
    const symbol = options?.currencySymbol ? `${options.currencySymbol} ` : "";
    return `${prefix}${symbol}${result}`;
  }

  /**
   * Resolve day of week and weekend status for a specific date in a country
   */
  public resolveDateAndWeekend(
    dateInput: Date | string,
    countryCode: string
  ): {
    isWeekend: boolean;
    dayOfWeek: string;
    formattedDate: string;
    configuredWeekends: string[];
  } {
    const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    const days = [
      "SUNDAY",
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
    ];
    const dayOfWeek = days[date.getUTCDay()];

    const rule = this.getLocalizationRule(countryCode);
    const configuredWeekends = rule?.weekends || ["SATURDAY", "SUNDAY"];
    const isWeekend = configuredWeekends.includes(dayOfWeek);

    // Format date string according to rule
    const day = String(date.getUTCDate()).padStart(2, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const year = String(date.getUTCFullYear());

    let formattedDate = `${day}/${month}/${year}`;
    if (rule?.dateFormat === "MM_DD_YYYY") {
      formattedDate = `${month}/${day}/${year}`;
    } else if (rule?.dateFormat === "YYYY_MM_DD") {
      formattedDate = `${year}-${month}-${day}`;
    }

    return {
      isWeekend,
      dayOfWeek,
      formattedDate,
      configuredWeekends,
    };
  }

  // ==========================================================================
  // 4. COUNTRY TAX ENGINE
  // ==========================================================================

  public getTaxFramework(countryCode: string): CountryTaxFramework | undefined {
    return this.taxFrameworks.get(countryCode.toUpperCase());
  }

  public updateTaxFramework(
    countryCode: string,
    updates: Partial<CountryTaxFramework>
  ): CountryTaxFramework {
    const upper = countryCode.toUpperCase();
    const existing = this.taxFrameworks.get(upper);
    if (!existing) {
      throw new Error(`Tax framework for country '${upper}' not found.`);
    }

    const updated: CountryTaxFramework = {
      ...existing,
      ...updates,
      countryCode: upper,
      updatedAt: new Date(),
    };

    this.taxFrameworks.set(upper, updated);
    return updated;
  }

  /**
   * Calculates country-specific tax, taking into account:
   * - Country tax framework (VAT, GST, Sales Tax)
   * - Transaction Type (STANDARD, ZERO_RATED, EXEMPT, REVERSE_CHARGE, WITHHOLDING)
   * - Export & Exemption rules
   * - Withholding tax (AIT / TDS) deductions
   * - Party Tax Identifier validation (e.g. BD BIN regex)
   */
  public calculateTax(request: CalculateTaxRequest): CalculateTaxResponse {
    const countryCode = (request.countryCode || "BD").toUpperCase();
    const framework = this.taxFrameworks.get(countryCode) || {
      id: `tax-${countryCode}`,
      countryCode,
      taxSystemType: "VAT" as const,
      taxAuthorityName: "Tax Authority",
      taxAuthorityCode: "TAX",
      taxIdentificationLabel: "Tax ID",
      standardTaxRate: 0.0,
      withholdingTaxApplicable: false,
      electronicInvoicingMandate: false,
      invoiceNamingConvention: "Tax Invoice",
    };

    const validationMessages: string[] = [];

    // Validate Tax Identifier if provided
    if (request.partyTaxIdentifier && framework.taxIdentificationRegex) {
      try {
        const regex = new RegExp(framework.taxIdentificationRegex);
        if (!regex.test(request.partyTaxIdentifier.trim())) {
          validationMessages.push(
            `Tax identifier '${request.partyTaxIdentifier}' does not match ${countryCode} format pattern for ${framework.taxIdentificationLabel}.`
          );
        }
      } catch {
        // Safe regex evaluation fallback
      }
    }

    const baseAmount = Number(request.amount) || 0;
    const transactionType: TransactionTaxType = request.transactionType || "STANDARD";

    let appliedRate = 0;
    let isZeroRated = false;
    let isExempt = false;

    if (request.isTaxExempt || transactionType === "EXEMPT") {
      isExempt = true;
      appliedRate = 0;
    } else if (request.isExport || transactionType === "ZERO_RATED") {
      isZeroRated = true;
      appliedRate = 0;
    } else if (request.customTaxRate !== undefined && request.customTaxRate !== null) {
      appliedRate = Number(request.customTaxRate);
    } else {
      appliedRate = framework.standardTaxRate;
    }

    // Tax amount
    const taxAmount = Math.round(baseAmount * (appliedRate / 100) * 100) / 100;
    const grossAmount = Math.round((baseAmount + taxAmount) * 100) / 100;

    // Withholding tax calculation
    let isWithholdingApplicable = false;
    let withholdingRate = 0;
    let withholdingTaxAmount = 0;

    if (
      (request.applyWithholding || transactionType === "WITHHOLDING") &&
      framework.withholdingTaxApplicable
    ) {
      isWithholdingApplicable = true;
      withholdingRate =
        request.withholdingRate !== undefined
          ? Number(request.withholdingRate)
          : framework.withholdingStandardRate || 5.0;

      withholdingTaxAmount = Math.round(baseAmount * (withholdingRate / 100) * 100) / 100;
    }

    const netPayableAmount = Math.round((grossAmount - withholdingTaxAmount) * 100) / 100;

    return {
      countryCode,
      taxSystemType: framework.taxSystemType,
      taxAuthorityName: framework.taxAuthorityName,
      taxAuthorityCode: framework.taxAuthorityCode,
      transactionType,
      taxableBaseAmount: baseAmount,
      appliedTaxRate: appliedRate,
      taxAmount,
      grossAmount,
      isWithholdingApplicable,
      withholdingTaxRate: withholdingRate,
      withholdingTaxAmount,
      netPayableAmount,
      invoiceNamingConvention: framework.invoiceNamingConvention || "Tax Invoice",
      isZeroRated,
      isExempt,
      validationMessages,
    };
  }

  // ==========================================================================
  // 5. ACCOUNTING STANDARDS & FISCAL YEAR LOGIC
  // ==========================================================================

  public getAccountingStandard(countryCode: string): CountryAccountingStandard | undefined {
    return this.accountingStandards.get(countryCode.toUpperCase());
  }

  public resolveFiscalYear(dateInput: Date | string, countryCode: string): {
    fiscalYear: number;
    periodName: string;
    fiscalStart: string;
    fiscalEnd: string;
    namingConvention: "CALENDAR" | "SPLIT_YEAR";
  } {
    const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    const standard = this.getAccountingStandard(countryCode);
    const startMonth = standard?.statutoryFiscalYearStartMonth || 1; // 1-12
    const startDay = standard?.statutoryFiscalYearStartDay || 1;

    const currentYear = date.getUTCFullYear();
    const currentMonth = date.getUTCMonth() + 1; // 1-12
    const currentDay = date.getUTCDate();

    // Determine fiscal year
    let fiscalYear = currentYear;
    let isPastStart = false;

    if (currentMonth > startMonth || (currentMonth === startMonth && currentDay >= startDay)) {
      isPastStart = true;
    }

    if (startMonth === 1 && startDay === 1) {
      // Calendar year
      fiscalYear = currentYear;
    } else {
      // Split year (e.g. BD: July 1 -> June 30; UK: April 6 -> April 5)
      fiscalYear = isPastStart ? currentYear + 1 : currentYear;
    }

    const naming = standard?.fiscalYearNaming || "CALENDAR";
    const periodName =
      naming === "SPLIT_YEAR"
        ? `FY${fiscalYear - 1}-${String(fiscalYear).slice(-2)}`
        : `FY${fiscalYear}`;

    const fiscalStartYear = isPastStart ? currentYear : currentYear - 1;
    const fiscalEndYear = fiscalStartYear + 1;

    const startStr = `${fiscalStartYear}-${String(startMonth).padStart(2, "0")}-${String(startDay).padStart(2, "0")}`;
    const endStr = `${fiscalEndYear}-${String(startMonth).padStart(2, "0")}-${String(startDay).padStart(2, "0")}`;

    return {
      fiscalYear,
      periodName,
      fiscalStart: startStr,
      fiscalEnd: endStr,
      namingConvention: naming,
    };
  }

  // ==========================================================================
  // 6. SUBDIVISION RESOLVER (Divisions, Districts, Emirates, States)
  // ==========================================================================

  public getSubdivisions(
    countryCode: string,
    type?: SubdivisionType,
    parentId?: string
  ): CountrySubdivision[] {
    const upper = countryCode.toUpperCase();
    return this.subdivisions.filter((s) => {
      if (s.countryCode.toUpperCase() !== upper || !s.isActive) return false;
      if (type && s.type !== type) return false;
      if (parentId !== undefined && s.parentSubdivisionId !== parentId) return false;
      return true;
    });
  }

  public getSubdivision(countryCode: string, codeOrId: string): CountrySubdivision | undefined {
    const upperCountry = countryCode.toUpperCase();
    const search = codeOrId.trim().toUpperCase();

    return this.subdivisions.find(
      (s) =>
        s.countryCode.toUpperCase() === upperCountry &&
        (s.id.toUpperCase() === search || s.code.toUpperCase() === search)
    );
  }

  public addSubdivision(data: Omit<CountrySubdivision, "id"> & { id?: string }): CountrySubdivision {
    const id = data.id || `subdiv-${crypto.randomUUID()}`;
    const item: CountrySubdivision = {
      ...data,
      id,
      countryCode: data.countryCode.toUpperCase(),
      code: data.code.toUpperCase(),
      isActive: data.isActive !== undefined ? data.isActive : true,
    };
    this.subdivisions.push(item);
    return item;
  }

  // ==========================================================================
  // 7. ORGANIZATION COUNTRY SETTINGS MANAGER
  // ==========================================================================

  public getOrganizationCountrySettings(organizationId: string): OrganizationCountrySetting[] {
    return this.organizationCountrySettings.filter(
      (s) => s.organizationId === organizationId && s.isActive
    );
  }

  public getPrimaryCountryForOrg(organizationId: string): string {
    const primary = this.organizationCountrySettings.find(
      (s) => s.organizationId === organizationId && s.isPrimaryCountry && s.isActive
    );
    return primary?.countryCode || "BD";
  }

  public setOrganizationCountrySetting(
    organizationId: string,
    data: Partial<OrganizationCountrySetting> & { countryCode: string }
  ): OrganizationCountrySetting {
    const countryCode = data.countryCode.toUpperCase();
    const existingIndex = this.organizationCountrySettings.findIndex(
      (s) => s.organizationId === organizationId && s.countryCode === countryCode
    );

    // If marked as primary, unmark any previous primary for this org
    if (data.isPrimaryCountry) {
      for (const item of this.organizationCountrySettings) {
        if (item.organizationId === organizationId && item.countryCode !== countryCode) {
          item.isPrimaryCountry = false;
        }
      }
    }

    if (existingIndex >= 0) {
      const existing = this.organizationCountrySettings[existingIndex];
      const updated: OrganizationCountrySetting = {
        ...existing,
        ...data,
        countryCode,
        organizationId,
        updatedAt: new Date(),
      };
      this.organizationCountrySettings[existingIndex] = updated;
      return updated;
    }

    const newSetting: OrganizationCountrySetting = {
      id: data.id || `org-country-${crypto.randomUUID()}`,
      organizationId,
      countryCode,
      isPrimaryCountry: data.isPrimaryCountry ?? false,
      localRegistrationNumber: data.localRegistrationNumber,
      localTaxIdentifier: data.localTaxIdentifier,
      customFiscalYearStartMonth: data.customFiscalYearStartMonth,
      customAccountingStandard: data.customAccountingStandard,
      isActive: data.isActive !== undefined ? data.isActive : true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.organizationCountrySettings.push(newSetting);
    return newSetting;
  }
}

export const countryManager = CountryManager.getInstance();
