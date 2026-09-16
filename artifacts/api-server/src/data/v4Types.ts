export type StockMovementType =
  | "PURCHASE_RECEIPT"
  | "PURCHASE_RETURN"
  | "SALES_DISPATCH"
  | "SALES_RETURN"
  | "TRANSFER_OUT"
  | "TRANSFER_IN"
  | "ADJUSTMENT_UP"
  | "ADJUSTMENT_DOWN"
  | "OPENING_BALANCE";

export type PurchaseOrderStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "PARTIALLY_RECEIVED"
  | "RECEIVED"
  | "BILLED"
  | "CANCELLED"
  | "CLOSED";

export type GoodsReceiptStatus = "DRAFT" | "POSTED" | "CANCELLED";

export type PurchaseInvoiceStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "POSTED"
  | "PARTIALLY_PAID"
  | "PAID"
  | "REVERSED"
  | "CANCELLED";

export type PurchaseReturnStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "POSTED"
  | "REVERSED"
  | "CANCELLED";

export type StockTransferStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "DISPATCHED"
  | "PARTIALLY_RECEIVED"
  | "RECEIVED"
  | "REJECTED"
  | "CANCELLED";

export type StockAdjustmentStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "POSTED"
  | "REJECTED"
  | "CANCELLED";

// 1. Stock Batch
export interface StockBatchRecord {
  id: string;
  organizationId: string;
  businessId: string;
  productId: string;
  batchNumber: string;
  supplierLotNumber?: string | null;
  manufactureDate?: Date | null;
  expiryDate?: Date | null;
  status: string;
  metadata?: any;
  createdAt: Date;
}

// 2. Stock Balance (Aggregate per Warehouse + Product)
export interface StockBalanceRecord {
  id: string;
  businessId: string;
  warehouseId: string;
  productId: string;
  variantId?: string | null;
  quantityOnHand: number;
  movingAverageCost: number;
  totalValue: number;
  updatedAt: Date;
}

// 3. Stock Movement (Immutable Stock Ledger)
export interface StockMovementRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  productId: string;
  variantId?: string | null;
  batchId?: string | null;
  movementType: StockMovementType;
  direction: "IN" | "OUT";
  quantity: number;
  unitCost: number;
  totalValue: number;
  balanceQtyAfter: number;
  movingAvgCostAfter: number;
  sourceDocumentType: string;
  sourceDocumentId: string;
  sourceDocumentNumber: string;
  journalEntryId?: string | null;
  notes?: string | null;
  createdBy: string;
  createdAt: Date;
}

// 4. Purchase Order
export interface PurchaseOrderItemRecord {
  id: string;
  purchaseOrderId: string;
  productId: string;
  variantId?: string | null;
  unitId: string;
  taxRateId?: string | null;
  orderedQuantity: number;
  receivedQuantity: number;
  invoicedQuantity: number;
  unitPrice: number;
  taxAmount: number;
  lineTotal: number;
  lineOrder: number;
}

export interface PurchaseOrderRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  orderNumber: string;
  supplierId: string;
  orderDate: Date;
  expectedDeliveryDate?: Date | null;
  status: PurchaseOrderStatus;
  periodId: string;
  currency: string;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  notes?: string | null;
  createdBy: string;
  approvedBy?: string | null;
  approvedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items?: PurchaseOrderItemRecord[];
}

// 5. Goods Receipt (GRN)
export interface GoodsReceiptItemRecord {
  id: string;
  goodsReceiptId: string;
  purchaseOrderItemId?: string | null;
  productId: string;
  variantId?: string | null;
  unitId: string;
  batchId?: string | null;
  receivedQuantity: number;
  acceptedQuantity: number;
  rejectedQuantity: number;
  unitCost: number;
  totalCost: number;
  lineOrder: number;
}

export interface GoodsReceiptRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  receiptNumber: string;
  purchaseOrderId?: string | null;
  supplierId: string;
  receiptDate: Date;
  status: GoodsReceiptStatus;
  periodId: string;
  totalReceivedValue: number;
  journalEntryId?: string | null;
  isImmutable: boolean;
  receivedBy: string;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: GoodsReceiptItemRecord[];
}

// 6. Purchase Invoice
export interface PurchaseInvoiceItemRecord {
  id: string;
  purchaseInvoiceId: string;
  productId: string;
  variantId?: string | null;
  unitId: string;
  taxRateId?: string | null;
  quantity: number;
  unitPrice: number;
  taxAmount: number;
  lineTotal: number;
  expenseAccountId?: string | null;
  lineOrder: number;
}

export interface PurchaseInvoiceRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  invoiceNumber: string;
  supplierInvoiceNumber?: string | null;
  purchaseOrderId?: string | null;
  goodsReceiptId?: string | null;
  supplierId: string;
  invoiceDate: Date;
  dueDate?: Date | null;
  status: PurchaseInvoiceStatus;
  periodId: string;
  currency: string;
  subtotalAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  journalEntryId?: string | null;
  isImmutable: boolean;
  notes?: string | null;
  postedAt?: Date | null;
  postedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: PurchaseInvoiceItemRecord[];
}

// 7. Purchase Payment
export interface PurchasePaymentRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  purchaseInvoiceId: string;
  supplierId: string;
  paymentNumber: string;
  paymentMethod: "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" | "CARD";
  sourceAccountId: string;
  amount: number;
  referenceNumber?: string | null;
  paymentDate: Date;
  journalEntryId?: string | null;
  notes?: string | null;
  createdBy: string;
  createdAt: Date;
}

// 8. Purchase Return
export interface PurchaseReturnItemRecord {
  id: string;
  purchaseReturnId: string;
  productId: string;
  variantId?: string | null;
  unitId: string;
  quantity: number;
  unitCost: number;
  taxAmount: number;
  lineTotal: number;
  lineOrder: number;
}

export interface PurchaseReturnRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  returnNumber: string;
  purchaseInvoiceId?: string | null;
  goodsReceiptId?: string | null;
  supplierId: string;
  returnDate: Date;
  status: PurchaseReturnStatus;
  periodId: string;
  subtotalAmount: number;
  taxAmount: number;
  totalReturnAmount: number;
  journalEntryId?: string | null;
  isImmutable: boolean;
  reason: string;
  postedAt?: Date | null;
  postedBy?: string | null;
  createdAt: Date;
  updatedAt: Date;
  items?: PurchaseReturnItemRecord[];
}

// 9. Stock Transfer
export interface StockTransferItemRecord {
  id: string;
  stockTransferId: string;
  productId: string;
  variantId?: string | null;
  unitId: string;
  batchId?: string | null;
  dispatchedQuantity: number;
  receivedQuantity: number;
  unitCost: number;
  totalCost: number;
  lineOrder: number;
}

export interface StockTransferRecord {
  id: string;
  organizationId: string;
  businessId: string;
  transferNumber: string;
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  status: StockTransferStatus;
  transferDate: Date;
  expectedArrivalDate?: Date | null;
  totalValue: number;
  requiresApproval: boolean;
  approvalRequestId?: string | null;
  dispatchedAt?: Date | null;
  dispatchedBy?: string | null;
  receivedAt?: Date | null;
  receivedBy?: string | null;
  dispatchJournalId?: string | null;
  receiptJournalId?: string | null;
  notes?: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  items?: StockTransferItemRecord[];
}

// 10. Stock Adjustment
export interface StockAdjustmentItemRecord {
  id: string;
  stockAdjustmentId: string;
  productId: string;
  variantId?: string | null;
  unitId: string;
  batchId?: string | null;
  bookQuantity: number;
  physicalQuantity: number;
  varianceQuantity: number;
  unitCost: number;
  varianceValue: number;
  lineOrder: number;
}

export interface StockAdjustmentRecord {
  id: string;
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
  adjustmentNumber: string;
  adjustmentDate: Date;
  status: StockAdjustmentStatus;
  reason: string;
  periodId: string;
  totalNetVarianceValue: number;
  journalEntryId?: string | null;
  requestedBy: string;
  approvedBy?: string | null;
  approvedAt?: Date | null;
  approvalRequestId?: string | null;
  isImmutable: boolean;
  createdAt: Date;
  updatedAt: Date;
  items?: StockAdjustmentItemRecord[];
}
