import crypto from "node:crypto";

export interface UserContext {
  id: string;
  clerkUserId: string;
  displayName: string;
  email?: string;
  status: "active" | "suspended";
}

export interface OrganizationRecord {
  id: string;
  name: string;
  slug: string;
  baseCurrencyCode: string;
  timezone: string;
  status: "active" | "archived";
  permissionVersion?: number;
}

export interface BusinessRecord {
  id: string;
  organizationId: string;
  name: string;
  businessType: "mobile" | "agriculture" | "mill" | "distribution" | "clothing" | "shoes" | "logistics" | "property" | "other";
  baseCurrencyCode: string;
  fiscalYearStart?: Date;
  status: "active" | "archived";
}

export interface BranchRecord {
  id: string;
  businessId: string;
  code: string;
  name: string;
  timezone: string;
  address?: string | null;
  status: "active" | "archived";
}

export interface WarehouseRecord {
  id: string;
  businessId: string;
  branchId: string;
  code: string;
  name: string;
  warehouseType: "store" | "warehouse" | "farm_storage" | "mill" | "transit" | "other";
  status: "active" | "archived";
}

export interface RoleRecord {
  id: string;
  organizationId: string;
  name: string;
  isSystemRole: boolean;
}

export interface PermissionRecord {
  id: string;
  code: string;
  module: string;
  description: string;
}

export interface UserRoleRecord {
  id: string;
  roleId: string;
  roleName: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  warehouseId?: string | null;
}

export interface AccountRecord {
  id: string;
  businessId: string;
  parentId?: string | null;
  code: string;
  name: string;
  accountType: "asset" | "liability" | "equity" | "revenue" | "expense" | "other";
  normalBalance: "debit" | "credit";
  active: boolean;
}

export interface AccountingPeriodRecord {
  id: string;
  businessId: string;
  startsOn: Date;
  endsOn: Date;
  status: "open" | "closed";
}

export interface CurrencyRecord {
  code: string;
  name: string;
  minorUnit: number;
  active: boolean;
}

export interface TaxRateRecord {
  id: string;
  businessId: string;
  name: string;
  rate: number;
  treatment: "exclusive" | "inclusive" | "exempt";
  direction?: "input" | "output" | "none";
  active: boolean;
}

export interface ApprovalRequestRecord {
  id: string;
  documentId: string;
  actionType: string;
  status: "requested" | "approved" | "rejected";
  threshold?: number | null;
  reason?: string | null;
  requestedById?: string;
  requestedByName: string;
  approvedById?: string | null;
  approvedByName?: string | null;
  requestedAt: Date;
  decidedAt?: Date | null;
}

export interface SessionRecord {
  id: string;
  token: string;
  userId: string;
  userEmail: string;
  userDisplayName: string;
  roleId: string;
  roleName: string;
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  warehouseId?: string | null;
  permissionVersion: number;
  permissions: string[];
  createdAt: Date;
  expiresAt: Date;
  revokedAt?: Date | null;
}

export interface JournalLineRecord {
  id: string;
  journalEntryId: string;
  accountId: string;
  accountCode: string;
  accountName: string;
  branchId?: string | null;
  warehouseId?: string | null;
  debit: number;
  credit: number;
  description?: string;
  lineOrder: number;
}

export interface JournalEntryRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId?: string | null;
  entryNumber: string;
  entryDate: Date;
  periodId: string;
  status: "DRAFT" | "POSTED" | "REVERSED";
  description: string;
  currency: string;
  totalDebit: number;
  totalCredit: number;
  isImmutable: boolean;
  postedAt?: Date | null;
  postedBy?: string | null;
  reversedAt?: Date | null;
  reversedBy?: string | null;
  reversalReason?: string | null;
  lines: JournalLineRecord[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IdempotencyRecord {
  key: string;
  endpoint: string;
  status: "PROCESSING" | "COMPLETED";
  responseStatus?: number;
  responseBody?: any;
  createdAt: Date;
}

export interface OutboxEventRecord {
  id: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  payload: Record<string, unknown>;
  status: "PENDING" | "PUBLISHED" | "FAILED";
  createdAt: Date;
  publishedAt?: Date | null;
}

export interface NumberingSequenceRecord {
  id: string;
  businessId: string;
  documentType: string;
  prefix: string;
  currentNumber: number;
  padding: number;
  fiscalYear?: string;
}

export interface AuditLogRecord {
  id: string;
  organizationId?: string;
  businessId?: string | null;
  branchId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  actorDisplayName: string;
  reason?: string | null;
  occurredAt: Date;
  requestId?: string | null;
  correlationId?: string | null;
  payloadHash: string;
  eventVersion?: number;
}

function computePayloadHash(data: unknown): string {
  return crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

class EnterpriseDataStore {
  public user: UserContext;
  public organizations: OrganizationRecord[] = [];
  public businesses: BusinessRecord[] = [];
  public branches: BranchRecord[] = [];
  public warehouses: WarehouseRecord[] = [];
  public roles: RoleRecord[] = [];
  public permissions: PermissionRecord[] = [];
  public userRoles: UserRoleRecord[] = [];
  public accounts: AccountRecord[] = [];
  public accountingPeriods: AccountingPeriodRecord[] = [];
  public currencies: CurrencyRecord[] = [];
  public taxRates: TaxRateRecord[] = [];
  public approvalRequests: ApprovalRequestRecord[] = [];
  public auditLogs: AuditLogRecord[] = [];
  public sessions: SessionRecord[] = [];
  public journalEntries: JournalEntryRecord[] = [];
  public idempotencyRecords: Map<string, IdempotencyRecord> = new Map();
  public outboxEvents: OutboxEventRecord[] = [];
  public numberingSequences: NumberingSequenceRecord[] = [];

  constructor() {
    this.user = {
      id: "00000000-0000-4000-8000-000000000099",
      clerkUserId: "user_2siyamMasterAdmin001",
      displayName: "Siyam Ahmed (Group Executive)",
      email: "prosiyam0001@gmail.com",
      status: "active",
    };

    this.initializeData();
  }

  private initializeData() {
    // 1. Organization
    const defaultOrg: OrganizationRecord = {
      id: "00000000-0000-4000-8000-000000000001",
      name: "SIYAM Group",
      slug: "siyam-group",
      baseCurrencyCode: "BDT",
      timezone: "Asia/Dhaka",
      status: "active",
      permissionVersion: 1,
    };
    this.organizations.push(defaultOrg);

    // 2. Businesses
    const bizList: BusinessRecord[] = [
      {
        id: "00000000-0000-4000-8000-000000000011",
        organizationId: defaultOrg.id,
        name: "SIYAM Telecom & Mobile Retail",
        businessType: "mobile",
        baseCurrencyCode: "BDT",
        fiscalYearStart: new Date("2026-01-01T00:00:00.000Z"),
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000012",
        organizationId: defaultOrg.id,
        name: "SIYAM Agro & Organic Farms",
        businessType: "agriculture",
        baseCurrencyCode: "BDT",
        fiscalYearStart: new Date("2026-01-01T00:00:00.000Z"),
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000013",
        organizationId: defaultOrg.id,
        name: "SIYAM Auto Rice & Flour Mill",
        businessType: "mill",
        baseCurrencyCode: "BDT",
        fiscalYearStart: new Date("2026-01-01T00:00:00.000Z"),
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000014",
        organizationId: defaultOrg.id,
        name: "SIYAM Wholesale & Distribution",
        businessType: "distribution",
        baseCurrencyCode: "BDT",
        fiscalYearStart: new Date("2026-01-01T00:00:00.000Z"),
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000015",
        organizationId: defaultOrg.id,
        name: "SIYAM Properties & Real Estate",
        businessType: "property",
        baseCurrencyCode: "BDT",
        fiscalYearStart: new Date("2026-01-01T00:00:00.000Z"),
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000016",
        organizationId: defaultOrg.id,
        name: "SIYAM Logistics & Fleet",
        businessType: "logistics",
        baseCurrencyCode: "BDT",
        fiscalYearStart: new Date("2026-01-01T00:00:00.000Z"),
        status: "active",
      },
    ];
    this.businesses.push(...bizList);

    // 3. Branches
    const branchList: BranchRecord[] = [
      {
        id: "00000000-0000-4000-8000-000000000021",
        businessId: bizList[0].id,
        code: "HQ-001",
        name: "Dhaka Executive Headquarters",
        timezone: "Asia/Dhaka",
        address: "Siyam Tower, Level 14, 82 Motijheel Commercial Area, Dhaka-1000",
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000022",
        businessId: bizList[2].id,
        code: "BOG-002",
        name: "Bogura Industrial Mill Hub",
        timezone: "Asia/Dhaka",
        address: "Plot 42, Sherpur Highway Industrial Zone, Bogura",
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000023",
        businessId: bizList[3].id,
        code: "CTG-003",
        name: "Chattogram Port Trading Branch",
        timezone: "Asia/Dhaka",
        address: "Agrabad Commercial Area, Chattogram",
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000024",
        businessId: bizList[0].id,
        code: "SYL-004",
        name: "Sylhet Smart Retail Branch",
        timezone: "Asia/Dhaka",
        address: "City Centre, Zindabazar, Sylhet",
        status: "active",
      },
    ];
    this.branches.push(...branchList);

    // 4. Warehouses
    const warehouseList: WarehouseRecord[] = [
      {
        id: "00000000-0000-4000-8000-000000000031",
        businessId: bizList[0].id,
        branchId: branchList[0].id,
        code: "WH-DHK-01",
        name: "Dhaka Central Distribution Warehouse",
        warehouseType: "warehouse",
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000032",
        businessId: bizList[2].id,
        branchId: branchList[1].id,
        code: "WH-BOG-SILO",
        name: "Bogura Automated Grain Silo Storage",
        warehouseType: "farm_storage",
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000033",
        businessId: bizList[2].id,
        branchId: branchList[1].id,
        code: "WH-BOG-MILL",
        name: "Mill Finished Goods Godown",
        warehouseType: "mill",
        status: "active",
      },
      {
        id: "00000000-0000-4000-8000-000000000034",
        businessId: bizList[1].id,
        branchId: branchList[1].id,
        code: "WH-RAJ-COLD",
        name: "North Bengal Cold Storage Facility",
        warehouseType: "store",
        status: "active",
      },
    ];
    this.warehouses.push(...warehouseList);

    // 5. Roles & Permissions
    this.roles.push(
      {
        id: "00000000-0000-4000-8000-000000000041",
        organizationId: defaultOrg.id,
        name: "Enterprise Super Administrator",
        isSystemRole: true,
      },
      {
        id: "00000000-0000-4000-8000-000000000042",
        organizationId: defaultOrg.id,
        name: "Group Financial Controller",
        isSystemRole: true,
      },
      {
        id: "00000000-0000-4000-8000-000000000043",
        organizationId: defaultOrg.id,
        name: "Branch General Manager",
        isSystemRole: false,
      },
      {
        id: "00000000-0000-4000-8000-000000000044",
        organizationId: defaultOrg.id,
        name: "Internal Auditor",
        isSystemRole: true,
      }
    );

    this.permissions.push(
      { id: "00000000-0000-4000-8000-000000000051", code: "org:manage", module: "ORGANIZATION", description: "Manage enterprise root organizations" },
      { id: "00000000-0000-4000-8000-000000000052", code: "biz:manage", module: "BUSINESS", description: "Create and manage business units" },
      { id: "00000000-0000-4000-8000-000000000053", code: "finance:coa", module: "FINANCE", description: "Manage Chart of Accounts and normal balances" },
      { id: "00000000-0000-4000-8000-000000000054", code: "finance:period_close", module: "FINANCE", description: "Close and lock accounting periods" },
      { id: "00000000-0000-4000-8000-000000000055", code: "audit:read_all", module: "AUDIT", description: "View immutable cryptographic audit trails" },
      { id: "00000000-0000-4000-8000-000000000056", code: "approvals:decide", module: "APPROVALS", description: "Review and approve maker-checker requests" },
      { id: "00000000-0000-4000-8000-000000000057", code: "security:admin", module: "SECURITY", description: "Manage RBAC roles and assignments" }
    );

    this.userRoles.push({
      id: "00000000-0000-4000-8000-000000000091",
      roleId: this.roles[0].id,
      roleName: this.roles[0].name,
      organizationId: defaultOrg.id,
      businessId: null,
      branchId: null,
      warehouseId: null,
    });

    // 6. Currencies
    this.currencies.push(
      { code: "BDT", name: "Bangladeshi Taka", minorUnit: 2, active: true },
      { code: "USD", name: "US Dollar", minorUnit: 2, active: true },
      { code: "EUR", name: "Euro", minorUnit: 2, active: true }
    );

    // 7. Tax Rates
    this.taxRates.push(
      {
        id: "00000000-0000-4000-8000-000000000061",
        businessId: bizList[0].id,
        name: "Standard VAT 15%",
        rate: 15,
        treatment: "exclusive",
        direction: "output",
        active: true,
      },
      {
        id: "00000000-0000-4000-8000-000000000062",
        businessId: bizList[1].id,
        name: "Agricultural Concessional VAT 5%",
        rate: 5,
        treatment: "exclusive",
        direction: "output",
        active: true,
      },
      {
        id: "00000000-0000-4000-8000-000000000063",
        businessId: bizList[3].id,
        name: "Export Zero Rated 0%",
        rate: 0,
        treatment: "exclusive",
        direction: "output",
        active: true,
      }
    );

    // 8. Accounting Periods
    for (let i = 0; i < bizList.length; i++) {
      const b = bizList[i];
      this.accountingPeriods.push(
        {
          id: `00000000-0000-4000-8000-00000000007${i * 2 + 1}`,
          businessId: b.id,
          startsOn: new Date("2026-01-01T00:00:00.000Z"),
          endsOn: new Date("2026-03-31T23:59:59.000Z"),
          status: "open",
        },
        {
          id: `00000000-0000-4000-8000-00000000007${i * 2 + 2}`,
          businessId: b.id,
          startsOn: new Date("2025-10-01T00:00:00.000Z"),
          endsOn: new Date("2025-12-31T23:59:59.000Z"),
          status: "closed",
        }
      );
    }

    // 9. Standard 1000–7000 Chart of Accounts
    const defaultAccounts: Array<{
      id: string;
      code: string;
      name: string;
      accountType: AccountRecord["accountType"];
      normalBalance: AccountRecord["normalBalance"];
      parentId: string | null;
    }> = [
      // 1000 ASSETS
      { id: "00000000-0000-4000-8000-000000001000", code: "1000", name: "Assets", accountType: "asset", normalBalance: "debit", parentId: null },
      { id: "00000000-0000-4000-8000-000000001100", code: "1100", name: "Cash and Cash Equivalents", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001110", code: "1110", name: "Petty Cash - Dhaka HQ", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001100" },
      { id: "00000000-0000-4000-8000-000000001120", code: "1120", name: "Sonali Bank CD A/C 01923", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001100" },
      { id: "00000000-0000-4000-8000-000000001130", code: "1130", name: "Islami Bank CD A/C 44921", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001100" },
      { id: "00000000-0000-4000-8000-000000001140", code: "1140", name: "bKash / Nagad Merchant Wallet", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001100" },
      { id: "00000000-0000-4000-8000-000000001200", code: "1200", name: "Trade Accounts Receivable", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001300", code: "1300", name: "Merchandise Inventory", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001500", code: "1500", name: "Property, Plant & Equipment", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },

      // 2000 LIABILITIES
      { id: "00000000-0000-4000-8000-000000002000", code: "2000", name: "Liabilities", accountType: "liability", normalBalance: "credit", parentId: null },
      { id: "00000000-0000-4000-8000-000000002100", code: "2100", name: "Accounts Payable - Trade", accountType: "liability", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000002000" },
      { id: "00000000-0000-4000-8000-000000002200", code: "2200", name: "VAT & Withholding Tax Payable", accountType: "liability", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000002000" },
      { id: "00000000-0000-4000-8000-000000002300", code: "2300", name: "Bank Working Capital Facility", accountType: "liability", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000002000" },

      // 3000 EQUITY
      { id: "00000000-0000-4000-8000-000000003000", code: "3000", name: "Equity", accountType: "equity", normalBalance: "credit", parentId: null },
      { id: "00000000-0000-4000-8000-000000003100", code: "3100", name: "Paid-up Share Capital", accountType: "equity", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000003000" },
      { id: "00000000-0000-4000-8000-000000003200", code: "3200", name: "Retained Earnings", accountType: "equity", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000003000" },

      // 4000 REVENUE
      { id: "00000000-0000-4000-8000-000000004000", code: "4000", name: "Revenue", accountType: "revenue", normalBalance: "credit", parentId: null },
      { id: "00000000-0000-4000-8000-000000004100", code: "4100", name: "Product & Merchandise Sales", accountType: "revenue", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000004000" },
      { id: "00000000-0000-4000-8000-000000004200", code: "4200", name: "Wholesale & Bulk Supply Income", accountType: "revenue", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000004000" },

      // 5000 COST OF GOODS SOLD
      { id: "00000000-0000-4000-8000-000000005000", code: "5000", name: "Cost of Goods Sold", accountType: "expense", normalBalance: "debit", parentId: null },
      { id: "00000000-0000-4000-8000-000000005100", code: "5100", name: "Procurement & Raw Material Cost", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000005000" },
      { id: "00000000-0000-4000-8000-000000005200", code: "5200", name: "Direct Labor & Packaging", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000005000" },

      // 6000 EXPENSES
      { id: "00000000-0000-4000-8000-000000006000", code: "6000", name: "Operating Expenses", accountType: "expense", normalBalance: "debit", parentId: null },
      { id: "00000000-0000-4000-8000-000000006100", code: "6100", name: "Salaries and Allowances", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },
      { id: "00000000-0000-4000-8000-000000006200", code: "6200", name: "Office & Facility Rent", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },
      { id: "00000000-0000-4000-8000-000000006300", code: "6300", name: "Logistics Fuel & Freight", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },
      { id: "00000000-0000-4000-8000-000000006400", code: "6400", name: "Repairs & Equipment Depreciation", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },

      // 7000 OTHER
      { id: "00000000-0000-4000-8000-000000007000", code: "7000", name: "Other Income & Expenses", accountType: "other", normalBalance: "debit", parentId: null },
      { id: "00000000-0000-4000-8000-000000007100", code: "7100", name: "Bank Charges & Regulatory Fees", accountType: "other", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000007000" },
      { id: "00000000-0000-4000-8000-000000007200", code: "7200", name: "Foreign Exchange Gain / Loss", accountType: "other", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000007000" },
    ];

    for (const b of bizList) {
      for (const acc of defaultAccounts) {
        this.accounts.push({
          id: `${b.id.slice(0, 24)}${acc.code}`,
          businessId: b.id,
          parentId: acc.parentId ? `${b.id.slice(0, 24)}${acc.parentId.slice(-4)}` : null,
          code: acc.code,
          name: acc.name,
          accountType: acc.accountType,
          normalBalance: acc.normalBalance,
          active: true,
        });
      }
    }

    // 10. Maker-Checker Approvals
    this.approvalRequests.push(
      {
        id: "00000000-0000-4000-8000-000000000081",
        documentId: "00000000-0000-4000-8000-000000000181",
        actionType: "DISCOUNT_OVERRIDE",
        status: "requested",
        threshold: 25000,
        reason: "Customer requesting 12.5% volume discount for corporate procurement batch (policy limit 10%)",
        requestedById: "00000000-0000-4000-8000-000000000901",
        requestedByName: "Kazi Rafiq (Sylhet Retail Manager)",
        requestedAt: new Date("2026-03-10T11:20:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000082",
        documentId: "00000000-0000-4000-8000-000000000182",
        actionType: "STOCK_ADJUSTMENT_VARIANCE",
        status: "requested",
        threshold: 45000,
        reason: "Paddy grain moisture shrinkage reconciliation at Bogura Grain Silo",
        requestedById: "00000000-0000-4000-8000-000000000902",
        requestedByName: "Mizanur Rahman (Silo Operations Officer)",
        requestedAt: new Date("2026-03-12T09:45:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000083",
        documentId: "00000000-0000-4000-8000-000000000183",
        actionType: "EMERGENCY_CAPEX",
        status: "approved",
        threshold: 120000,
        reason: "Emergency standby generator radiator replacement at Bogura Processing Mill",
        requestedById: "00000000-0000-4000-8000-000000000903",
        requestedByName: "Tanvir Hossain (Plant Engineer)",
        approvedById: this.user.id,
        approvedByName: this.user.displayName,
        requestedAt: new Date("2026-03-05T14:10:00.000Z"),
        decidedAt: new Date("2026-03-05T16:00:00.000Z"),
      }
    );

    // 11. Numbering Sequences
    for (const biz of bizList) {
      this.numberingSequences.push(
        {
          id: crypto.randomUUID(),
          businessId: biz.id,
          documentType: "JOURNAL",
          prefix: "JV",
          currentNumber: 1,
          padding: 6,
          fiscalYear: "2026",
        },
        {
          id: crypto.randomUUID(),
          businessId: biz.id,
          documentType: "DOC",
          prefix: "DOC",
          currentNumber: 0,
          padding: 6,
          fiscalYear: "2026",
        }
      );
    }

    // 12. Default Super Admin Session
    this.sessions.push({
      id: "00000000-0000-4000-8000-000000000999",
      token: "siyam_master_token_2026",
      userId: this.user.id,
      userEmail: this.user.email!,
      userDisplayName: this.user.displayName,
      roleId: this.roles[0].id,
      roleName: this.roles[0].name,
      organizationId: defaultOrg.id,
      businessId: null,
      branchId: null,
      warehouseId: null,
      permissionVersion: defaultOrg.permissionVersion ?? 1,
      permissions: this.permissions.map((p) => p.code),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      revokedAt: null,
    });

    // 13. Seed Balanced Sample Journal
    const sampleEntryId = "00000000-0000-4000-8000-000000000501";
    this.journalEntries.push({
      id: sampleEntryId,
      organizationId: defaultOrg.id,
      businessId: bizList[0].id,
      branchId: branchList[0].id,
      entryNumber: "JV-2026-000001",
      entryDate: new Date("2026-01-15T10:00:00.000Z"),
      periodId: this.accountingPeriods[0].id,
      status: "POSTED",
      description: "Initial Capital Infusion - Paid-up share capital deposited to Sonali Bank CD A/C",
      currency: "BDT",
      totalDebit: 5000000,
      totalCredit: 5000000,
      isImmutable: true,
      postedAt: new Date("2026-01-15T10:05:00.000Z"),
      postedBy: this.user.displayName,
      lines: [
        {
          id: "00000000-0000-4000-8000-000000000511",
          journalEntryId: sampleEntryId,
          accountId: "00000000-0000-4000-8000-000000001120",
          accountCode: "1120",
          accountName: "Sonali Bank CD A/C 01923",
          branchId: branchList[0].id,
          debit: 5000000,
          credit: 0,
          lineOrder: 1,
        },
        {
          id: "00000000-0000-4000-8000-000000000512",
          journalEntryId: sampleEntryId,
          accountId: "00000000-0000-4000-8000-000000003100",
          accountCode: "3100",
          accountName: "Paid-up Share Capital",
          branchId: branchList[0].id,
          debit: 0,
          credit: 5000000,
          lineOrder: 2,
        },
      ],
      createdAt: new Date("2026-01-15T10:00:00.000Z"),
      updatedAt: new Date("2026-01-15T10:05:00.000Z"),
    });

    // 14. Initial Audit Logs
    const initialEvents = [
      {
        action: "ORGANIZATION_PROVISIONED",
        entityType: "ORGANIZATION",
        entityId: defaultOrg.id,
        reason: "Initial multi-tenant enterprise boundary established",
        occurredAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        action: "BUSINESS_UNIT_REGISTERED",
        entityType: "BUSINESS",
        entityId: bizList[0].id,
        reason: "SIYAM Telecom & Mobile Retail unit initialized",
        occurredAt: new Date("2026-01-01T00:05:00.000Z"),
      },
      {
        action: "CHART_OF_ACCOUNTS_INITIALIZED",
        entityType: "ACCOUNT",
        entityId: "00000000-0000-4000-8000-000000001000",
        reason: "1000-7000 Series Standard Chart of Accounts seeded",
        occurredAt: new Date("2026-01-01T00:10:00.000Z"),
      },
      {
        action: "SECURITY_POLICY_ENFORCED",
        entityType: "ROLE",
        entityId: "00000000-0000-4000-8000-000000000041",
        reason: "Super Admin and scoped RBAC rules activated with immutable audit requirement",
        occurredAt: new Date("2026-01-01T00:15:00.000Z"),
      },
      {
        action: "APPROVAL_REQUEST_SUBMITTED",
        entityType: "APPROVAL_REQUEST",
        entityId: "00000000-0000-4000-8000-000000000081",
        reason: "Threshold validation: Discount override requires maker-checker authorization",
        occurredAt: new Date("2026-03-10T11:20:00.000Z"),
      },
    ];

    for (let i = 0; i < initialEvents.length; i++) {
      const ev = initialEvents[i];
      const payloadHash = computePayloadHash(ev);
      const uuidSuffix = (100 + i).toString().padStart(12, "0");
      this.auditLogs.unshift({
        id: `00000000-0000-4000-8000-${uuidSuffix}`,
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        branchId: branchList[0].id,
        action: ev.action,
        entityType: ev.entityType,
        entityId: ev.entityId,
        actorDisplayName: this.user.displayName,
        reason: ev.reason,
        payloadHash,
        eventVersion: 1,
        occurredAt: ev.occurredAt,
      });
    }
  }

  public recordAuditLog(params: {
    action: string;
    entityType: string;
    entityId?: string | null;
    reason?: string | null;
    organizationId?: string;
    businessId?: string | null;
    branchId?: string | null;
  }): AuditLogRecord {
    const payloadHash = computePayloadHash(params);
    const log: AuditLogRecord = {
      id: crypto.randomUUID(),
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      actorDisplayName: this.user.displayName,
      reason: params.reason,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      payloadHash,
      eventVersion: 1,
      occurredAt: new Date(),
    };
    this.auditLogs.unshift(log);
    return log;
  }

  public deleteAuditLog(_id: string): never {
    throw new Error("Audit logs are append-only and cannot be altered or deleted.");
  }

  public updateAuditLog(_id: string): never {
    throw new Error("Audit logs are append-only and cannot be altered or deleted.");
  }

  public createSession(params: {
    userId: string;
    userEmail: string;
    userDisplayName: string;
    roleId: string;
    roleName: string;
    organizationId: string;
    businessId?: string | null;
    branchId?: string | null;
    warehouseId?: string | null;
    permissions: string[];
    durationMs?: number;
  }): SessionRecord {
    const org = this.organizations.find((o) => o.id === params.organizationId);
    const permissionVersion = org?.permissionVersion ?? 1;
    const token = `siyam_sess_${crypto.randomBytes(24).toString("hex")}`;
    const session: SessionRecord = {
      id: crypto.randomUUID(),
      token,
      userId: params.userId,
      userEmail: params.userEmail,
      userDisplayName: params.userDisplayName,
      roleId: params.roleId,
      roleName: params.roleName,
      organizationId: params.organizationId,
      businessId: params.businessId ?? null,
      branchId: params.branchId ?? null,
      warehouseId: params.warehouseId ?? null,
      permissionVersion,
      permissions: params.permissions,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + (params.durationMs ?? 24 * 60 * 60 * 1000)),
      revokedAt: null,
    };
    this.sessions.push(session);
    return session;
  }

  public validateSession(token: string): { valid: boolean; code?: string; error?: string; session?: SessionRecord } {
    const session = this.sessions.find((s) => s.token === token);
    if (!session) {
      return { valid: false, code: "SESSION_NOT_FOUND", error: "Session does not exist." };
    }
    if (session.revokedAt) {
      return { valid: false, code: "SESSION_REVOKED", error: "Session has been revoked." };
    }
    if (new Date() > session.expiresAt) {
      return { valid: false, code: "SESSION_EXPIRED", error: "Session has expired." };
    }
    const org = this.organizations.find((o) => o.id === session.organizationId);
    if (org && org.permissionVersion !== undefined && org.permissionVersion !== session.permissionVersion) {
      return { valid: false, code: "PERMISSIONS_STALE", error: "Organization permission version has changed. Please re-authenticate." };
    }
    return { valid: true, session };
  }

  public revokeSession(token: string): boolean {
    const session = this.sessions.find((s) => s.token === token);
    if (session && !session.revokedAt) {
      session.revokedAt = new Date();
      return true;
    }
    return false;
  }

  public allocateDocumentNumber(businessId: string, documentType: string, fiscalYear: string = "2026"): string {
    let seq = this.numberingSequences.find(
      (s) => s.businessId === businessId && s.documentType === documentType && s.fiscalYear === fiscalYear
    );
    if (!seq) {
      seq = {
        id: crypto.randomUUID(),
        businessId,
        documentType,
        prefix: documentType.substring(0, 3).toUpperCase(),
        currentNumber: 0,
        padding: 6,
        fiscalYear,
      };
      this.numberingSequences.push(seq);
    }
    seq.currentNumber += 1;
    const numStr = seq.currentNumber.toString().padStart(seq.padding, "0");
    return `${seq.prefix}-${fiscalYear}-${numStr}`;
  }

  public postJournalEntry(params: {
    organizationId: string;
    businessId: string;
    branchId?: string | null;
    entryDate: Date;
    periodId: string;
    description: string;
    currency?: string;
    lines: Array<{
      accountId: string;
      branchId?: string | null;
      warehouseId?: string | null;
      debit: number;
      credit: number;
      description?: string;
    }>;
    actorId: string;
    actorName: string;
  }): JournalEntryRecord {
    if (!params.lines || params.lines.length < 2) {
      throw new Error("Double-entry violation: Journal entry must have at least 2 lines.");
    }

    const totalDebit = params.lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
    const totalCredit = params.lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.0001) {
      throw new Error(
        `Double-entry violation: Total debits (${totalDebit.toFixed(2)}) must equal total credits (${totalCredit.toFixed(2)}).`
      );
    }

    if (totalDebit <= 0) {
      throw new Error("Double-entry violation: Total transaction amount must be greater than zero.");
    }

    for (const line of params.lines) {
      const d = Number(line.debit) || 0;
      const c = Number(line.credit) || 0;
      if (d < 0 || c < 0) {
        throw new Error("Journal lines cannot have negative debit or credit values.");
      }
      if (d === 0 && c === 0) {
        throw new Error("Each journal line must contain either a debit or credit value.");
      }
      if (d > 0 && c > 0) {
        throw new Error("A single journal line cannot contain both debit and credit amounts.");
      }
      const acc = this.accounts.find((a) => a.id === line.accountId);
      if (!acc) {
        throw new Error(`Invalid account ID: ${line.accountId}`);
      }
      if (acc.businessId !== params.businessId) {
        throw new Error(`Account ${acc.code} does not belong to business ${params.businessId}.`);
      }
    }

    const period = this.accountingPeriods.find((p) => p.id === params.periodId);
    if (!period) {
      throw new Error(`Invalid accounting period: ${params.periodId}`);
    }
    if (period.status !== "open") {
      throw new Error(`Cannot post transaction: Accounting period '${period.periodName ?? period.id}' is CLOSED.`);
    }

    const entryId = crypto.randomUUID();
    const entryNumber = this.allocateDocumentNumber(params.businessId, "JOURNAL");

    const journalLines: JournalLineRecord[] = params.lines.map((l, idx) => {
      const acc = this.accounts.find((a) => a.id === l.accountId)!;
      return {
        id: crypto.randomUUID(),
        journalEntryId: entryId,
        accountId: l.accountId,
        accountCode: acc.code,
        accountName: acc.name,
        branchId: l.branchId ?? params.branchId ?? null,
        warehouseId: l.warehouseId ?? null,
        debit: Number(l.debit) || 0,
        credit: Number(l.credit) || 0,
        description: l.description,
        lineOrder: idx + 1,
      };
    });

    const entry: JournalEntryRecord = {
      id: entryId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId ?? null,
      entryNumber,
      entryDate: params.entryDate,
      periodId: params.periodId,
      status: "POSTED",
      description: params.description,
      currency: params.currency || "BDT",
      totalDebit,
      totalCredit,
      isImmutable: true,
      postedAt: new Date(),
      postedBy: params.actorName,
      lines: journalLines,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.journalEntries.push(entry);

    // Atomically create Transactional Outbox event
    this.publishOutboxEvent({
      eventType: "ACCOUNTING_JOURNAL_POSTED",
      aggregateType: "JOURNAL_ENTRY",
      aggregateId: entryId,
      payload: {
        entryNumber,
        businessId: params.businessId,
        totalAmount: totalDebit,
        postedBy: params.actorName,
      },
    });

    // Atomically append Tamper-evident Audit log
    this.recordAuditLog({
      action: "JOURNAL_ENTRY_POSTED",
      entityType: "JOURNAL_ENTRY",
      entityId: entryId,
      reason: `Posted entry ${entryNumber}: ${params.description}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
    });

    return entry;
  }

  public updateJournalEntry(id: string, _updates: Partial<JournalEntryRecord>): never {
    const entry = this.journalEntries.find((e) => e.id === id);
    if (!entry) {
      throw new Error(`Journal entry ${id} not found.`);
    }
    if (entry.isImmutable || entry.status === "POSTED") {
      throw new Error("Posted journal entries are immutable and cannot be altered or deleted. Create a reversing entry instead.");
    }
    throw new Error("Not implemented for non-posted entries.");
  }

  public deleteJournalEntry(id: string): never {
    const entry = this.journalEntries.find((e) => e.id === id);
    if (!entry) {
      throw new Error(`Journal entry ${id} not found.`);
    }
    if (entry.isImmutable || entry.status === "POSTED") {
      throw new Error("Posted journal entries are immutable and cannot be altered or deleted. Create a reversing entry instead.");
    }
    throw new Error("Cannot delete journal entry.");
  }

  public approveApprovalRequest(id: string, approverId: string, approverName: string): ApprovalRequestRecord {
    const req = this.approvalRequests.find((r) => r.id === id);
    if (!req) {
      throw new Error(`Approval request ${id} not found.`);
    }
    if (req.status !== "requested") {
      throw new Error(`Approval request is already ${req.status}.`);
    }
    if (req.requestedById && req.requestedById === approverId) {
      throw new Error("Segregation of duties violation: Maker cannot approve their own request.");
    }
    req.status = "approved";
    req.approvedById = approverId;
    req.approvedByName = approverName;
    req.decidedAt = new Date();

    this.publishOutboxEvent({
      eventType: "APPROVAL_REQUEST_APPROVED",
      aggregateType: "APPROVAL_REQUEST",
      aggregateId: id,
      payload: { documentId: req.documentId, approverName },
    });

    this.recordAuditLog({
      action: "APPROVAL_REQUEST_APPROVED",
      entityType: "APPROVAL_REQUEST",
      entityId: id,
      reason: `Maker-checker approval granted by ${approverName} for action ${req.actionType}`,
    });

    return req;
  }

  public rejectApprovalRequest(id: string, approverId: string, approverName: string, reason?: string): ApprovalRequestRecord {
    const req = this.approvalRequests.find((r) => r.id === id);
    if (!req) {
      throw new Error(`Approval request ${id} not found.`);
    }
    if (req.status !== "requested") {
      throw new Error(`Approval request is already ${req.status}.`);
    }
    if (req.requestedById && req.requestedById === approverId) {
      throw new Error("Segregation of duties violation: Maker cannot reject/decide their own request.");
    }
    req.status = "rejected";
    req.approvedById = approverId;
    req.approvedByName = approverName;
    req.decidedAt = new Date();

    this.publishOutboxEvent({
      eventType: "APPROVAL_REQUEST_REJECTED",
      aggregateType: "APPROVAL_REQUEST",
      aggregateId: id,
      payload: { documentId: req.documentId, rejectedBy: approverName, reason },
    });

    this.recordAuditLog({
      action: "APPROVAL_REQUEST_REJECTED",
      entityType: "APPROVAL_REQUEST",
      entityId: id,
      reason: reason || `Approval request rejected by ${approverName}`,
    });

    return req;
  }

  public publishOutboxEvent(params: {
    eventType: string;
    aggregateType: string;
    aggregateId: string;
    payload: Record<string, unknown>;
  }): OutboxEventRecord {
    const event: OutboxEventRecord = {
      id: crypto.randomUUID(),
      eventType: params.eventType,
      aggregateType: params.aggregateType,
      aggregateId: params.aggregateId,
      payload: params.payload,
      status: "PENDING",
      createdAt: new Date(),
    };
    this.outboxEvents.push(event);
    return event;
  }

  public dispatchOutboxEvents(): number {
    let count = 0;
    for (const ev of this.outboxEvents) {
      if (ev.status === "PENDING") {
        ev.status = "PUBLISHED";
        ev.publishedAt = new Date();
        count++;
      }
    }
    return count;
  }
}

export const store = new EnterpriseDataStore();
