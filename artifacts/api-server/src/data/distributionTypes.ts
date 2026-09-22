export type DistributorStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "TERMINATED";
export type DistributorCommissionType = "PERCENTAGE" | "FIXED_PER_UNIT" | "TIERED_VOLUME" | "NONE";
export type RouteStatus = "ACTIVE" | "INACTIVE" | "UNDER_REVIEW";
export type RouteStopStatus = "ACTIVE" | "SKIPPED" | "SUSPENDED" | "INACTIVE";
export type SalesOrderStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "CREDIT_HOLD"
  | "CONFIRMED"
  | "PROCESSING"
  | "PARTIALLY_DELIVERED"
  | "DELIVERED"
  | "CANCELLED";
export type DeliveryStatus =
  | "PLANNED"
  | "LOADING"
  | "DISPATCHED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "PARTIALLY_DELIVERED"
  | "RETURNED"
  | "CANCELLED";
export type PaymentMethod = "CASH" | "BANK_TRANSFER" | "CHEQUE" | "MOBILE_MONEY";
export type CollectionStatus = "PENDING" | "CLEARED" | "BOUNCED" | "CANCELLED";

export interface DistributorRecord {
  id: string;
  organizationId: string;
  businessId: string;
  customerId: string;
  distributorCode: string;
  distributorName: string;
  status: DistributorStatus;
  commissionType: DistributorCommissionType;
  commissionRate: number;
  territoryZone: string;
  assignedWarehouseId?: string | null;
  contactPerson?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  contractStartDate?: Date | null;
  contractEndDate?: Date | null;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DistributionRouteRecord {
  id: string;
  organizationId: string;
  businessId: string;
  originWarehouseId: string;
  routeCode: string;
  routeName: string;
  description?: string | null;
  status: RouteStatus;
  startLocationName?: string | null;
  endLocationName?: string | null;
  estimatedDistanceKm?: number | null;
  estimatedDurationHours?: number | null;
  scheduleFrequency?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RouteStopRecord {
  id: string;
  routeId: string;
  customerId: string;
  stopSequence: number;
  status: RouteStopStatus;
  estimatedDropDurationMinutes: number;
  deliveryLatitude?: number | null;
  deliveryLongitude?: number | null;
  geofenceRadiusMeters: number;
  specialDeliveryInstructions?: string | null;
  contactPerson?: string | null;
  contactPhone?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RouteAssignmentRecord {
  id: string;
  organizationId: string;
  businessId: string;
  routeId: string;
  driverName: string;
  driverPhone?: string | null;
  vehiclePlateNumber: string;
  assignedStaffUserId?: string | null;
  effectiveDate: Date;
  endDate?: Date | null;
  isActive: boolean;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WholesaleOrderItemRecord {
  id: string;
  salesOrderId: string;
  productId: string;
  variantId?: string | null;
  unitId: string;
  orderedQuantity: number;
  deliveredQuantity: number;
  unitPrice: number;
  unitCostEstimate: number;
  discountAmount: number;
  lineTotal: number;
}

export interface WholesaleSalesOrderRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  orderNumber: string;
  customerId: string;
  distributorId?: string | null;
  routeId?: string | null;
  status: SalesOrderStatus;
  orderDate: Date;
  expectedDeliveryDate?: Date | null;
  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  totalWeightKg: number;
  creditLimitChecked: boolean;
  creditHoldReason?: string | null;
  overrideCreditLimit: boolean;
  overrideReason?: string | null;
  commissionAmount: number;
  generatedInvoiceId?: string | null;
  commissionJournalEntryId?: string | null;
  notes?: string | null;
  createdBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: WholesaleOrderItemRecord[];
}

export interface DeliveryItemRecord {
  id: string;
  deliveryId: string;
  orderItemId: string;
  productId: string;
  dispatchedQuantity: number;
  deliveredQuantity: number;
  returnedQuantity: number;
  damagedQuantity: number;
  returnReason?: string | null;
}

export interface DeliveryRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  deliveryNumber: string;
  salesOrderId: string;
  routeId?: string | null;
  status: DeliveryStatus;
  scheduledDate: Date;
  dispatchedAt?: Date | null;
  deliveredAt?: Date | null;
  driverName?: string | null;
  driverPhone?: string | null;
  vehiclePlateNumber?: string | null;
  totalWeightKg: number;
  proofOfDeliveryRef?: string | null;
  receiverName?: string | null;
  receiverPhone?: string | null;
  actualLatitude?: number | null;
  actualLongitude?: number | null;
  deliveryRemarks?: string | null;
  stockMovementId?: string | null;
  salesInvoiceId?: string | null;
  createdBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: DeliveryItemRecord[];
}

export interface DeliveryCollectionRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  collectionNumber: string;
  deliveryId?: string | null;
  salesOrderId?: string | null;
  salesInvoiceId?: string | null;
  customerId: string;
  status: CollectionStatus;
  paymentMethod: PaymentMethod;
  amount: number;
  destinationAccountId: string;
  referenceNumber?: string | null;
  chequeNumber?: string | null;
  chequeDate?: Date | null;
  collectionDate: Date;
  journalEntryId?: string | null;
  collectedBy?: string | null;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}
