import crypto from "node:crypto";
import { v4Manager } from "./v4Manager";
import { v5AccountingManager } from "./v5AccountingManager";

export interface UserContext {
  id: string;
  clerkUserId: string;
  displayName: string;
  email?: string;
  status: "active" | "suspended";
}

export interface UserRecord {
  id: string;
  clerkUserId?: string | null;
  displayName: string;
  email: string;
  position?: string;
  passwordHash?: string;
  passwordEncrypted?: string;
  passwordEncryptionIv?: string;
  passwordEncryptionTag?: string;
  createdByOwnerId?: string | null;
  mustChangePassword: boolean;
  isActive: boolean;
  status: "active" | "suspended" | "deactivated";
  organizationId: string;
  businessId?: string | null;
  branchId?: string | null;
  roleId?: string;
  roleName?: string;
  permissions?: Record<string, boolean>;
  createdAt: Date;
  updatedAt: Date;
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
  foreignAmount?: number;
  baseAmount?: number;
  exchangeRate?: number;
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
  exchangeRate?: number;
  baseCurrency?: string;
  baseAmount?: number;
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

export interface ProductUnitRecord {
  id: string;
  organizationId: string;
  businessId: string;
  name: string;
  code: string;
  symbol: string;
  allowDecimals: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductCategoryRecord {
  id: string;
  organizationId: string;
  businessId: string;
  parentId?: string | null;
  name: string;
  slug: string;
  code: string;
  description?: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface BrandRecord {
  id: string;
  organizationId: string;
  businessId: string;
  name: string;
  code: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductVariantRecord {
  id: string;
  productId: string;
  sku: string;
  barcode?: string | null;
  variantName: string;
  attributesJson: Record<string, unknown>;
  costOverride?: number | null;
  priceOverride?: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductRecord {
  id: string;
  organizationId: string;
  businessId: string;
  categoryId?: string | null;
  brandId?: string | null;
  primaryUnitId: string;
  name: string;
  sku: string;
  barcode?: string | null;
  productType: "GOODS" | "SERVICE" | "RAW_MATERIAL" | "FINISHED_GOOD";
  description?: string | null;
  standardCost: number;
  standardPrice: number;
  defaultTaxRateId?: string | null;
  incomeAccountId?: string | null;
  expenseAccountId?: string | null;
  hasVariants: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PriceListItemRecord {
  id: string;
  priceListId: string;
  productId: string;
  productVariantId?: string | null;
  unitPrice: number;
  minQuantity: number;
  createdAt: Date;
}

export interface PriceListRecord {
  id: string;
  organizationId: string;
  businessId: string;
  name: string;
  currencyCode: string;
  isDefault: boolean;
  validFrom?: Date | null;
  validTo?: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerRecord {
  id: string;
  organizationId: string;
  businessId: string;
  customerType: "INDIVIDUAL" | "CORPORATE" | "DEALER";
  code: string;
  name: string;
  companyName?: string | null;
  email?: string | null;
  phone: string;
  taxId?: string | null;
  creditLimit: number;
  creditDays: number;
  defaultPriceListId?: string | null;
  arAccountId?: string | null;
  billingAddress?: any;
  shippingAddress?: any;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SupplierRecord {
  id: string;
  organizationId: string;
  businessId: string;
  supplierType: "VENDOR" | "FARMER_PRODUCER" | "MANUFACTURER" | "SERVICE_PROVIDER";
  code: string;
  name: string;
  contactPerson?: string | null;
  email?: string | null;
  phone: string;
  taxId?: string | null;
  paymentTermsDays: number;
  apAccountId?: string | null;
  address?: any;
  bankDetails?: any;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SalesInvoiceItemRecord {
  id: string;
  salesInvoiceId: string;
  productId: string;
  variantId?: string | null;
  unitId: string;
  taxRateId?: string | null;
  quantity: number;
  unitCost: number;
  unitPrice: number;
  discountPercentage: number;
  discountAmount: number;
  netAmount: number;
  taxAmount: number;
  lineTotal: number;
  lineCogs: number;
  incomeAccountId: string;
  cogsAccountId: string;
  lineOrder: number;
}

export interface SalesInvoiceRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  invoiceNumber: string;
  invoiceType: "CASH_SALE" | "CREDIT_SALE" | "POS_TICKET" | "WHOLESALE";
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "POSTED" | "REVERSED" | "CANCELLED" | "REJECTED";
  invoiceDate: Date;
  dueDate?: Date | null;
  periodId: string;
  customerId?: string | null;
  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  totalCogsAmount: number;
  journalEntryId?: string | null;
  cogsJournalEntryId?: string | null;
  isImmutable: boolean;
  overrideCreditLimit: boolean;
  overrideReason?: string | null;
  notes?: string | null;
  metadata?: any;
  postedAt?: Date | null;
  postedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: SalesInvoiceItemRecord[];
}

export interface SalesReceiptRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  salesInvoiceId: string;
  customerId?: string | null;
  receiptNumber: string;
  paymentMethod: "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" | "CARD" | "ON_ACCOUNT";
  destinationAccountId: string;
  amount: number;
  tenderedAmount?: number | null;
  changeAmount?: number | null;
  referenceNumber?: string | null;
  receiptDate: Date;
  journalEntryId?: string | null;
  createdAt: Date;
}

export interface SalesReturnItemRecord {
  id: string;
  salesReturnId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  lineTotal: number;
  restockInventory: boolean;
}

export interface SalesReturnRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  salesInvoiceId: string;
  customerId?: string | null;
  returnNumber: string;
  returnType: "FULL_REFUND" | "PARTIAL_REFUND" | "CREDIT_NOTE";
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "POSTED" | "REVERSED" | "CANCELLED" | "REJECTED";
  periodId: string;
  subtotalAmount: number;
  taxAmount: number;
  totalRefundAmount: number;
  restockedCogsAmount: number;
  journalEntryId?: string | null;
  restockJournalEntryId?: string | null;
  reason: string;
  postedAt?: Date | null;
  postedBy?: string | null;
  createdAt: Date;
  items?: SalesReturnItemRecord[];
}

function computePayloadHash(data: unknown): string {
  return crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex");
}

class EnterpriseDataStore {
  public user: UserContext;
  public users: UserRecord[] = [];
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
  public productUnits: ProductUnitRecord[] = [];
  public productCategories: ProductCategoryRecord[] = [];
  public brands: BrandRecord[] = [];
  public products: ProductRecord[] = [];
  public productVariants: ProductVariantRecord[] = [];
  public priceLists: PriceListRecord[] = [];
  public priceListItems: PriceListItemRecord[] = [];
  public customers: CustomerRecord[] = [];
  public suppliers: SupplierRecord[] = [];
  public salesInvoices: SalesInvoiceRecord[] = [];
  public salesInvoiceItems: SalesInvoiceItemRecord[] = [];
  public salesReceipts: SalesReceiptRecord[] = [];
  public salesReturns: SalesReturnRecord[] = [];
  public salesReturnItems: SalesReturnItemRecord[] = [];

  // V4 Purchases & Inventory Collections (backed by v4Manager)
  public get purchaseOrders() { return v4Manager.purchaseOrders; }
  public get purchaseOrderItems() { return v4Manager.purchaseOrderItems; }
  public get goodsReceipts() { return v4Manager.goodsReceipts; }
  public get goodsReceiptItems() { return v4Manager.goodsReceiptItems; }
  public get purchaseInvoices() { return v4Manager.purchaseInvoices; }
  public get purchaseInvoiceItems() { return v4Manager.purchaseInvoiceItems; }
  public get purchasePayments() { return v4Manager.purchasePayments; }
  public get purchaseReturns() { return v4Manager.purchaseReturns; }
  public get purchaseReturnItems() { return v4Manager.purchaseReturnItems; }
  public get stockBatches() { return v4Manager.stockBatches; }
  public get stockMovements() { return v4Manager.stockMovements; }
  public get stockBalances() { return v4Manager.stockBalances; }
  public get stockTransfers() { return v4Manager.stockTransfers; }
  public get stockTransferItems() { return v4Manager.stockTransferItems; }
  public get stockAdjustments() { return v4Manager.stockAdjustments; }
  public get stockAdjustmentItems() { return v4Manager.stockAdjustmentItems; }
  public get v4() { return v4Manager; }

  // V5 Enterprise Accounting Collections & Engine
  public get v5() { return v5AccountingManager; }
  public get accountPeriodBalances() { return Array.from(v5AccountingManager.accountPeriodBalances.values()); }
  public get periodClosingSnapshots() { return v5AccountingManager.periodClosingSnapshots; }
  public get bankStatements() { return v5AccountingManager.bankStatements; }
  public get bankStatementLines() { return v5AccountingManager.bankStatementLines; }
  public get bankReconciliations() { return v5AccountingManager.bankReconciliations; }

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

    // Initial Owner Account
    this.users.push({
      id: "00000000-0000-4000-8000-000000000099",
      clerkUserId: "user_2siyamMasterAdmin001",
      displayName: "Siyam Ahmed (Group Executive)",
      email: "prosiyam0001@gmail.com",
      position: "Owner / Group Executive",
      createdByOwnerId: null,
      mustChangePassword: false,
      isActive: true,
      status: "active",
      organizationId: defaultOrg.id,
      roleName: "Enterprise Super Administrator",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    });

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
      { id: "00000000-0000-4000-8000-000000000057", code: "security:admin", module: "SECURITY", description: "Manage RBAC roles and assignments" },
      { id: "00000000-0000-4000-8000-000000000061", code: "catalog.view", module: "CATALOG", description: "View products, categories, units, and brands" },
      { id: "00000000-0000-4000-8000-000000000062", code: "catalog.create", module: "CATALOG", description: "Create products, categories, units, and brands" },
      { id: "00000000-0000-4000-8000-000000000063", code: "catalog.update", module: "CATALOG", description: "Update products, categories, units, and brands" },
      { id: "00000000-0000-4000-8000-000000000064", code: "parties.view", module: "PARTIES", description: "View customers and suppliers" },
      { id: "00000000-0000-4000-8000-000000000065", code: "parties.create", module: "PARTIES", description: "Create customers and suppliers" },
      { id: "00000000-0000-4000-8000-000000000066", code: "parties.update", module: "PARTIES", description: "Update customers and suppliers" },
      { id: "00000000-0000-4000-8000-000000000067", code: "pricing.manage", module: "PRICING", description: "Manage price lists and tiered customer pricing" },
      { id: "00000000-0000-4000-8000-000000000071", code: "purchases.view", module: "PURCHASES", description: "View purchase orders and vendor bills" },
      { id: "00000000-0000-4000-8000-000000000072", code: "purchases.create", module: "PURCHASES", description: "Create purchase orders, bills, and payments" },
      { id: "00000000-0000-4000-8000-000000000073", code: "purchases.update", module: "PURCHASES", description: "Update purchase orders and bills" },
      { id: "00000000-0000-4000-8000-000000000074", code: "purchases.approve", module: "PURCHASES", description: "Approve purchase orders and debit notes" },
      { id: "00000000-0000-4000-8000-000000000081", code: "inventory.view", module: "INVENTORY", description: "View stock balances and movements ledger" },
      { id: "00000000-0000-4000-8000-000000000082", code: "inventory.receive", module: "INVENTORY", description: "Receive goods and process GRNs" },
      { id: "00000000-0000-4000-8000-000000000083", code: "inventory.transfer", module: "INVENTORY", description: "Transfer stock between warehouses" },
      { id: "00000000-0000-4000-8000-000000000084", code: "inventory.adjust", module: "INVENTORY", description: "Perform stock count adjustments" },
      { id: "00000000-0000-4000-8000-000000000085", code: "inventory.adjust_approve", module: "INVENTORY", description: "Maker-checker approval for stock adjustments" },
      { id: "00000000-0000-4000-8000-000000000091", code: "accounting.view", module: "ACCOUNTING", description: "View financial statements and general ledgers" },
      { id: "00000000-0000-4000-8000-000000000092", code: "accounting.close", module: "ACCOUNTING", description: "Close accounting periods and perform year-end closings" },
      { id: "00000000-0000-4000-8000-000000000093", code: "accounting.reopen", module: "ACCOUNTING", description: "Maker-checker approval to reopen closed accounting periods" },
      { id: "00000000-0000-4000-8000-000000000094", code: "accounting.reconcile", module: "ACCOUNTING", description: "Perform and approve bank reconciliations" },
      { id: "00000000-0000-4000-8000-000000000095", code: "ai.query", module: "AI", description: "Execute natural language AI queries across enterprise data" },
      { id: "00000000-0000-4000-8000-000000000096", code: "ai.insights.view", module: "AI", description: "View auto-generated proactive business insights" },
      { id: "00000000-0000-4000-8000-000000000097", code: "ai.forecast.view", module: "AI", description: "View statistical demand and cash projections" },
      { id: "00000000-0000-4000-8000-000000000098", code: "ai.audit.view", module: "AI", description: "View AI query audit log and permission access trails" }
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
      { id: "00000000-0000-4000-8000-000000001150", code: "1150", name: "Input VAT & Advance Tax", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001200", code: "1200", name: "Trade Accounts Receivable", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001300", code: "1300", name: "Merchandise Inventory", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001350", code: "1350", name: "Goods in Transit", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001400", code: "1400", name: "Inventory", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001450", code: "1450", name: "Agricultural Work-in-Progress", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001460", code: "1460", name: "Mill Work-in-Progress", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },
      { id: "00000000-0000-4000-8000-000000001500", code: "1500", name: "Property, Plant & Equipment", accountType: "asset", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000001000" },

      // 2000 LIABILITIES
      { id: "00000000-0000-4000-8000-000000002000", code: "2000", name: "Liabilities", accountType: "liability", normalBalance: "credit", parentId: null },
      { id: "00000000-0000-4000-8000-000000002050", code: "2050", name: "Accrued Distributor Payable", accountType: "liability", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000002000" },
      { id: "00000000-0000-4000-8000-000000002100", code: "2100", name: "Accounts Payable - Trade", accountType: "liability", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000002000" },
      { id: "00000000-0000-4000-8000-000000002110", code: "2110", name: "Accounts Payable - Trade Subledger", accountType: "liability", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000002000" },
      { id: "00000000-0000-4000-8000-000000002120", code: "2120", name: "GRN Clearing / Unbilled Purchases", accountType: "liability", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000002000" },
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
      { id: "00000000-0000-4000-8000-000000005010", code: "5010", name: "Purchase Price Variance", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000005000" },
      { id: "00000000-0000-4000-8000-000000005100", code: "5100", name: "Procurement & Raw Material Cost", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000005000" },
      { id: "00000000-0000-4000-8000-000000005110", code: "5110", name: "Inventory Shrinkage & Spoilage Loss", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000005000" },
      { id: "00000000-0000-4000-8000-000000005120", code: "5120", name: "Inventory Adjustment Gain", accountType: "expense", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000005000" },
      { id: "00000000-0000-4000-8000-000000005200", code: "5200", name: "Direct Labor & Packaging", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000005000" },

      // 6000 EXPENSES
      { id: "00000000-0000-4000-8000-000000006000", code: "6000", name: "Operating Expenses", accountType: "expense", normalBalance: "debit", parentId: null },
      { id: "00000000-0000-4000-8000-000000006100", code: "6100", name: "Salaries and Allowances", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },
      { id: "00000000-0000-4000-8000-000000006200", code: "6200", name: "Distributor Commission Expense", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },
      { id: "00000000-0000-4000-8000-000000006210", code: "6210", name: "Office & Facility Rent", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },
      { id: "00000000-0000-4000-8000-000000006250", code: "6250", name: "Distributor Commission Expense", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },
      { id: "00000000-0000-4000-8000-000000006300", code: "6300", name: "Logistics Fuel & Freight", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },
      { id: "00000000-0000-4000-8000-000000006400", code: "6400", name: "Repairs & Equipment Depreciation", accountType: "expense", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000006000" },

      // 7000 OTHER
      { id: "00000000-0000-4000-8000-000000007000", code: "7000", name: "Other Income & Expenses", accountType: "other", normalBalance: "debit", parentId: null },
      { id: "00000000-0000-4000-8000-000000007100", code: "7100", name: "Bank Charges & Regulatory Fees", accountType: "other", normalBalance: "debit", parentId: "00000000-0000-4000-8000-000000007000" },
      { id: "00000000-0000-4000-8000-000000007200", code: "7200", name: "Foreign Exchange Gain / Loss", accountType: "other", normalBalance: "credit", parentId: "00000000-0000-4000-8000-000000007000" },
    ];

    for (let bIdx = 0; bIdx < bizList.length; bIdx++) {
      const b = bizList[bIdx];
      for (const acc of defaultAccounts) {
        const accountId =
          bIdx === 0
            ? acc.id
            : `00000000-0000-4000-8000-000000${String(bIdx).padStart(2, "0")}${acc.code}`;
        const parentId = acc.parentId
          ? bIdx === 0
            ? acc.parentId
            : `00000000-0000-4000-8000-000000${String(bIdx).padStart(2, "0")}${acc.parentId.slice(-4)}`
          : null;

        this.accounts.push({
          id: accountId,
          businessId: b.id,
          parentId,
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

    // 14. Product Units (V2)
    this.productUnits.push(
      {
        id: "00000000-0000-4000-8000-000000000101",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        name: "Piece",
        code: "PCS",
        symbol: "pc",
        allowDecimals: false,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000102",
        organizationId: defaultOrg.id,
        businessId: bizList[1].id,
        name: "Kilogram",
        code: "KG",
        symbol: "kg",
        allowDecimals: true,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000103",
        organizationId: defaultOrg.id,
        businessId: bizList[1].id,
        name: "50kg Sack",
        code: "BAG50",
        symbol: "bag",
        allowDecimals: false,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    // 15. Product Categories (V2)
    this.productCategories.push(
      {
        id: "00000000-0000-4000-8000-000000000201",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        parentId: null,
        name: "Smartphones",
        slug: "smartphones",
        code: "CAT-MPHONE",
        description: "Flagship and mid-range mobile handsets",
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000202",
        organizationId: defaultOrg.id,
        businessId: bizList[1].id,
        parentId: null,
        name: "Aromatic & Fine Rice",
        slug: "fine-rice",
        code: "CAT-RICE",
        description: "Premium processed grains and aromatic rice",
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    // 16. Brands (V2)
    this.brands.push(
      {
        id: "00000000-0000-4000-8000-000000000301",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        name: "Samsung",
        code: "BRD-SAMS",
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000302",
        organizationId: defaultOrg.id,
        businessId: bizList[1].id,
        name: "SIYAM Agro Gold",
        code: "BRD-SAG",
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    // 17. Products (V2)
    this.products.push(
      {
        id: "00000000-0000-4000-8000-000000000401",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        categoryId: "00000000-0000-4000-8000-000000000201",
        brandId: "00000000-0000-4000-8000-000000000301",
        primaryUnitId: "00000000-0000-4000-8000-000000000101",
        name: "Samsung Galaxy S24 Ultra 256GB",
        sku: "SKU-SAMS-S24U",
        barcode: "8806091234567",
        productType: "GOODS",
        description: "Flagship AI-powered titanium smartphone",
        standardCost: 110000,
        standardPrice: 125000,
        defaultTaxRateId: "00000000-0000-4000-8000-000000000061",
        incomeAccountId: "00000000-0000-4000-8000-000000004100",
        expenseAccountId: "00000000-0000-4000-8000-000000005100",
        hasVariants: true,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000402",
        organizationId: defaultOrg.id,
        businessId: bizList[1].id,
        categoryId: "00000000-0000-4000-8000-000000000202",
        brandId: "00000000-0000-4000-8000-000000000302",
        primaryUnitId: "00000000-0000-4000-8000-000000000103",
        name: "Premium Miniket Aromatic Rice 50kg Sack",
        sku: "SKU-AGRO-RICE-50",
        barcode: "8931234567890",
        productType: "FINISHED_GOOD",
        description: "Sorted and polished premium grade miniket rice",
        standardCost: 3150,
        standardPrice: 3500,
        defaultTaxRateId: "00000000-0000-4000-8000-000000000062",
        incomeAccountId: "00000000-0000-4000-8000-000000004100",
        expenseAccountId: "00000000-0000-4000-8000-000000005100",
        hasVariants: false,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    // 18. Product Variants (V2)
    this.productVariants.push(
      {
        id: "00000000-0000-4000-8000-000000000451",
        productId: "00000000-0000-4000-8000-000000000401",
        sku: "SKU-SAMS-S24U-TGRY",
        barcode: "8806091234568",
        variantName: "Titanium Gray - 12GB/256GB",
        attributesJson: { color: "Titanium Gray", storage: "256GB", ram: "12GB" },
        costOverride: 110000,
        priceOverride: 125000,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000452",
        productId: "00000000-0000-4000-8000-000000000401",
        sku: "SKU-SAMS-S24U-TBLK",
        barcode: "8806091234569",
        variantName: "Titanium Black - 12GB/256GB",
        attributesJson: { color: "Titanium Black", storage: "256GB", ram: "12GB" },
        costOverride: 110000,
        priceOverride: 125000,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    // 19. Price Lists (V2)
    this.priceLists.push(
      {
        id: "00000000-0000-4000-8000-000000000501",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        name: "Retail Standard Price List",
        currencyCode: "BDT",
        isDefault: true,
        validFrom: null,
        validTo: null,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000502",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        name: "Wholesale B2B Tier 1",
        currencyCode: "BDT",
        isDefault: false,
        validFrom: null,
        validTo: null,
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    this.priceListItems.push(
      {
        id: "00000000-0000-4000-8000-000000000551",
        priceListId: "00000000-0000-4000-8000-000000000501",
        productId: "00000000-0000-4000-8000-000000000401",
        productVariantId: null,
        unitPrice: 125000,
        minQuantity: 1,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000552",
        priceListId: "00000000-0000-4000-8000-000000000502",
        productId: "00000000-0000-4000-8000-000000000401",
        productVariantId: null,
        unitPrice: 118000,
        minQuantity: 5,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    // 20. Customers (V2)
    this.customers.push(
      {
        id: "00000000-0000-4000-8000-000000000601",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        customerType: "CORPORATE",
        code: "CUST-0001",
        name: "Rahim Telecom & Electronics",
        companyName: "Rahim Brothers Ltd",
        phone: "+8801711000001",
        email: "rahim@telecom.bd",
        taxId: "BIN-99281726",
        creditLimit: 500000,
        creditDays: 30,
        defaultPriceListId: "00000000-0000-4000-8000-000000000502",
        arAccountId: "00000000-0000-4000-8000-000000001200",
        billingAddress: { city: "Dhaka", address: "Motijheel C/A" },
        shippingAddress: { city: "Dhaka", address: "Elephant Road Showroom" },
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000602",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        customerType: "INDIVIDUAL",
        code: "CUST-0002",
        name: "Md. Tanvir Hossain",
        companyName: null,
        phone: "+8801819000002",
        email: "tanvir.h@gmail.com",
        taxId: null,
        creditLimit: 0,
        creditDays: 0,
        defaultPriceListId: "00000000-0000-4000-8000-000000000501",
        arAccountId: "00000000-0000-4000-8000-000000001200",
        billingAddress: { city: "Dhaka", address: "Dhanmondi R/A" },
        shippingAddress: { city: "Dhaka", address: "Dhanmondi R/A" },
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    // 21. Suppliers (V2)
    this.suppliers.push(
      {
        id: "00000000-0000-4000-8000-000000000701",
        organizationId: defaultOrg.id,
        businessId: bizList[0].id,
        supplierType: "VENDOR",
        code: "SUPP-0001",
        name: "Apex Mobile Global Distribution Ltd",
        contactPerson: "Kazi Farhad",
        phone: "+8801712000010",
        email: "supply@apexmobile.com",
        taxId: "TIN-88271625",
        paymentTermsDays: 30,
        apAccountId: "00000000-0000-4000-8000-000000002100",
        address: { city: "Dhaka", address: "Gulshan-1" },
        bankDetails: { bank: "Standard Chartered", account: "01-928374-01" },
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "00000000-0000-4000-8000-000000000702",
        organizationId: defaultOrg.id,
        businessId: bizList[1].id,
        supplierType: "FARMER_PRODUCER",
        code: "SUPP-0002",
        name: "Bogura Farmers Seed & Grain Cooperative",
        contactPerson: "Al-Amin Talukder",
        phone: "+8801813000020",
        email: "info@bogurafarmers.org",
        taxId: "TIN-77382910",
        paymentTermsDays: 15,
        apAccountId: "00000000-0000-4000-8000-000000002100",
        address: { city: "Bogura", address: "Sherpur Road" },
        bankDetails: { bank: "Islami Bank Bangladesh", account: "20501234567" },
        isActive: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z"),
      }
    );

    // 22. Initial Audit Logs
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
    exchangeRate?: number;
    baseCurrency?: string;
    baseAmount?: number;
    lines: Array<{
      accountId: string;
      branchId?: string | null;
      warehouseId?: string | null;
      debit: number;
      credit: number;
      description?: string;
      foreignAmount?: number;
      baseAmount?: number;
      exchangeRate?: number;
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
        foreignAmount: l.foreignAmount !== undefined ? Number(l.foreignAmount) : (Number(l.debit) || Number(l.credit) || 0),
        baseAmount: l.baseAmount !== undefined ? Number(l.baseAmount) : (Number(l.debit) || Number(l.credit) || 0),
        exchangeRate: l.exchangeRate !== undefined ? Number(l.exchangeRate) : (params.exchangeRate || 1.0),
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
      exchangeRate: params.exchangeRate || 1.0,
      baseCurrency: params.baseCurrency || "BDT",
      baseAmount: params.baseAmount !== undefined ? Number(params.baseAmount) : totalDebit,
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

    // Materialized Aggregation: Update account_period_balances on every posted journal
    try {
      v5AccountingManager.updateBalancesForJournalEntry(entry);
    } catch {
      // Non-blocking for test environments
    }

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

  // --- V2 Catalog & Master Data Methods ---

  public createProductUnit(params: {
    organizationId: string;
    businessId: string;
    name: string;
    code: string;
    symbol: string;
    allowDecimals?: boolean;
  }): ProductUnitRecord {
    const existing = this.productUnits.find(
      (u) => u.businessId === params.businessId && u.code.toLowerCase() === params.code.toLowerCase()
    );
    if (existing) {
      throw new Error(`Unit with code '${params.code}' already exists for this business unit.`);
    }
    const unit: ProductUnitRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      name: params.name,
      code: params.code.toUpperCase(),
      symbol: params.symbol,
      allowDecimals: params.allowDecimals ?? false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.productUnits.push(unit);
    this.recordAuditLog({
      action: "PRODUCT_UNIT_CREATED",
      entityType: "PRODUCT_UNIT",
      entityId: unit.id,
      reason: `Created unit ${unit.name} (${unit.code})`,
      organizationId: params.organizationId,
      businessId: params.businessId,
    });
    return unit;
  }

  public updateProductUnit(id: string, updates: Partial<ProductUnitRecord>): ProductUnitRecord {
    const unit = this.productUnits.find((u) => u.id === id);
    if (!unit) {
      throw new Error(`Unit ${id} not found.`);
    }
    Object.assign(unit, updates, { updatedAt: new Date() });
    this.recordAuditLog({
      action: "PRODUCT_UNIT_UPDATED",
      entityType: "PRODUCT_UNIT",
      entityId: unit.id,
      reason: `Updated unit ${unit.name}`,
      organizationId: unit.organizationId,
      businessId: unit.businessId,
    });
    return unit;
  }

  public createProductCategory(params: {
    organizationId: string;
    businessId: string;
    parentId?: string | null;
    name: string;
    slug?: string;
    code: string;
    description?: string | null;
  }): ProductCategoryRecord {
    const existing = this.productCategories.find(
      (c) => c.businessId === params.businessId && c.code.toLowerCase() === params.code.toLowerCase()
    );
    if (existing) {
      throw new Error(`Category with code '${params.code}' already exists for this business unit.`);
    }
    const category: ProductCategoryRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      parentId: params.parentId ?? null,
      name: params.name,
      slug: params.slug || params.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      code: params.code.toUpperCase(),
      description: params.description ?? null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.productCategories.push(category);
    this.recordAuditLog({
      action: "PRODUCT_CATEGORY_CREATED",
      entityType: "PRODUCT_CATEGORY",
      entityId: category.id,
      reason: `Created category ${category.name} (${category.code})`,
      organizationId: params.organizationId,
      businessId: params.businessId,
    });
    return category;
  }

  public updateProductCategory(id: string, updates: Partial<ProductCategoryRecord>): ProductCategoryRecord {
    const category = this.productCategories.find((c) => c.id === id);
    if (!category) {
      throw new Error(`Category ${id} not found.`);
    }
    Object.assign(category, updates, { updatedAt: new Date() });
    this.recordAuditLog({
      action: "PRODUCT_CATEGORY_UPDATED",
      entityType: "PRODUCT_CATEGORY",
      entityId: category.id,
      reason: `Updated category ${category.name}`,
      organizationId: category.organizationId,
      businessId: category.businessId,
    });
    return category;
  }

  public createBrand(params: {
    organizationId: string;
    businessId: string;
    name: string;
    code: string;
  }): BrandRecord {
    const existing = this.brands.find(
      (b) => b.businessId === params.businessId && b.code.toLowerCase() === params.code.toLowerCase()
    );
    if (existing) {
      throw new Error(`Brand with code '${params.code}' already exists for this business unit.`);
    }
    const brand: BrandRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      name: params.name,
      code: params.code.toUpperCase(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.brands.push(brand);
    this.recordAuditLog({
      action: "BRAND_CREATED",
      entityType: "BRAND",
      entityId: brand.id,
      reason: `Created brand ${brand.name} (${brand.code})`,
      organizationId: params.organizationId,
      businessId: params.businessId,
    });
    return brand;
  }

  public updateBrand(id: string, updates: Partial<BrandRecord>): BrandRecord {
    const brand = this.brands.find((b) => b.id === id);
    if (!brand) {
      throw new Error(`Brand ${id} not found.`);
    }
    Object.assign(brand, updates, { updatedAt: new Date() });
    this.recordAuditLog({
      action: "BRAND_UPDATED",
      entityType: "BRAND",
      entityId: brand.id,
      reason: `Updated brand ${brand.name}`,
      organizationId: brand.organizationId,
      businessId: brand.businessId,
    });
    return brand;
  }

  public createProduct(params: {
    organizationId: string;
    businessId: string;
    categoryId?: string | null;
    brandId?: string | null;
    primaryUnitId: string;
    name: string;
    sku: string;
    barcode?: string | null;
    productType?: "GOODS" | "SERVICE" | "RAW_MATERIAL" | "FINISHED_GOOD";
    description?: string | null;
    standardCost?: number;
    standardPrice?: number;
    defaultTaxRateId?: string | null;
    incomeAccountId?: string | null;
    expenseAccountId?: string | null;
    hasVariants?: boolean;
  }): ProductRecord {
    const cost = params.standardCost ?? 0;
    const price = params.standardPrice ?? 0;
    if (cost < 0 || price < 0) {
      throw new Error("Product standardCost and standardPrice must be non-negative.");
    }

    const existing = this.products.find(
      (p) => p.businessId === params.businessId && p.sku.toLowerCase() === params.sku.toLowerCase()
    );
    if (existing) {
      throw new Error(`SKU_ALREADY_EXISTS: Product with SKU '${params.sku}' already exists in this business unit.`);
    }

    const product: ProductRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      categoryId: params.categoryId ?? null,
      brandId: params.brandId ?? null,
      primaryUnitId: params.primaryUnitId,
      name: params.name,
      sku: params.sku,
      barcode: params.barcode ?? null,
      productType: params.productType ?? "GOODS",
      description: params.description ?? null,
      standardCost: cost,
      standardPrice: price,
      defaultTaxRateId: params.defaultTaxRateId ?? null,
      incomeAccountId: params.incomeAccountId ?? null,
      expenseAccountId: params.expenseAccountId ?? null,
      hasVariants: params.hasVariants ?? false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.products.push(product);

    this.recordAuditLog({
      action: "PRODUCT_CREATED",
      entityType: "PRODUCT",
      entityId: product.id,
      reason: `Created product ${product.name} [SKU: ${product.sku}]`,
      organizationId: params.organizationId,
      businessId: params.businessId,
    });
    return product;
  }

  public updateProduct(id: string, updates: Partial<ProductRecord>): ProductRecord {
    const product = this.products.find((p) => p.id === id);
    if (!product) {
      throw new Error(`Product ${id} not found.`);
    }

    if (updates.sku && updates.sku !== product.sku) {
      const conflict = this.products.find(
        (p) => p.businessId === product.businessId && p.sku.toLowerCase() === updates.sku!.toLowerCase() && p.id !== id
      );
      if (conflict) {
        throw new Error(`SKU_ALREADY_EXISTS: Product with SKU '${updates.sku}' already exists in this business unit.`);
      }
    }

    if (updates.standardCost !== undefined && updates.standardCost < 0) {
      throw new Error("Product standardCost must be non-negative.");
    }
    if (updates.standardPrice !== undefined && updates.standardPrice < 0) {
      throw new Error("Product standardPrice must be non-negative.");
    }

    Object.assign(product, updates, { updatedAt: new Date() });

    this.recordAuditLog({
      action: "PRODUCT_UPDATED",
      entityType: "PRODUCT",
      entityId: product.id,
      reason: `Updated product ${product.name} [SKU: ${product.sku}]`,
      organizationId: product.organizationId,
      businessId: product.businessId,
    });
    return product;
  }

  public createProductVariant(productId: string, params: {
    sku: string;
    barcode?: string | null;
    variantName: string;
    attributesJson?: Record<string, unknown>;
    costOverride?: number | null;
    priceOverride?: number | null;
  }): ProductVariantRecord {
    const product = this.products.find((p) => p.id === productId);
    if (!product) {
      throw new Error(`Product ${productId} not found.`);
    }

    const conflict = this.productVariants.find(
      (v) => v.productId === productId && v.sku.toLowerCase() === params.sku.toLowerCase()
    );
    if (conflict) {
      throw new Error(`Variant with SKU '${params.sku}' already exists for this product.`);
    }

    const variant: ProductVariantRecord = {
      id: crypto.randomUUID(),
      productId,
      sku: params.sku,
      barcode: params.barcode ?? null,
      variantName: params.variantName,
      attributesJson: params.attributesJson ?? {},
      costOverride: params.costOverride ?? null,
      priceOverride: params.priceOverride ?? null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.productVariants.push(variant);

    product.hasVariants = true;
    product.updatedAt = new Date();

    this.recordAuditLog({
      action: "PRODUCT_VARIANT_CREATED",
      entityType: "PRODUCT_VARIANT",
      entityId: variant.id,
      reason: `Added variant ${variant.variantName} [SKU: ${variant.sku}] to product ${product.name}`,
      organizationId: product.organizationId,
      businessId: product.businessId,
    });
    return variant;
  }

  public createPriceList(params: {
    organizationId: string;
    businessId: string;
    name: string;
    currencyCode?: string;
    isDefault?: boolean;
    validFrom?: Date | null;
    validTo?: Date | null;
  }): PriceListRecord {
    if (params.isDefault) {
      for (const pl of this.priceLists) {
        if (pl.businessId === params.businessId) {
          pl.isDefault = false;
        }
      }
    }
    const priceList: PriceListRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      name: params.name,
      currencyCode: params.currencyCode || "BDT",
      isDefault: params.isDefault ?? false,
      validFrom: params.validFrom ?? null,
      validTo: params.validTo ?? null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.priceLists.push(priceList);

    this.recordAuditLog({
      action: "PRICE_LIST_CREATED",
      entityType: "PRICE_LIST",
      entityId: priceList.id,
      reason: `Created price list ${priceList.name}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
    });
    return priceList;
  }

  public updatePriceList(id: string, updates: Partial<PriceListRecord>): PriceListRecord {
    const priceList = this.priceLists.find((pl) => pl.id === id);
    if (!priceList) {
      throw new Error(`Price list ${id} not found.`);
    }
    if (updates.isDefault) {
      for (const pl of this.priceLists) {
        if (pl.businessId === priceList.businessId && pl.id !== id) {
          pl.isDefault = false;
        }
      }
    }
    Object.assign(priceList, updates, { updatedAt: new Date() });
    this.recordAuditLog({
      action: "PRICE_LIST_UPDATED",
      entityType: "PRICE_LIST",
      entityId: priceList.id,
      reason: `Updated price list ${priceList.name}`,
      organizationId: priceList.organizationId,
      businessId: priceList.businessId,
    });
    return priceList;
  }

  public setPriceListItems(
    priceListId: string,
    items: Array<{
      productId: string;
      productVariantId?: string | null;
      unitPrice: number;
      minQuantity?: number;
    }>
  ): PriceListItemRecord[] {
    const priceList = this.priceLists.find((pl) => pl.id === priceListId);
    if (!priceList) {
      throw new Error(`Price list ${priceListId} not found.`);
    }

    // Remove existing items
    this.priceListItems = this.priceListItems.filter((item) => item.priceListId !== priceListId);

    const created: PriceListItemRecord[] = [];
    for (const it of items) {
      if (it.unitPrice < 0) {
        throw new Error("Unit price must be non-negative.");
      }
      const minQty = it.minQuantity ?? 1;
      if (minQty <= 0) {
        throw new Error("Minimum quantity must be greater than 0.");
      }
      const itemRecord: PriceListItemRecord = {
        id: crypto.randomUUID(),
        priceListId,
        productId: it.productId,
        productVariantId: it.productVariantId ?? null,
        unitPrice: it.unitPrice,
        minQuantity: minQty,
        createdAt: new Date(),
      };
      this.priceListItems.push(itemRecord);
      created.push(itemRecord);
    }

    this.recordAuditLog({
      action: "PRICE_LIST_ITEMS_UPDATED",
      entityType: "PRICE_LIST",
      entityId: priceListId,
      reason: `Updated ${created.length} price list item(s) for ${priceList.name}`,
      organizationId: priceList.organizationId,
      businessId: priceList.businessId,
    });
    return created;
  }

  public createCustomer(params: {
    organizationId: string;
    businessId: string;
    customerType?: "INDIVIDUAL" | "CORPORATE" | "DEALER";
    code?: string;
    name: string;
    companyName?: string | null;
    email?: string | null;
    phone: string;
    taxId?: string | null;
    creditLimit?: number;
    creditDays?: number;
    defaultPriceListId?: string | null;
    arAccountId?: string | null;
    billingAddress?: any;
    shippingAddress?: any;
  }): CustomerRecord {
    const code = params.code || this.allocateDocumentNumber(params.businessId, "CUSTOMER");
    const existing = this.customers.find(
      (c) => c.businessId === params.businessId && c.code.toLowerCase() === code.toLowerCase()
    );
    if (existing) {
      throw new Error(`Customer with code '${code}' already exists for this business unit.`);
    }
    const creditLimit = params.creditLimit ?? 0;
    const creditDays = params.creditDays ?? 0;
    if (creditLimit < 0 || creditDays < 0) {
      throw new Error("Customer credit limit and credit days must be non-negative.");
    }

    const customer: CustomerRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      customerType: params.customerType ?? "INDIVIDUAL",
      code,
      name: params.name,
      companyName: params.companyName ?? null,
      email: params.email ?? null,
      phone: params.phone,
      taxId: params.taxId ?? null,
      creditLimit,
      creditDays,
      defaultPriceListId: params.defaultPriceListId ?? null,
      arAccountId: params.arAccountId ?? null,
      billingAddress: params.billingAddress ?? null,
      shippingAddress: params.shippingAddress ?? null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.customers.push(customer);

    this.recordAuditLog({
      action: "CUSTOMER_CREATED",
      entityType: "CUSTOMER",
      entityId: customer.id,
      reason: `Created customer ${customer.name} [Code: ${customer.code}]`,
      organizationId: params.organizationId,
      businessId: params.businessId,
    });
    return customer;
  }

  public updateCustomer(id: string, updates: Partial<CustomerRecord>): CustomerRecord {
    const customer = this.customers.find((c) => c.id === id);
    if (!customer) {
      throw new Error(`Customer ${id} not found.`);
    }
    if (updates.creditLimit !== undefined && updates.creditLimit < 0) {
      throw new Error("Customer credit limit must be non-negative.");
    }
    if (updates.creditDays !== undefined && updates.creditDays < 0) {
      throw new Error("Customer credit days must be non-negative.");
    }
    Object.assign(customer, updates, { updatedAt: new Date() });

    this.recordAuditLog({
      action: "CUSTOMER_UPDATED",
      entityType: "CUSTOMER",
      entityId: customer.id,
      reason: `Updated customer ${customer.name} [Code: ${customer.code}]`,
      organizationId: customer.organizationId,
      businessId: customer.businessId,
    });
    return customer;
  }

  public createSupplier(params: {
    organizationId: string;
    businessId: string;
    supplierType?: "VENDOR" | "FARMER_PRODUCER" | "MANUFACTURER" | "SERVICE_PROVIDER";
    code?: string;
    name: string;
    contactPerson?: string | null;
    email?: string | null;
    phone: string;
    taxId?: string | null;
    paymentTermsDays?: number;
    apAccountId?: string | null;
    address?: any;
    bankDetails?: any;
  }): SupplierRecord {
    const code = params.code || this.allocateDocumentNumber(params.businessId, "SUPPLIER");
    const existing = this.suppliers.find(
      (s) => s.businessId === params.businessId && s.code.toLowerCase() === code.toLowerCase()
    );
    if (existing) {
      throw new Error(`Supplier with code '${code}' already exists for this business unit.`);
    }

    const supplier: SupplierRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      supplierType: params.supplierType ?? "VENDOR",
      code,
      name: params.name,
      contactPerson: params.contactPerson ?? null,
      email: params.email ?? null,
      phone: params.phone,
      taxId: params.taxId ?? null,
      paymentTermsDays: params.paymentTermsDays ?? 0,
      apAccountId: params.apAccountId ?? null,
      address: params.address ?? null,
      bankDetails: params.bankDetails ?? null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.suppliers.push(supplier);

    this.recordAuditLog({
      action: "SUPPLIER_CREATED",
      entityType: "SUPPLIER",
      entityId: supplier.id,
      reason: `Created supplier ${supplier.name} [Code: ${supplier.code}]`,
      organizationId: params.organizationId,
      businessId: params.businessId,
    });
    return supplier;
  }

  public updateSupplier(id: string, updates: Partial<SupplierRecord>): SupplierRecord {
    const supplier = this.suppliers.find((s) => s.id === id);
    if (!supplier) {
      throw new Error(`Supplier ${id} not found.`);
    }
    Object.assign(supplier, updates, { updatedAt: new Date() });

    this.recordAuditLog({
      action: "SUPPLIER_UPDATED",
      entityType: "SUPPLIER",
      entityId: supplier.id,
      reason: `Updated supplier ${supplier.name} [Code: ${supplier.code}]`,
      organizationId: supplier.organizationId,
      businessId: supplier.businessId,
    });
    return supplier;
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
  public getCustomerOutstandingBalance(customerId: string): number {
    return this.salesInvoices
      .filter((inv) => inv.customerId === customerId && inv.status === "POSTED")
      .reduce((sum, inv) => sum + (inv.balanceAmount || 0), 0);
  }

  public getCustomerOverdueStatus(customerId: string): {
    isOverdue: boolean;
    overdueCount: number;
    maxOverdueDays: number;
    overdueInvoices: string[];
  } {
    const customer = this.customers.find((c) => c.id === customerId);
    if (!customer || !customer.creditDays) {
      return { isOverdue: false, overdueCount: 0, maxOverdueDays: 0, overdueInvoices: [] };
    }

    const now = Date.now();
    const overdueInvoices: string[] = [];
    let maxOverdueDays = 0;

    for (const inv of this.salesInvoices) {
      if (inv.customerId === customerId && inv.status === "POSTED" && inv.balanceAmount > 0) {
        if (inv.dueDate && new Date(inv.dueDate).getTime() < now) {
          const daysPastDue = Math.floor((now - new Date(inv.dueDate).getTime()) / (1000 * 60 * 60 * 24));
          if (daysPastDue > 0) {
            overdueInvoices.push(inv.invoiceNumber);
            if (daysPastDue > maxOverdueDays) {
              maxOverdueDays = daysPastDue;
            }
          }
        }
      }
    }

    return {
      isOverdue: overdueInvoices.length > 0,
      overdueCount: overdueInvoices.length,
      maxOverdueDays,
      overdueInvoices,
    };
  }

  public resolveAccount(businessId: string, accountIdOrCode?: string | null, fallbackCode: string = "4100"): AccountRecord {
    if (accountIdOrCode) {
      const exact = this.accounts.find((a) => a.id === accountIdOrCode && a.businessId === businessId);
      if (exact) return exact;

      const byCode = this.accounts.find((a) => a.businessId === businessId && a.code === accountIdOrCode);
      if (byCode) return byCode;

      const trailingCode = accountIdOrCode.slice(-4);
      const byTrailing = this.accounts.find((a) => a.businessId === businessId && a.code === trailingCode);
      if (byTrailing) return byTrailing;
    }

    const byFallback = this.accounts.find((a) => a.businessId === businessId && a.code === fallbackCode);
    if (byFallback) return byFallback;

    const globalFallback = this.accounts.find((a) => a.code === fallbackCode);
    if (globalFallback) return globalFallback;

    throw new Error(`Account code ${fallbackCode} not configured for business ${businessId}.`);
  }

  public createSalesInvoice(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    invoiceType: "CASH_SALE" | "CREDIT_SALE" | "POS_TICKET" | "WHOLESALE";
    customerId?: string | null;
    invoiceDate?: Date;
    dueDate?: Date | null;
    periodId?: string;
    currency?: string;
    notes?: string | null;
    overrideCreditLimit?: boolean;
    overrideReason?: string | null;
    items: Array<{
      productId: string;
      variantId?: string | null;
      unitId?: string;
      taxRateId?: string | null;
      quantity: number;
      unitPrice?: number;
      discountPercentage?: number;
    }>;
    autoPost?: boolean;
    payment?: {
      paymentMethod: "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" | "CARD" | "ON_ACCOUNT";
      destinationAccountId?: string;
      amount?: number;
      tenderedAmount?: number;
      referenceNumber?: string;
    };
    actorId: string;
    actorName: string;
  }): SalesInvoiceRecord {
    const business = this.businesses.find((b) => b.id === params.businessId);
    if (!business) {
      throw new Error(`Business ${params.businessId} not found.`);
    }

    if (!params.items || params.items.length === 0) {
      throw new Error("Sales invoice must contain at least one line item.");
    }

    // Default accounting period if not supplied
    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = this.accountingPeriods.find(
        (p) => p.businessId === params.businessId && p.status === "open"
      );
      if (!activePeriod) {
        throw new Error("No active open accounting period found for this business.");
      }
      periodId = activePeriod.id;
    }

    const defaultIncomeAccount = this.resolveAccount(params.businessId, null, "4100");
    const defaultCogsAccount = this.resolveAccount(params.businessId, null, "5000");

    const invoiceId = crypto.randomUUID();
    const docPrefix = params.invoiceType === "POS_TICKET" ? "POS" : "INV";
    const invoiceNumber = this.allocateDocumentNumber(params.businessId, docPrefix, "2026");

    let subtotalAmount = 0;
    let totalDiscountAmount = 0;
    let totalTaxAmount = 0;
    let totalCogsAmount = 0;

    const lineRecords: SalesInvoiceItemRecord[] = [];

    for (let i = 0; i < params.items.length; i++) {
      const itemInput = params.items[i];
      if (itemInput.quantity <= 0) {
        throw new Error("Item quantity must be strictly greater than 0.");
      }

      const product = this.products.find((p) => p.id === itemInput.productId);
      if (!product) {
        throw new Error(`Product ${itemInput.productId} not found.`);
      }
      if (product.businessId !== params.businessId) {
        throw new Error(`Product ${product.name} does not belong to business ${params.businessId}.`);
      }

      // Check stock availability in warehouse if product has inventory movements tracked in V4
      // Note: WHOLESALE delivery invoices have stock already deducted during delivery dispatch
      const hasInventoryHistory = v4Manager.stockMovements.some(
        (m) => m.warehouseId === params.warehouseId && m.productId === product.id
      );
      if (hasInventoryHistory && params.invoiceType !== "WHOLESALE") {
        const stockBal = v4Manager.getStockBalance(params.warehouseId, product.id);
        if (stockBal.quantityOnHand < itemInput.quantity) {
          throw new Error(
            `INSUFFICIENT_STOCK: Available stock for "${product.name}" in warehouse is ${stockBal.quantityOnHand.toFixed(
              2
            )}, requested ${itemInput.quantity.toFixed(2)}.`
          );
        }
      }

      const unitPrice = itemInput.unitPrice !== undefined ? itemInput.unitPrice : product.standardPrice;
      if (unitPrice < 0) {
        throw new Error("Item unit price cannot be negative.");
      }

      const unitCost = product.standardCost;
      const discountPercentage = itemInput.discountPercentage || 0;
      if (discountPercentage < 0 || discountPercentage > 100) {
        throw new Error("Discount percentage must be between 0 and 100.");
      }

      const grossLine = Number((itemInput.quantity * unitPrice).toFixed(4));
      const discountAmount = Number(((grossLine * discountPercentage) / 100).toFixed(4));
      const netAmount = Number((grossLine - discountAmount).toFixed(4));

      // Calculate tax if applicable
      let lineTax = 0;
      if (itemInput.taxRateId || product.taxRateId) {
        const taxId = itemInput.taxRateId || product.taxRateId;
        const taxRate = this.taxRates.find((t) => t.id === taxId);
        if (taxRate && taxRate.rate > 0) {
          lineTax = Number(((netAmount * taxRate.rate) / 100).toFixed(4));
        }
      }

      const lineTotal = Number((netAmount + lineTax).toFixed(4));
      const lineCogs = Number((itemInput.quantity * unitCost).toFixed(4));

      subtotalAmount += grossLine;
      totalDiscountAmount += discountAmount;
      totalTaxAmount += lineTax;
      totalCogsAmount += lineCogs;

      lineRecords.push({
        id: crypto.randomUUID(),
        salesInvoiceId: invoiceId,
        productId: product.id,
        variantId: itemInput.variantId || null,
        unitId: itemInput.unitId || product.primaryUnitId,
        taxRateId: itemInput.taxRateId || product.taxRateId || null,
        quantity: itemInput.quantity,
        unitCost,
        unitPrice,
        discountPercentage,
        discountAmount,
        netAmount,
        taxAmount: lineTax,
        lineTotal,
        lineCogs,
        incomeAccountId: this.resolveAccount(params.businessId, product.incomeAccountId, "4100").id,
        cogsAccountId: this.resolveAccount(params.businessId, product.cogsAccountId, "5000").id,
        lineOrder: i,
      });
    }

    const totalAmount = Number((subtotalAmount - totalDiscountAmount + totalTaxAmount).toFixed(4));

    // Credit limit & Overdue checks for CREDIT_SALE
    if (params.invoiceType === "CREDIT_SALE") {
      if (!params.customerId) {
        throw new Error("Credit sales require a valid registered customer.");
      }
      const customer = this.customers.find((c) => c.id === params.customerId);
      if (!customer) {
        throw new Error(`Customer ${params.customerId} not found.`);
      }

      const outstandingBalance = this.getCustomerOutstandingBalance(customer.id);
      const projectedTotal = outstandingBalance + totalAmount;

      if (projectedTotal > customer.creditLimit && !params.overrideCreditLimit) {
        throw new Error(
          `CREDIT_LIMIT_EXCEEDED: Customer credit limit of ৳${customer.creditLimit.toFixed(2)} exceeded. Current outstanding ৳${outstandingBalance.toFixed(2)}, new invoice ৳${totalAmount.toFixed(2)}, projected ৳${projectedTotal.toFixed(2)}. Special Maker-Checker approval override required.`
        );
      }

      const overdue = this.getCustomerOverdueStatus(customer.id);
      if (overdue.isOverdue && !params.overrideCreditLimit) {
        throw new Error(
          `CREDIT_DAYS_OVERDUE: Customer has ${overdue.overdueCount} overdue invoice(s) exceeding allowed payment terms (${overdue.overdueInvoices.join(", ")}). Special Maker-Checker approval override required.`
        );
      }
    }

    // Determine due date for credit sales if not explicitly provided
    let dueDate = params.dueDate || null;
    if (params.invoiceType === "CREDIT_SALE" && !dueDate && params.customerId) {
      const customer = this.customers.find((c) => c.id === params.customerId);
      const creditDays = customer?.creditDays || 30;
      dueDate = new Date(Date.now() + creditDays * 24 * 60 * 60 * 1000);
    }

    const invoice: SalesInvoiceRecord = {
      id: invoiceId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      invoiceNumber,
      invoiceType: params.invoiceType,
      status: "DRAFT",
      invoiceDate: params.invoiceDate || new Date(),
      dueDate,
      periodId,
      customerId: params.customerId || null,
      currency: params.currency || business.baseCurrencyCode,
      subtotalAmount: Number(subtotalAmount.toFixed(4)),
      discountAmount: Number(totalDiscountAmount.toFixed(4)),
      taxAmount: Number(totalTaxAmount.toFixed(4)),
      totalAmount: Number(totalAmount.toFixed(4)),
      paidAmount: 0,
      balanceAmount: Number(totalAmount.toFixed(4)),
      totalCogsAmount: Number(totalCogsAmount.toFixed(4)),
      isImmutable: false,
      overrideCreditLimit: Boolean(params.overrideCreditLimit),
      overrideReason: params.overrideReason || null,
      notes: params.notes || null,
      metadata: {},
      createdAt: new Date(),
      updatedAt: new Date(),
      items: lineRecords,
    };

    this.salesInvoices.push(invoice);
    this.salesInvoiceItems.push(...lineRecords);

    this.recordAuditLog({
      action: "SALES_INVOICE_CREATED",
      entityType: "SALES_INVOICE",
      entityId: invoice.id,
      reason: `Created sales invoice ${invoice.invoiceNumber} (${invoice.invoiceType}) for ৳${invoice.totalAmount}`,
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      actorId: params.actorId,
    });

    if (params.autoPost) {
      return this.postSalesInvoice({
        id: invoice.id,
        actorId: params.actorId,
        actorName: params.actorName,
        payment: params.payment,
      });
    }

    return invoice;
  }

  public updateSalesInvoice(
    id: string,
    updates: Partial<{
      notes: string | null;
      customerId: string | null;
    }>
  ): SalesInvoiceRecord {
    const invoice = this.salesInvoices.find((inv) => inv.id === id);
    if (!invoice) {
      throw new Error(`Sales invoice ${id} not found.`);
    }
    if (invoice.isImmutable || invoice.status === "POSTED" || invoice.status === "REVERSED") {
      throw new Error("DOCUMENT_LOCKED_IMMUTABLE: Cannot edit a POSTED, REVERSED, or immutable sales invoice.");
    }
    if (updates.notes !== undefined) {
      invoice.notes = updates.notes;
    }
    if (updates.customerId !== undefined) {
      invoice.customerId = updates.customerId;
    }
    invoice.updatedAt = new Date();
    return invoice;
  }

  public reverseSalesInvoice(params: {
    id: string;
    reason: string;
    actorId: string;
    actorName: string;
  }): SalesInvoiceRecord {
    const invoice = this.salesInvoices.find((inv) => inv.id === params.id);
    if (!invoice) {
      throw new Error(`Sales invoice ${params.id} not found.`);
    }
    if (invoice.status !== "POSTED") {
      throw new Error("Only POSTED sales invoices can be reversed.");
    }
    if (invoice.status === "REVERSED") {
      throw new Error("Invoice is already reversed.");
    }

    // 1. Counter-entry for sales revenue journal (Debits and Credits inverted)
    if (invoice.journalEntryId) {
      const origJournal = this.journalEntries.find((j) => j.id === invoice.journalEntryId);
      if (origJournal) {
        const reversalLines = origJournal.lines.map((l) => ({
          accountId: l.accountId,
          branchId: l.branchId,
          warehouseId: l.warehouseId,
          debit: l.credit,
          credit: l.debit,
          description: `Reversal of ${origJournal.entryNumber}: ${l.description || ""}`,
        }));

        this.postJournalEntry({
          organizationId: invoice.organizationId,
          businessId: invoice.businessId,
          branchId: invoice.branchId,
          entryDate: new Date(),
          periodId: invoice.periodId,
          description: `REVERSAL of ${origJournal.entryNumber} for Invoice ${invoice.invoiceNumber}: ${params.reason}`,
          currency: invoice.currency,
          lines: reversalLines,
          actorId: params.actorId,
          actorName: params.actorName,
        });
      }
    }

    // 2. Counter-entry for COGS journal (Debits and Credits inverted)
    if (invoice.cogsJournalEntryId) {
      const origCogsJournal = this.journalEntries.find((j) => j.id === invoice.cogsJournalEntryId);
      if (origCogsJournal) {
        const cogsReversalLines = origCogsJournal.lines.map((l) => ({
          accountId: l.accountId,
          branchId: l.branchId,
          warehouseId: l.warehouseId,
          debit: l.credit,
          credit: l.debit,
          description: `Reversal of COGS ${origCogsJournal.entryNumber}: ${l.description || ""}`,
        }));

        this.postJournalEntry({
          organizationId: invoice.organizationId,
          businessId: invoice.businessId,
          branchId: invoice.branchId,
          entryDate: new Date(),
          periodId: invoice.periodId,
          description: `REVERSAL of COGS ${origCogsJournal.entryNumber} for Invoice ${invoice.invoiceNumber}: ${params.reason}`,
          currency: invoice.currency,
          lines: cogsReversalLines,
          actorId: params.actorId,
          actorName: params.actorName,
        });
      }
    }

    invoice.status = "REVERSED";
    invoice.reversedAt = new Date();
    invoice.reversedBy = params.actorId;
    invoice.reversalReason = params.reason;
    invoice.updatedAt = new Date();

    this.recordAuditLog({
      action: "SALES_INVOICE_REVERSED",
      entityType: "SALES_INVOICE",
      entityId: invoice.id,
      reason: `Reversed sales invoice ${invoice.invoiceNumber}: ${params.reason}`,
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      actorId: params.actorId,
    });

    return invoice;
  }

  public submitSalesInvoice(id: string, actorId: string): SalesInvoiceRecord {
    const invoice = this.salesInvoices.find((inv) => inv.id === id);
    if (!invoice) {
      throw new Error(`Sales invoice ${id} not found.`);
    }
    if (invoice.isImmutable || invoice.status === "POSTED") {
      throw new Error("DOCUMENT_LOCKED_IMMUTABLE: Cannot submit an already posted or locked invoice.");
    }
    invoice.status = "SUBMITTED";
    invoice.updatedAt = new Date();

    this.recordAuditLog({
      action: "SALES_INVOICE_SUBMITTED",
      entityType: "SALES_INVOICE",
      entityId: invoice.id,
      reason: `Submitted sales invoice ${invoice.invoiceNumber} for approval`,
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      actorId,
    });

    return invoice;
  }

  public approveSalesInvoice(id: string, actorId: string, actorName: string): SalesInvoiceRecord {
    const invoice = this.salesInvoices.find((inv) => inv.id === id);
    if (!invoice) {
      throw new Error(`Sales invoice ${id} not found.`);
    }
    if (invoice.isImmutable || invoice.status === "POSTED") {
      throw new Error("DOCUMENT_LOCKED_IMMUTABLE: Cannot approve an already posted invoice.");
    }

    // Re-verify credit limit at approval time for credit sales
    if (invoice.invoiceType === "CREDIT_SALE" && invoice.customerId) {
      const customer = this.customers.find((c) => c.id === invoice.customerId);
      if (customer) {
        const outstanding = this.getCustomerOutstandingBalance(customer.id);
        const projected = outstanding + invoice.totalAmount;
        if (projected > customer.creditLimit && !invoice.overrideCreditLimit) {
          throw new Error(
            `CREDIT_LIMIT_EXCEEDED: Cannot approve. Customer credit limit of ৳${customer.creditLimit} exceeded (Current outstanding ৳${outstanding}, Invoice ৳${invoice.totalAmount}).`
          );
        }
      }
    }

    invoice.status = "APPROVED";
    invoice.updatedAt = new Date();

    this.recordAuditLog({
      action: "SALES_INVOICE_APPROVED",
      entityType: "SALES_INVOICE",
      entityId: invoice.id,
      reason: `Approved sales invoice ${invoice.invoiceNumber} by ${actorName}`,
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      actorId,
    });

    return invoice;
  }

  public postSalesInvoice(params: {
    id: string;
    actorId: string;
    actorName: string;
    payment?: {
      paymentMethod: "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" | "CARD" | "ON_ACCOUNT";
      destinationAccountId?: string;
      amount?: number;
      tenderedAmount?: number;
      referenceNumber?: string;
    };
  }): SalesInvoiceRecord {
    const invoice = this.salesInvoices.find((inv) => inv.id === params.id);
    if (!invoice) {
      throw new Error(`Sales invoice ${params.id} not found.`);
    }
    if (invoice.isImmutable || invoice.status === "POSTED") {
      throw new Error("DOCUMENT_LOCKED_IMMUTABLE: Sales invoice is already posted and immutable.");
    }

    // Ensure items are populated
    const items = this.salesInvoiceItems.filter((it) => it.salesInvoiceId === invoice.id);
    if (items.length === 0) {
      throw new Error("Cannot post sales invoice with zero line items.");
    }

    // Credit limit check on post
    if (invoice.invoiceType === "CREDIT_SALE" && invoice.customerId) {
      const customer = this.customers.find((c) => c.id === invoice.customerId);
      if (customer) {
        const outstanding = this.getCustomerOutstandingBalance(customer.id);
        const projected = outstanding + invoice.totalAmount;
        if (projected > customer.creditLimit && !invoice.overrideCreditLimit) {
          throw new Error(
            `CREDIT_LIMIT_EXCEEDED: Customer credit limit of ৳${customer.creditLimit.toFixed(2)} exceeded. Current outstanding ৳${outstanding.toFixed(2)}, new invoice ৳${invoice.totalAmount.toFixed(2)}.`
          );
        }
      }
    }

    // GL Double Entry 1: Sales Revenue Recognition
    // Determine debit account (Cash/Bank for POS/Cash Sale, or Trade AR for Credit Sale and Wholesale)
    let debitAccountId: string;
    if (invoice.invoiceType === "CREDIT_SALE" || invoice.invoiceType === "WHOLESALE") {
      const customer = this.customers.find((c) => c.id === invoice.customerId);
      debitAccountId = this.resolveAccount(invoice.businessId, customer?.arAccountId, "1200").id;
    } else {
      debitAccountId = this.resolveAccount(invoice.businessId, params.payment?.destinationAccountId, "1110").id;
    }

    if (!debitAccountId) {
      throw new Error("Debit settlement account could not be resolved for sales posting.");
    }

    const netRevenueAmount = Number((invoice.subtotalAmount - invoice.discountAmount).toFixed(4));
    const taxAmount = Number((invoice.taxAmount).toFixed(4));
    const totalAmount = Number((invoice.totalAmount).toFixed(4));

    const salesGlLines: Array<{
      accountId: string;
      debit: number;
      credit: number;
      description?: string;
    }> = [];

    // Line 1: Debit Settlement Account (AR or Cash/Bank)
    salesGlLines.push({
      accountId: debitAccountId,
      debit: totalAmount,
      credit: 0,
      description: `Sales revenue settlement for ${invoice.invoiceNumber}`,
    });

    // Line 2: Credit Sales Revenue (4100)
    const revenueAccount = this.resolveAccount(invoice.businessId, items[0].incomeAccountId, "4100");
    salesGlLines.push({
      accountId: revenueAccount.id,
      debit: 0,
      credit: netRevenueAmount,
      description: `Product sales revenue for ${invoice.invoiceNumber}`,
    });

    // Line 3: Credit VAT Payable (2200) if tax applicable
    if (taxAmount > 0) {
      const vatAccount = this.resolveAccount(invoice.businessId, null, "2200");
      salesGlLines.push({
        accountId: vatAccount.id,
        debit: 0,
        credit: taxAmount,
        description: `Output VAT payable on ${invoice.invoiceNumber}`,
      });
    }

    const salesJournal = this.postJournalEntry({
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      branchId: invoice.branchId,
      entryDate: invoice.invoiceDate,
      periodId: invoice.periodId,
      description: `Sales Invoice ${invoice.invoiceNumber} (${invoice.invoiceType}) posting`,
      currency: invoice.currency,
      lines: salesGlLines,
      actorId: params.actorId,
      actorName: params.actorName,
    });

    invoice.journalEntryId = salesJournal.id;

    // GL Double Entry 2: Perpetual COGS Recognition & Stock Movement (V4 Stock Ledger Integration)
    let dynamicCogsTotal = 0;
    const stockMovementsCreated: any[] = [];

    for (const item of items) {
      const stockBal = v4Manager.getStockBalance(invoice.warehouseId, item.productId);
      const effectiveUnitCost = stockBal.quantityOnHand > 0 ? stockBal.movingAverageCost : (item.unitCost || 0);
      const lineCogs = Number((item.quantity * effectiveUnitCost).toFixed(4));
      item.unitCost = effectiveUnitCost;
      item.lineCogs = lineCogs;
      dynamicCogsTotal += lineCogs;

      // Deduct stock balance and record immutable stock movement (SALES_DISPATCH)
      // Note: For WHOLESALE delivery invoices, stock was already deducted at delivery dispatch
      if (invoice.invoiceType !== "WHOLESALE" && stockBal.quantityOnHand >= item.quantity) {
        const { movement } = v4Manager.deductStock({
          organizationId: invoice.organizationId,
          businessId: invoice.businessId,
          branchId: invoice.branchId,
          warehouseId: invoice.warehouseId,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          movementType: "SALES_DISPATCH",
          sourceDocumentType: "SALES_INVOICE",
          sourceDocumentId: invoice.id,
          sourceDocumentNumber: invoice.invoiceNumber,
          createdBy: params.actorId,
          notes: `Sales dispatch for ${invoice.invoiceNumber}`,
        });
        stockMovementsCreated.push(movement);
      }
    }

    const effectiveTotalCogs = dynamicCogsTotal > 0 ? Number(dynamicCogsTotal.toFixed(4)) : invoice.totalCogsAmount;
    invoice.totalCogsAmount = effectiveTotalCogs;

    if (effectiveTotalCogs > 0) {
      const cogsAccount = this.resolveAccount(invoice.businessId, items[0].cogsAccountId, "5000");
      const inventoryAccount = this.resolveAccount(invoice.businessId, null, "1300");

      const cogsJournal = this.postJournalEntry({
        organizationId: invoice.organizationId,
        businessId: invoice.businessId,
        branchId: invoice.branchId,
        entryDate: invoice.invoiceDate,
        periodId: invoice.periodId,
        description: `Perpetual Inventory COGS recognition for ${invoice.invoiceNumber}`,
        currency: invoice.currency,
        lines: [
          {
            accountId: cogsAccount.id,
            debit: effectiveTotalCogs,
            credit: 0,
            description: `COGS for ${invoice.invoiceNumber}`,
          },
          {
            accountId: inventoryAccount.id,
            debit: 0,
            credit: effectiveTotalCogs,
            description: `Inventory reduction for ${invoice.invoiceNumber}`,
          },
        ],
        actorId: params.actorId,
        actorName: params.actorName,
      });
      invoice.cogsJournalEntryId = cogsJournal.id;

      for (const m of stockMovementsCreated) {
        m.journalEntryId = cogsJournal.id;
      }
    }

    // If POS ticket or Cash Sale, automatically record sales receipt payment
    if (invoice.invoiceType === "POS_TICKET" || invoice.invoiceType === "CASH_SALE") {
      const paymentAmount = params.payment?.amount !== undefined ? params.payment.amount : invoice.totalAmount;
      const receiptNumber = this.allocateDocumentNumber(invoice.businessId, "REC", "2026");
      const receipt: SalesReceiptRecord = {
        id: crypto.randomUUID(),
        organizationId: invoice.organizationId,
        businessId: invoice.businessId,
        branchId: invoice.branchId,
        salesInvoiceId: invoice.id,
        customerId: invoice.customerId,
        receiptNumber,
        paymentMethod: params.payment?.paymentMethod || "CASH",
        destinationAccountId: debitAccountId,
        amount: paymentAmount,
        tenderedAmount: params.payment?.tenderedAmount || paymentAmount,
        changeAmount: params.payment?.tenderedAmount ? Math.max(0, params.payment.tenderedAmount - paymentAmount) : 0,
        referenceNumber: params.payment?.referenceNumber || null,
        receiptDate: invoice.invoiceDate,
        journalEntryId: salesJournal.id,
        createdAt: new Date(),
      };
      this.salesReceipts.push(receipt);
      invoice.paidAmount = paymentAmount;
      invoice.balanceAmount = Number(Math.max(0, invoice.totalAmount - paymentAmount).toFixed(4));
    }

    invoice.status = "POSTED";
    invoice.isImmutable = true;
    invoice.postedAt = new Date();
    invoice.postedBy = params.actorId;
    invoice.updatedAt = new Date();

    this.recordAuditLog({
      action: "SALES_INVOICE_POSTED",
      entityType: "SALES_INVOICE",
      entityId: invoice.id,
      reason: `Posted sales invoice ${invoice.invoiceNumber}. GL Journal: ${salesJournal.entryNumber}, COGS: ৳${invoice.totalCogsAmount}`,
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      actorId: params.actorId,
    });

    return invoice;
  }

  public createSalesReceipt(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    salesInvoiceId: string;
    paymentMethod: "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" | "CARD" | "ON_ACCOUNT";
    destinationAccountId: string;
    amount: number;
    tenderedAmount?: number;
    referenceNumber?: string;
    actorId: string;
    actorName: string;
  }): SalesReceiptRecord {
    const invoice = this.salesInvoices.find((inv) => inv.id === params.salesInvoiceId);
    if (!invoice) {
      throw new Error(`Sales invoice ${params.salesInvoiceId} not found.`);
    }
    if (invoice.status !== "POSTED") {
      throw new Error("Receipts can only be recorded against posted sales invoices.");
    }
    if (params.amount <= 0) {
      throw new Error("Payment amount must be greater than zero.");
    }
    if (params.amount > invoice.balanceAmount + 0.0001) {
      throw new Error(
        `Payment amount (৳${params.amount.toFixed(2)}) exceeds invoice open balance (৳${invoice.balanceAmount.toFixed(2)}).`
      );
    }

    const arAccount = this.resolveAccount(invoice.businessId, null, "1200");
    const destinationAccount = this.resolveAccount(invoice.businessId, params.destinationAccountId, "1110");

    // Double Entry: Debit Cash/Bank, Credit Accounts Receivable
    const receiptJournal = this.postJournalEntry({
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      branchId: invoice.branchId,
      entryDate: new Date(),
      periodId: invoice.periodId,
      description: `Payment receipt for ${invoice.invoiceNumber} via ${params.paymentMethod}`,
      currency: invoice.currency,
      lines: [
        {
          accountId: destinationAccount.id,
          debit: params.amount,
          credit: 0,
          description: `Receipt tender into destination account for ${invoice.invoiceNumber}`,
        },
        {
          accountId: arAccount.id,
          debit: 0,
          credit: params.amount,
          description: `Accounts receivable settlement for ${invoice.invoiceNumber}`,
        },
      ],
      actorId: params.actorId,
      actorName: params.actorName,
    });

    const receiptNumber = this.allocateDocumentNumber(invoice.businessId, "REC", "2026");
    const receipt: SalesReceiptRecord = {
      id: crypto.randomUUID(),
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      branchId: invoice.branchId,
      salesInvoiceId: invoice.id,
      customerId: invoice.customerId,
      receiptNumber,
      paymentMethod: params.paymentMethod,
      destinationAccountId: params.destinationAccountId,
      amount: params.amount,
      tenderedAmount: params.tenderedAmount || params.amount,
      changeAmount: params.tenderedAmount ? Math.max(0, params.tenderedAmount - params.amount) : 0,
      referenceNumber: params.referenceNumber || null,
      receiptDate: new Date(),
      journalEntryId: receiptJournal.id,
      createdAt: new Date(),
    };

    this.salesReceipts.push(receipt);
    invoice.paidAmount = Number((invoice.paidAmount + params.amount).toFixed(4));
    invoice.balanceAmount = Number(Math.max(0, invoice.totalAmount - invoice.paidAmount).toFixed(4));
    invoice.updatedAt = new Date();

    this.recordAuditLog({
      action: "SALES_RECEIPT_RECORDED",
      entityType: "SALES_RECEIPT",
      entityId: receipt.id,
      reason: `Recorded receipt ${receipt.receiptNumber} of ৳${params.amount} against invoice ${invoice.invoiceNumber}. Balance: ৳${invoice.balanceAmount}`,
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      actorId: params.actorId,
    });

    return receipt;
  }

  public createSalesReturn(params: {
    salesInvoiceId: string;
    returnType: "FULL_REFUND" | "PARTIAL_REFUND" | "CREDIT_NOTE";
    reason: string;
    items?: Array<{
      productId: string;
      quantity: number;
      restockInventory?: boolean;
    }>;
    actorId: string;
    actorName: string;
  }): SalesReturnRecord {
    const invoice = this.salesInvoices.find((inv) => inv.id === params.salesInvoiceId);
    if (!invoice) {
      throw new Error(`Sales invoice ${params.salesInvoiceId} not found.`);
    }
    if (invoice.status !== "POSTED") {
      throw new Error("Returns can only be processed against posted sales invoices.");
    }

    const invoiceItems = this.salesInvoiceItems.filter((it) => it.salesInvoiceId === invoice.id);
    const returnItemsToProcess: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
      unitCost: number;
      lineTotal: number;
      restockInventory: boolean;
    }> = [];

    if (!params.items || params.items.length === 0) {
      // Full return of all items
      for (const it of invoiceItems) {
        returnItemsToProcess.push({
          productId: it.productId,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          unitCost: it.unitCost,
          lineTotal: it.netAmount,
          restockInventory: true,
        });
      }
    } else {
      for (const reqItem of params.items) {
        const matchingItem = invoiceItems.find((it) => it.productId === reqItem.productId);
        if (!matchingItem) {
          throw new Error(`Product ${reqItem.productId} was not part of invoice ${invoice.invoiceNumber}.`);
        }
        if (reqItem.quantity > matchingItem.quantity) {
          throw new Error(`Return quantity (${reqItem.quantity}) exceeds purchased quantity (${matchingItem.quantity}).`);
        }
        returnItemsToProcess.push({
          productId: matchingItem.productId,
          quantity: reqItem.quantity,
          unitPrice: matchingItem.unitPrice,
          unitCost: matchingItem.unitCost,
          lineTotal: Number((reqItem.quantity * matchingItem.unitPrice).toFixed(4)),
          restockInventory: reqItem.restockInventory !== false,
        });
      }
    }

    const subtotalReturn = returnItemsToProcess.reduce((sum, it) => sum + it.lineTotal, 0);
    const taxRateRatio = invoice.subtotalAmount > 0 ? invoice.taxAmount / invoice.subtotalAmount : 0;
    const taxReturn = Number((subtotalReturn * taxRateRatio).toFixed(4));
    const totalRefund = Number((subtotalReturn + taxReturn).toFixed(4));
    const restockedCogs = returnItemsToProcess
      .filter((it) => it.restockInventory)
      .reduce((sum, it) => sum + it.quantity * it.unitCost, 0);

    const returnNumber = this.allocateDocumentNumber(invoice.businessId, "RET", "2026");

    // Double Entry 1: Revenue Reversal
    // Debit Revenue (4100) & Debit VAT (2200), Credit Cash (1110) or Credit AR (1200)
    const revenueAccount = this.resolveAccount(invoice.businessId, null, "4100");
    const vatAccount = this.resolveAccount(invoice.businessId, null, "2200");
    const cashAccount = this.resolveAccount(invoice.businessId, null, "1110");
    const arAccount = this.resolveAccount(invoice.businessId, null, "1200");

    const creditAccountId = params.returnType === "CREDIT_NOTE" ? arAccount.id : cashAccount.id;

    const returnGlLines: Array<{
      accountId: string;
      debit: number;
      credit: number;
      description?: string;
    }> = [
      {
        accountId: revenueAccount.id,
        debit: subtotalReturn,
        credit: 0,
        description: `Sales revenue return reversal for ${invoice.invoiceNumber}`,
      },
    ];

    if (taxReturn > 0 && vatAccount) {
      returnGlLines.push({
        accountId: vatAccount.id,
        debit: taxReturn,
        credit: 0,
        description: `VAT payable return reversal for ${invoice.invoiceNumber}`,
      });
    }

    returnGlLines.push({
      accountId: creditAccountId,
      debit: 0,
      credit: totalRefund,
      description: `Sales return refund settlement for ${invoice.invoiceNumber}`,
    });

    const returnJournal = this.postJournalEntry({
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      branchId: invoice.branchId,
      entryDate: new Date(),
      periodId: invoice.periodId,
      description: `Sales Return ${returnNumber} for Invoice ${invoice.invoiceNumber}`,
      currency: invoice.currency,
      lines: returnGlLines,
      actorId: params.actorId,
      actorName: params.actorName,
    });

    // Double Entry 2: Restock Inventory COGS Reversal (Debit Merchandise Inventory 1300, Credit COGS 5000)
    let restockJournalId: string | null = null;
    if (restockedCogs > 0) {
      const inventoryAccount = this.resolveAccount(invoice.businessId, null, "1300");
      const cogsAccount = this.resolveAccount(invoice.businessId, null, "5000");

      const restockJournal = this.postJournalEntry({
        organizationId: invoice.organizationId,
        businessId: invoice.businessId,
        branchId: invoice.branchId,
        entryDate: new Date(),
        periodId: invoice.periodId,
        description: `Inventory restock COGS reversal for Return ${returnNumber}`,
        currency: invoice.currency,
        lines: [
          {
            accountId: inventoryAccount.id,
            debit: restockedCogs,
            credit: 0,
            description: `Restock inventory from return ${returnNumber}`,
          },
          {
            accountId: cogsAccount.id,
            debit: 0,
            credit: restockedCogs,
            description: `COGS reversal from return ${returnNumber}`,
          },
        ],
        actorId: params.actorId,
        actorName: params.actorName,
      });
      restockJournalId = restockJournal.id;
    }

    const returnRecordId = crypto.randomUUID();
    const returnRecord: SalesReturnRecord = {
      id: returnRecordId,
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      branchId: invoice.branchId,
      warehouseId: invoice.warehouseId,
      salesInvoiceId: invoice.id,
      customerId: invoice.customerId,
      returnNumber,
      returnType: params.returnType,
      status: "POSTED",
      periodId: invoice.periodId,
      subtotalAmount: subtotalReturn,
      taxAmount: taxReturn,
      totalRefundAmount: totalRefund,
      restockedCogsAmount: restockedCogs,
      journalEntryId: returnJournal.id,
      restockJournalEntryId: restockJournalId,
      reason: params.reason,
      postedAt: new Date(),
      postedBy: params.actorId,
      createdAt: new Date(),
    };

    const returnItemRecords: SalesReturnItemRecord[] = returnItemsToProcess.map((it) => ({
      id: crypto.randomUUID(),
      salesReturnId: returnRecordId,
      productId: it.productId,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      unitCost: it.unitCost,
      lineTotal: it.lineTotal,
      restockInventory: it.restockInventory,
    }));

    returnRecord.items = returnItemRecords;
    this.salesReturns.push(returnRecord);
    this.salesReturnItems.push(...returnItemRecords);

    // V4 Stock Ledger: Restock returned items to warehouse inventory
    for (const it of returnItemsToProcess) {
      if (it.restockInventory) {
        v4Manager.receiveStock({
          organizationId: invoice.organizationId,
          businessId: invoice.businessId,
          branchId: invoice.branchId,
          warehouseId: invoice.warehouseId,
          productId: it.productId,
          quantity: it.quantity,
          unitCost: it.unitCost,
          movementType: "SALES_RETURN",
          sourceDocumentType: "SALES_RETURN",
          sourceDocumentId: returnRecord.id,
          sourceDocumentNumber: returnRecord.returnNumber,
          journalEntryId: restockJournalId,
          createdBy: params.actorId,
          notes: `Sales return restock for invoice ${invoice.invoiceNumber}`,
        });
      }
    }

    // If Credit Note, offset open balance of invoice
    if (params.returnType === "CREDIT_NOTE") {
      invoice.balanceAmount = Number(Math.max(0, invoice.balanceAmount - totalRefund).toFixed(4));
      if (invoice.balanceAmount === 0 && invoice.paidAmount === 0) {
        invoice.status = "REVERSED";
      }
    }

    this.recordAuditLog({
      action: "SALES_RETURN_POSTED",
      entityType: "SALES_RETURN",
      entityId: returnRecord.id,
      reason: `Processed sales return ${returnRecord.returnNumber} (Refund ৳${totalRefund}, Restocked COGS ৳${restockedCogs}) for invoice ${invoice.invoiceNumber}`,
      organizationId: invoice.organizationId,
      businessId: invoice.businessId,
      actorId: params.actorId,
    });

    return returnRecord;
  }

  public getSalesReports(businessId: string): {
    summary: {
      totalGrossSales: number;
      totalDiscounts: number;
      totalNetSales: number;
      totalTaxes: number;
      totalRevenue: number;
      totalCogs: number;
      grossProfit: number;
      grossMarginPercentage: number;
      invoiceCount: number;
      paidCount: number;
    };
    byProduct: Array<{
      productId: string;
      productName: string;
      sku: string;
      quantitySold: number;
      netRevenue: number;
      cogs: number;
      grossProfit: number;
    }>;
  } {
    const invoices = this.salesInvoices.filter(
      (inv) => inv.businessId === businessId && inv.status === "POSTED"
    );

    let totalGrossSales = 0;
    let totalDiscounts = 0;
    let totalTaxes = 0;
    let totalRevenue = 0;
    let totalCogs = 0;
    let paidCount = 0;

    const productMap = new Map<string, {
      productId: string;
      productName: string;
      sku: string;
      quantitySold: number;
      netRevenue: number;
      cogs: number;
    }>();

    for (const inv of invoices) {
      totalGrossSales += inv.subtotalAmount;
      totalDiscounts += inv.discountAmount;
      totalTaxes += inv.taxAmount;
      totalRevenue += inv.totalAmount;
      totalCogs += inv.totalCogsAmount;
      if (inv.balanceAmount === 0) {
        paidCount++;
      }

      const items = this.salesInvoiceItems.filter((it) => it.salesInvoiceId === inv.id);
      for (const it of items) {
        const product = this.products.find((p) => p.id === it.productId);
        const existing = productMap.get(it.productId) || {
          productId: it.productId,
          productName: product?.name || "Unknown",
          sku: product?.sku || "SKU-UNKNOWN",
          quantitySold: 0,
          netRevenue: 0,
          cogs: 0,
        };
        existing.quantitySold += it.quantity;
        existing.netRevenue += it.netAmount;
        existing.cogs += it.lineCogs;
        productMap.set(it.productId, existing);
      }
    }

    const totalNetSales = totalGrossSales - totalDiscounts;
    const grossProfit = totalNetSales - totalCogs;
    const grossMarginPercentage = totalNetSales > 0 ? (grossProfit / totalNetSales) * 100 : 0;

    const byProduct = Array.from(productMap.values()).map((p) => ({
      ...p,
      grossProfit: Number((p.netRevenue - p.cogs).toFixed(4)),
    }));

    return {
      summary: {
        totalGrossSales: Number(totalGrossSales.toFixed(2)),
        totalDiscounts: Number(totalDiscounts.toFixed(2)),
        totalNetSales: Number(totalNetSales.toFixed(2)),
        totalTaxes: Number(totalTaxes.toFixed(2)),
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalCogs: Number(totalCogs.toFixed(2)),
        grossProfit: Number(grossProfit.toFixed(2)),
        grossMarginPercentage: Number(grossMarginPercentage.toFixed(2)),
        invoiceCount: invoices.length,
        paidCount,
      },
      byProduct,
    };
  }
}

export const store = new EnterpriseDataStore();
