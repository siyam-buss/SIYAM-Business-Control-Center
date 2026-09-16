import crypto from "crypto";
import { store } from "./store";
import {
  StockMovementType,
  StockMovementRecord,
  StockBalanceRecord,
  StockBatchRecord,
  PurchaseOrderRecord,
  PurchaseOrderItemRecord,
  GoodsReceiptRecord,
  GoodsReceiptItemRecord,
  PurchaseInvoiceRecord,
  PurchaseInvoiceItemRecord,
  PurchasePaymentRecord,
  PurchaseReturnRecord,
  PurchaseReturnItemRecord,
  StockTransferRecord,
  StockTransferItemRecord,
  StockAdjustmentRecord,
  StockAdjustmentItemRecord,
} from "./v4Types";

export class V4EnterpriseInventoryManager {
  // Collections
  public purchaseOrders: PurchaseOrderRecord[] = [];
  public purchaseOrderItems: PurchaseOrderItemRecord[] = [];
  public goodsReceipts: GoodsReceiptRecord[] = [];
  public goodsReceiptItems: GoodsReceiptItemRecord[] = [];
  public purchaseInvoices: PurchaseInvoiceRecord[] = [];
  public purchaseInvoiceItems: PurchaseInvoiceItemRecord[] = [];
  public purchasePayments: PurchasePaymentRecord[] = [];
  public purchaseReturns: PurchaseReturnRecord[] = [];
  public purchaseReturnItems: PurchaseReturnItemRecord[] = [];
  public stockBatches: StockBatchRecord[] = [];
  public stockMovements: StockMovementRecord[] = [];
  public stockBalances: Map<string, StockBalanceRecord> = new Map();
  public stockTransfers: StockTransferRecord[] = [];
  public stockTransferItems: StockTransferItemRecord[] = [];
  public stockAdjustments: StockAdjustmentRecord[] = [];
  public stockAdjustmentItems: StockAdjustmentItemRecord[] = [];

  private balanceKey(warehouseId: string, productId: string): string {
    return `${warehouseId}:${productId}`;
  }

  // ============================================================================
  // 1. STOCK BALANCES & VALUATION (WEIGHTED AVERAGE COST)
  // ============================================================================

  public getStockBalance(warehouseId: string, productId: string): StockBalanceRecord {
    const key = this.balanceKey(warehouseId, productId);
    const existing = this.stockBalances.get(key);
    if (existing) {
      return existing;
    }

    const product = store.products.find((p) => p.id === productId);
    const defaultCost = product?.standardCost ?? 0;

    const initial: StockBalanceRecord = {
      id: crypto.randomUUID(),
      businessId: product?.businessId ?? store.businesses[0].id,
      warehouseId,
      productId,
      quantityOnHand: 0,
      movingAverageCost: defaultCost,
      totalValue: 0,
      updatedAt: new Date(),
    };
    this.stockBalances.set(key, initial);
    return initial;
  }

  public getAllBalances(businessId?: string, warehouseId?: string): StockBalanceRecord[] {
    let balances = Array.from(this.stockBalances.values());
    if (businessId) {
      balances = balances.filter((b) => b.businessId === businessId);
    }
    if (warehouseId) {
      balances = balances.filter((b) => b.warehouseId === warehouseId);
    }
    return balances;
  }

  /**
   * Weighted Average Cost (WAC) calculation upon receiving inventory.
   * New Moving Avg Cost = ((Current Qty * Current Cost) + (Received Qty * Purchase Cost)) / (Current Qty + Received Qty)
   */
  public receiveStock(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    productId: string;
    variantId?: string | null;
    batchId?: string | null;
    quantity: number;
    unitCost: number;
    movementType: StockMovementType;
    sourceDocumentType: string;
    sourceDocumentId: string;
    sourceDocumentNumber: string;
    journalEntryId?: string | null;
    createdBy: string;
    notes?: string | null;
  }): { balance: StockBalanceRecord; movement: StockMovementRecord } {
    if (params.quantity <= 0) {
      throw new Error("Received quantity must be greater than zero.");
    }
    if (params.unitCost < 0) {
      throw new Error("Unit cost cannot be negative.");
    }

    const currentBalance = this.getStockBalance(params.warehouseId, params.productId);
    const currentQty = currentBalance.quantityOnHand;
    const currentAvgCost = currentBalance.movingAverageCost;
    const incomingQty = params.quantity;
    const incomingCost = params.unitCost;

    const newQty = Number((currentQty + incomingQty).toFixed(4));
    let newAvgCost = incomingCost;
    if (newQty > 0) {
      const currentTotalCost = currentQty * currentAvgCost;
      const incomingTotalCost = incomingQty * incomingCost;
      newAvgCost = Number(((currentTotalCost + incomingTotalCost) / newQty).toFixed(4));
    }
    const newTotalValue = Number((newQty * newAvgCost).toFixed(4));

    currentBalance.quantityOnHand = newQty;
    currentBalance.movingAverageCost = newAvgCost;
    currentBalance.totalValue = newTotalValue;
    currentBalance.updatedAt = new Date();
    this.stockBalances.set(this.balanceKey(params.warehouseId, params.productId), currentBalance);

    // Update standard cost on product master if single warehouse or primary
    const product = store.products.find((p) => p.id === params.productId);
    if (product) {
      product.standardCost = newAvgCost;
    }

    const movement: StockMovementRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      productId: params.productId,
      variantId: params.variantId ?? null,
      batchId: params.batchId ?? null,
      movementType: params.movementType,
      direction: "IN",
      quantity: incomingQty,
      unitCost: incomingCost,
      totalValue: Number((incomingQty * incomingCost).toFixed(4)),
      balanceQtyAfter: newQty,
      movingAvgCostAfter: newAvgCost,
      sourceDocumentType: params.sourceDocumentType,
      sourceDocumentId: params.sourceDocumentId,
      sourceDocumentNumber: params.sourceDocumentNumber,
      journalEntryId: params.journalEntryId ?? null,
      notes: params.notes ?? null,
      createdBy: params.createdBy,
      createdAt: new Date(),
    };

    this.stockMovements.push(movement);
    return { balance: currentBalance, movement };
  }

  /**
   * Stock Deduction for Sales Dispatch, Transfer Out, Returns, Shrinkage.
   * Decreases stock at current Moving Average Cost.
   */
  public deductStock(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    productId: string;
    variantId?: string | null;
    batchId?: string | null;
    quantity: number;
    movementType: StockMovementType;
    sourceDocumentType: string;
    sourceDocumentId: string;
    sourceDocumentNumber: string;
    journalEntryId?: string | null;
    createdBy: string;
    notes?: string | null;
  }): { balance: StockBalanceRecord; movement: StockMovementRecord; unitCost: number; totalCost: number } {
    if (params.quantity <= 0) {
      throw new Error("Deducted quantity must be greater than zero.");
    }

    const currentBalance = this.getStockBalance(params.warehouseId, params.productId);
    if (currentBalance.quantityOnHand < params.quantity) {
      const prod = store.products.find((p) => p.id === params.productId);
      const prodName = prod?.name ?? params.productId;
      throw new Error(
        `INSUFFICIENT_STOCK: Available stock for "${prodName}" in warehouse is ${currentBalance.quantityOnHand.toFixed(
          2
        )}, requested ${params.quantity.toFixed(2)}.`
      );
    }

    const currentAvgCost = currentBalance.movingAverageCost;
    const newQty = Number((currentBalance.quantityOnHand - params.quantity).toFixed(4));
    const newTotalValue = Number((newQty * currentAvgCost).toFixed(4));
    const totalLineCost = Number((params.quantity * currentAvgCost).toFixed(4));

    currentBalance.quantityOnHand = newQty;
    currentBalance.totalValue = newTotalValue;
    currentBalance.updatedAt = new Date();
    this.stockBalances.set(this.balanceKey(params.warehouseId, params.productId), currentBalance);

    const movement: StockMovementRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      productId: params.productId,
      variantId: params.variantId ?? null,
      batchId: params.batchId ?? null,
      movementType: params.movementType,
      direction: "OUT",
      quantity: params.quantity,
      unitCost: currentAvgCost,
      totalValue: totalLineCost,
      balanceQtyAfter: newQty,
      movingAvgCostAfter: currentAvgCost,
      sourceDocumentType: params.sourceDocumentType,
      sourceDocumentId: params.sourceDocumentId,
      sourceDocumentNumber: params.sourceDocumentNumber,
      journalEntryId: params.journalEntryId ?? null,
      notes: params.notes ?? null,
      createdBy: params.createdBy,
      createdAt: new Date(),
    };

    this.stockMovements.push(movement);
    return { balance: currentBalance, movement, unitCost: currentAvgCost, totalCost: totalLineCost };
  }

  // ============================================================================
  // 2. OPENING STOCK
  // ============================================================================

  public createOpeningStock(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    periodId?: string;
    items: Array<{
      productId: string;
      variantId?: string | null;
      quantity: number;
      unitCost: number;
      batchNumber?: string;
    }>;
    notes?: string | null;
    createdBy: string;
  }): { batchNumber: string; totalValue: number; journalEntryId: string; movements: StockMovementRecord[] } {
    if (!params.items || params.items.length === 0) {
      throw new Error("Opening stock entry must contain at least one item.");
    }

    const business = store.businesses.find((b) => b.id === params.businessId);
    if (!business) throw new Error(`Business ${params.businessId} not found.`);

    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => p.businessId === params.businessId && p.status === "open"
      );
      if (!activePeriod) throw new Error("No active open accounting period found.");
      periodId = activePeriod.id;
    }

    const batchNumber = `OPN-${Date.now().toString().slice(-6)}`;
    let totalOpeningValue = 0;
    const movements: StockMovementRecord[] = [];

    for (const item of params.items) {
      const lineCost = Number((item.quantity * item.unitCost).toFixed(4));
      totalOpeningValue += lineCost;

      const { movement } = this.receiveStock({
        organizationId: params.organizationId,
        businessId: params.businessId,
        branchId: params.branchId,
        warehouseId: params.warehouseId,
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        unitCost: item.unitCost,
        movementType: "OPENING_BALANCE",
        sourceDocumentType: "OPENING_STOCK",
        sourceDocumentId: batchNumber,
        sourceDocumentNumber: batchNumber,
        createdBy: params.createdBy,
        notes: params.notes,
      });

      movements.push(movement);
    }

    totalOpeningValue = Number(totalOpeningValue.toFixed(4));

    // Balanced GL Entry: DR 1300 Merchandise Inventory / CR 3100 Owner's Equity
    const inventoryAccount = store.resolveAccount(params.businessId, null, "1300");
    const equityAccount = store.resolveAccount(params.businessId, null, "3100");

    const journal = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      entryDate: new Date(),
      periodId,
      description: `Opening Stock inventory balance recognition [Batch ${batchNumber}]`,
      currency: business.baseCurrencyCode || "BDT",
      lines: [
        {
          accountId: inventoryAccount.id,
          debit: totalOpeningValue,
          credit: 0,
          description: `Opening Inventory balance for ${batchNumber}`,
        },
        {
          accountId: equityAccount.id,
          debit: 0,
          credit: totalOpeningValue,
          description: `Owner's Equity opening capital contribution for ${batchNumber}`,
        },
      ],
      actorId: params.createdBy,
      actorName: store.user.displayName,
    });

    for (const m of movements) {
      m.journalEntryId = journal.id;
    }

    store.recordAuditLog({
      action: "OPENING_STOCK_RECORDED",
      entityType: "STOCK_BATCH",
      entityId: batchNumber,
      reason: `Recorded initial opening stock batch ${batchNumber} totaling ৳${totalOpeningValue.toFixed(2)}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.createdBy,
    });

    return { batchNumber, totalValue: totalOpeningValue, journalEntryId: journal.id, movements };
  }

  // ============================================================================
  // 3. PURCHASE ORDERS
  // ============================================================================

  public createPurchaseOrder(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    supplierId: string;
    orderDate?: Date;
    expectedDeliveryDate?: Date | null;
    periodId?: string;
    currency?: string;
    notes?: string | null;
    items: Array<{
      productId: string;
      variantId?: string | null;
      unitId?: string;
      taxRateId?: string | null;
      orderedQuantity: number;
      unitPrice: number;
    }>;
    createdBy: string;
  }): PurchaseOrderRecord {
    if (!params.items || params.items.length === 0) {
      throw new Error("Purchase order must contain at least one line item.");
    }
    const supplier = store.suppliers.find((s) => s.id === params.supplierId);
    if (!supplier) throw new Error(`Supplier ${params.supplierId} not found.`);

    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) || store.accountingPeriods.find((p) => p.status === "open") || store.accountingPeriods[0];
      if (!activePeriod) throw new Error("No active open accounting period found.");
      periodId = activePeriod.id;
    }

    const orderId = crypto.randomUUID();
    const orderNumber = `PO-${Date.now().toString().slice(-6)}`;
    let subtotalAmount = 0;
    let taxAmount = 0;

    const lineRecords: PurchaseOrderItemRecord[] = [];
    params.items.forEach((it, idx) => {
      const prod = store.products.find((p) => p.id === it.productId);
      if (!prod) throw new Error(`Product ${it.productId} not found.`);

      const orderedQty = it.orderedQuantity ?? (it as any).quantity ?? 0;
      const unitPrice = it.unitPrice ?? (it as any).price ?? 0;
      const unitId = it.unitId || prod.primaryUnitId;
      const lineSubtotal = Number((orderedQty * unitPrice).toFixed(4));
      let lineTax = 0;
      if ((it as any).taxRate !== undefined && (it as any).taxRate !== null) {
        lineTax = Number(((lineSubtotal * Number((it as any).taxRate)) / 100).toFixed(4));
      } else if (it.taxRateId || prod.taxRateId) {
        const tax = store.taxRates.find((t) => t.id === (it.taxRateId || prod.taxRateId));
        if (tax && tax.rate > 0) {
          lineTax = Number(((lineSubtotal * tax.rate) / 100).toFixed(4));
        }
      }
      const lineTotal = Number((lineSubtotal + lineTax).toFixed(4));

      subtotalAmount += lineSubtotal;
      taxAmount += lineTax;

      lineRecords.push({
        id: crypto.randomUUID(),
        purchaseOrderId: orderId,
        productId: it.productId,
        variantId: it.variantId ?? null,
        unitId,
        taxRateId: it.taxRateId || prod.taxRateId || null,
        orderedQuantity: orderedQty,
        receivedQuantity: 0,
        invoicedQuantity: 0,
        unitPrice,
        taxAmount: lineTax,
        lineTotal,
        lineOrder: idx,
      });
    });

    const totalAmount = Number((subtotalAmount + taxAmount).toFixed(4));

    const po: PurchaseOrderRecord = {
      id: orderId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      orderNumber,
      supplierId: params.supplierId,
      orderDate: params.orderDate ? new Date(params.orderDate) : new Date(),
      expectedDeliveryDate: params.expectedDeliveryDate ? new Date(params.expectedDeliveryDate) : null,
      status: "DRAFT",
      periodId,
      currency: params.currency || "BDT",
      subtotalAmount: Number(subtotalAmount.toFixed(4)),
      taxAmount: Number(taxAmount.toFixed(4)),
      totalAmount,
      notes: params.notes ?? null,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: lineRecords,
    };

    this.purchaseOrders.push(po);
    this.purchaseOrderItems.push(...lineRecords);

    store.recordAuditLog({
      action: "PURCHASE_ORDER_CREATED",
      entityType: "PURCHASE_ORDER",
      entityId: po.id,
      reason: `Created draft purchase order ${po.orderNumber} for supplier ${supplier.name} totaling ৳${totalAmount.toFixed(2)}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.createdBy,
    });

    return po;
  }

  public submitPurchaseOrder(id: string, actorId: string): PurchaseOrderRecord {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);
    if (po.status !== "DRAFT") throw new Error(`Cannot submit purchase order with status ${po.status}.`);

    po.status = "SUBMITTED";
    po.updatedAt = new Date();

    store.recordAuditLog({
      action: "PURCHASE_ORDER_SUBMITTED",
      entityType: "PURCHASE_ORDER",
      entityId: po.id,
      reason: `Submitted purchase order ${po.orderNumber} for checker approval`,
      organizationId: po.organizationId,
      businessId: po.businessId,
      branchId: po.branchId,
      actorId,
    });
    return po;
  }

  public approvePurchaseOrder(id: string, approverId: string, approverName: string): PurchaseOrderRecord {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);
    if (po.status !== "SUBMITTED" && po.status !== "DRAFT") {
      throw new Error(`Cannot approve purchase order with status ${po.status}.`);
    }

    po.status = "APPROVED";
    po.approvedBy = approverName;
    po.approvedAt = new Date();
    po.updatedAt = new Date();

    store.recordAuditLog({
      action: "PURCHASE_ORDER_APPROVED",
      entityType: "PURCHASE_ORDER",
      entityId: po.id,
      reason: `Approved purchase order ${po.orderNumber}`,
      organizationId: po.organizationId,
      businessId: po.businessId,
      branchId: po.branchId,
      actorId: approverId,
    });
    return po;
  }

  public cancelPurchaseOrder(id: string, actorId: string, reason?: string): PurchaseOrderRecord {
    const po = this.purchaseOrders.find((p) => p.id === id);
    if (!po) throw new Error(`Purchase order ${id} not found.`);
    if (po.status === "RECEIVED" || po.status === "BILLED" || po.status === "CLOSED") {
      throw new Error(`Cannot cancel purchase order ${po.orderNumber} because it is already fulfilled or billed.`);
    }

    po.status = "CANCELLED";
    po.updatedAt = new Date();

    store.recordAuditLog({
      action: "PURCHASE_ORDER_CANCELLED",
      entityType: "PURCHASE_ORDER",
      entityId: po.id,
      reason: reason || `Cancelled purchase order ${po.orderNumber}`,
      organizationId: po.organizationId,
      businessId: po.businessId,
      branchId: po.branchId,
      actorId,
    });
    return po;
  }

  // ============================================================================
  // 4. GOODS RECEIPTS (GRN)
  // ============================================================================

  public createGoodsReceipt(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    purchaseOrderId?: string | null;
    supplierId: string;
    receiptDate?: Date;
    periodId?: string;
    notes?: string | null;
    items: Array<{
      purchaseOrderItemId?: string | null;
      productId: string;
      variantId?: string | null;
      unitId?: string;
      receivedQuantity?: number;
      acceptedQuantity?: number;
      rejectedQuantity?: number;
      unitCost: number;
    }>;
    receivedBy: string;
    autoPost?: boolean;
    idempotencyKey?: string;
  }): GoodsReceiptRecord {
    if (params.idempotencyKey) {
      const existing = this.goodsReceipts.find(
        (g) => (g as any).idempotencyKey === params.idempotencyKey
      );
      if (existing) {
        const existingItems = this.goodsReceiptItems.filter((it) => it.goodsReceiptId === existing.id);
        return { ...existing, items: existingItems };
      }
    }

    if (!params.items || params.items.length === 0) {
      throw new Error("Goods receipt must contain at least one item.");
    }

    const receiptId = crypto.randomUUID();
    const receiptNumber = `GRN-${Date.now().toString().slice(-6)}`;
    let totalReceivedValue = 0;

    const lineRecords: GoodsReceiptItemRecord[] = [];
    params.items.forEach((it, idx) => {
      const prod = store.products.find((p) => p.id === it.productId);
      if (!prod) throw new Error(`Product ${it.productId} not found.`);

      const receivedQty = it.receivedQuantity ?? (it as any).quantity ?? 0;
      const accepted = it.acceptedQuantity ?? receivedQty;
      const rejected = it.rejectedQuantity ?? Math.max(0, receivedQty - accepted);
      const unitCost = it.unitCost ?? (it as any).unitPrice ?? 0;
      const lineCost = Number((accepted * unitCost).toFixed(4));
      totalReceivedValue += lineCost;

      lineRecords.push({
        id: crypto.randomUUID(),
        goodsReceiptId: receiptId,
        purchaseOrderItemId: it.purchaseOrderItemId ?? null,
        productId: it.productId,
        variantId: it.variantId ?? null,
        unitId: it.unitId || prod.primaryUnitId,
        receivedQuantity: receivedQty,
        acceptedQuantity: accepted,
        rejectedQuantity: rejected,
        unitCost,
        totalCost: lineCost,
        lineOrder: idx,
      });
    });

    totalReceivedValue = Number(totalReceivedValue.toFixed(4));

    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) || store.accountingPeriods.find((p) => p.status === "open") || store.accountingPeriods[0];
      if (!activePeriod) throw new Error("No active open accounting period found.");
      periodId = activePeriod.id;
    }

    const grn: GoodsReceiptRecord = {
      id: receiptId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      receiptNumber,
      purchaseOrderId: params.purchaseOrderId ?? null,
      supplierId: params.supplierId,
      receiptDate: params.receiptDate ? new Date(params.receiptDate) : new Date(),
      status: "DRAFT",
      periodId,
      totalReceivedValue,
      journalEntryId: null,
      isImmutable: false,
      receivedBy: params.receivedBy,
      notes: params.notes ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: lineRecords,
      ...({ idempotencyKey: params.idempotencyKey ?? null } as any),
    };

    this.goodsReceipts.push(grn);
    this.goodsReceiptItems.push(...lineRecords);

    if (params.autoPost) {
      return this.postGoodsReceipt({
        id: grn.id,
        actorId: params.receivedBy,
        actorName: store.user.displayName,
      });
    }

    store.recordAuditLog({
      action: "GOODS_RECEIPT_CREATED",
      entityType: "GOODS_RECEIPT",
      entityId: grn.id,
      reason: `Created draft GRN ${grn.receiptNumber} totaling ৳${totalReceivedValue.toFixed(2)}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.receivedBy,
    });

    return grn;
  }

  public postGoodsReceipt(params: {
    id: string;
    actorId: string;
    actorName: string;
  }): GoodsReceiptRecord {
    const grn = this.goodsReceipts.find((g) => g.id === params.id);
    if (!grn) throw new Error(`Goods receipt ${params.id} not found.`);
    if (grn.status === "POSTED") {
      return grn; // Idempotent return
    }

    const items = this.goodsReceiptItems.filter((it) => it.goodsReceiptId === grn.id);
    if (items.length === 0) {
      throw new Error(`Goods receipt ${grn.receiptNumber} has no line items.`);
    }

    const movements: StockMovementRecord[] = [];

    // 1. Recalculate WAC and append stock movements
    for (const item of items) {
      if (item.acceptedQuantity > 0) {
        const { movement } = this.receiveStock({
          organizationId: grn.organizationId,
          businessId: grn.businessId,
          branchId: grn.branchId,
          warehouseId: grn.warehouseId,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.acceptedQuantity,
          unitCost: item.unitCost,
          movementType: "PURCHASE_RECEIPT",
          sourceDocumentType: "GOODS_RECEIPT",
          sourceDocumentId: grn.id,
          sourceDocumentNumber: grn.receiptNumber,
          createdBy: params.actorId,
          notes: grn.notes,
        });
        movements.push(movement);

        // Update PO item received quantity if linked
        if (item.purchaseOrderItemId) {
          const poItem = this.purchaseOrderItems.find((p) => p.id === item.purchaseOrderItemId);
          if (poItem) {
            poItem.receivedQuantity = Number((poItem.receivedQuantity + item.acceptedQuantity).toFixed(4));
          }
        }
      }
    }

    // Update PO status if linked
    if (grn.purchaseOrderId) {
      const po = this.purchaseOrders.find((p) => p.id === grn.purchaseOrderId);
      if (po) {
        const poItems = this.purchaseOrderItems.filter((it) => it.purchaseOrderId === po.id);
        const allReceived = poItems.every((it) => it.receivedQuantity >= it.orderedQuantity);
        po.status = allReceived ? "RECEIVED" : "PARTIALLY_RECEIVED";
        po.updatedAt = new Date();
      }
    }

    // 2. Balanced GL Entry: DR 1300 Merchandise Inventory / CR 2120 GRN Clearing (Goods Received Not Invoiced)
    const inventoryAccount = store.resolveAccount(grn.businessId, null, "1300");
    const grnClearingAccount = store.resolveAccount(grn.businessId, null, "2120");

    const journal = store.postJournalEntry({
      organizationId: grn.organizationId,
      businessId: grn.businessId,
      branchId: grn.branchId,
      entryDate: grn.receiptDate,
      periodId: grn.periodId,
      description: `Perpetual Inventory Receipt from GRN ${grn.receiptNumber}`,
      currency: "BDT",
      lines: [
        {
          accountId: inventoryAccount.id,
          debit: grn.totalReceivedValue,
          credit: 0,
          description: `Inventory addition from ${grn.receiptNumber}`,
        },
        {
          accountId: grnClearingAccount.id,
          debit: 0,
          credit: grn.totalReceivedValue,
          description: `GRN Clearing liability for ${grn.receiptNumber}`,
        },
      ],
      actorId: params.actorId,
      actorName: params.actorName,
    });

    grn.journalEntryId = journal.id;
    grn.status = "POSTED";
    grn.isImmutable = true;
    grn.updatedAt = new Date();

    for (const m of movements) {
      m.journalEntryId = journal.id;
    }

    store.recordAuditLog({
      action: "GOODS_RECEIPT_POSTED",
      entityType: "GOODS_RECEIPT",
      entityId: grn.id,
      reason: `Posted GRN ${grn.receiptNumber} totaling ৳${grn.totalReceivedValue.toFixed(2)}. Inventory and GL journal created.`,
      organizationId: grn.organizationId,
      businessId: grn.businessId,
      branchId: grn.branchId,
      actorId: params.actorId,
    });

    return grn;
  }

  // ============================================================================
  // 5. PURCHASE INVOICES (BILLS)
  // ============================================================================

  public createPurchaseInvoice(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    supplierId: string;
    supplierInvoiceNumber?: string | null;
    purchaseOrderId?: string | null;
    goodsReceiptId?: string | null;
    invoiceDate?: Date;
    dueDate?: Date | null;
    periodId?: string;
    currency?: string;
    notes?: string | null;
    items: Array<{
      productId: string;
      variantId?: string | null;
      unitId?: string;
      taxRateId?: string | null;
      quantity: number;
      unitPrice: number;
      expenseAccountId?: string | null;
    }>;
    autoPost?: boolean;
    createdBy: string;
  }): PurchaseInvoiceRecord {
    if (!params.items || params.items.length === 0) {
      throw new Error("Purchase invoice must contain at least one line item.");
    }
    const supplier = store.suppliers.find((s) => s.id === params.supplierId);
    if (!supplier) throw new Error(`Supplier ${params.supplierId} not found.`);

    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) || store.accountingPeriods.find((p) => p.status === "open") || store.accountingPeriods[0];
      if (!activePeriod) throw new Error("No active open accounting period found.");
      periodId = activePeriod.id;
    }

    const invoiceId = crypto.randomUUID();
    const invoiceNumber = `PI-${Date.now().toString().slice(-6)}`;
    let subtotalAmount = 0;
    let taxAmount = 0;

    const lineRecords: PurchaseInvoiceItemRecord[] = [];
    params.items.forEach((it, idx) => {
      const prod = store.products.find((p) => p.id === it.productId);
      if (!prod) throw new Error(`Product ${it.productId} not found.`);

      const invQty = it.quantity ?? (it as any).invoicedQuantity ?? 0;
      const unitPrice = it.unitPrice ?? (it as any).price ?? 0;
      const lineSubtotal = Number((invQty * unitPrice).toFixed(4));
      let lineTax = 0;
      if ((it as any).taxRate !== undefined && (it as any).taxRate !== null) {
        lineTax = Number(((lineSubtotal * Number((it as any).taxRate)) / 100).toFixed(4));
      } else if (it.taxRateId || prod.taxRateId) {
        const tax = store.taxRates.find((t) => t.id === (it.taxRateId || prod.taxRateId));
        if (tax && tax.rate > 0) {
          lineTax = Number(((lineSubtotal * tax.rate) / 100).toFixed(4));
        }
      }
      const lineTotal = Number((lineSubtotal + lineTax).toFixed(4));

      subtotalAmount += lineSubtotal;
      taxAmount += lineTax;

      lineRecords.push({
        id: crypto.randomUUID(),
        purchaseInvoiceId: invoiceId,
        productId: it.productId,
        variantId: it.variantId ?? null,
        unitId: it.unitId || prod.primaryUnitId,
        taxRateId: it.taxRateId || prod.taxRateId || null,
        quantity: invQty,
        unitPrice,
        taxAmount: lineTax,
        lineTotal,
        expenseAccountId: it.expenseAccountId ?? null,
        lineOrder: idx,
      });
    });

    const totalAmount = Number((subtotalAmount + taxAmount).toFixed(4));

    // Calculate due date based on supplier credit terms if not provided
    let dueDate = params.dueDate ? new Date(params.dueDate) : null;
    if (!dueDate && supplier.paymentTermsDays > 0) {
      const baseDate = params.invoiceDate ? new Date(params.invoiceDate) : new Date();
      dueDate = new Date(baseDate.getTime() + supplier.paymentTermsDays * 24 * 60 * 60 * 1000);
    }

    const pi: PurchaseInvoiceRecord = {
      id: invoiceId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      invoiceNumber,
      supplierInvoiceNumber: params.supplierInvoiceNumber ?? null,
      purchaseOrderId: params.purchaseOrderId ?? null,
      goodsReceiptId: params.goodsReceiptId ?? null,
      supplierId: params.supplierId,
      invoiceDate: params.invoiceDate ? new Date(params.invoiceDate) : new Date(),
      dueDate,
      status: "DRAFT",
      periodId,
      currency: params.currency || "BDT",
      subtotalAmount: Number(subtotalAmount.toFixed(4)),
      taxAmount: Number(taxAmount.toFixed(4)),
      totalAmount,
      paidAmount: 0,
      balanceAmount: totalAmount,
      journalEntryId: null,
      isImmutable: false,
      notes: params.notes ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: lineRecords,
    };

    this.purchaseInvoices.push(pi);
    this.purchaseInvoiceItems.push(...lineRecords);

    if (params.autoPost) {
      return this.postPurchaseInvoice({
        id: pi.id,
        actorId: params.createdBy,
        actorName: store.user.displayName,
      });
    }

    store.recordAuditLog({
      action: "PURCHASE_INVOICE_CREATED",
      entityType: "PURCHASE_INVOICE",
      entityId: pi.id,
      reason: `Created draft purchase invoice ${pi.invoiceNumber} for supplier ${supplier.name} totaling ৳${totalAmount.toFixed(2)}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.createdBy,
    });

    return pi;
  }

  public postPurchaseInvoice(params: {
    id: string;
    actorId: string;
    actorName: string;
  }): PurchaseInvoiceRecord {
    const pi = this.purchaseInvoices.find((p) => p.id === params.id);
    if (!pi) throw new Error(`Purchase invoice ${params.id} not found.`);
    if (pi.status === "POSTED" || pi.status === "PAID" || pi.status === "PARTIALLY_PAID") {
      return pi; // Idempotent return
    }

    const items = this.purchaseInvoiceItems.filter((it) => it.purchaseInvoiceId === pi.id);
    if (items.length === 0) {
      throw new Error(`Purchase invoice ${pi.invoiceNumber} has no line items.`);
    }

    // Update PO invoiced quantity if linked
    if (pi.purchaseOrderId) {
      const po = this.purchaseOrders.find((p) => p.id === pi.purchaseOrderId);
      if (po) {
        for (const item of items) {
          const poItem = this.purchaseOrderItems.find(
            (it) => it.purchaseOrderId === po.id && it.productId === item.productId
          );
          if (poItem) {
            poItem.invoicedQuantity = Number((poItem.invoicedQuantity + item.quantity).toFixed(4));
          }
        }
        const poItems = this.purchaseOrderItems.filter((it) => it.purchaseOrderId === po.id);
        const allInvoiced = poItems.every((it) => it.invoicedQuantity >= it.orderedQuantity);
        if (allInvoiced && po.status === "RECEIVED") {
          po.status = "BILLED";
        }
      }
    }

    // Balanced GL Double Entry:
    // DR 2120 GRN Clearing (or 1300 if direct PI without GRN)
    // DR 1150 Input VAT / Advance Tax (taxAmount)
    // CR 2110 Trade Accounts Payable (totalAmount)
    const grnClearingAccount = store.resolveAccount(pi.businessId, null, "2120");
    const inputVatAccount = store.resolveAccount(pi.businessId, null, "1150");
    const apAccount = store.resolveAccount(pi.businessId, null, "2110");

    const lines: Array<{
      accountId: string;
      debit: number;
      credit: number;
      description?: string;
    }> = [];

    // Clearing line
    lines.push({
      accountId: grnClearingAccount.id,
      debit: pi.subtotalAmount,
      credit: 0,
      description: `Clearing GRN liability for ${pi.invoiceNumber}`,
    });

    // Input tax line
    if (pi.taxAmount > 0) {
      lines.push({
        accountId: inputVatAccount.id,
        debit: pi.taxAmount,
        credit: 0,
        description: `Input VAT on ${pi.invoiceNumber}`,
      });
    }

    // Accounts Payable line
    lines.push({
      accountId: apAccount.id,
      debit: 0,
      credit: pi.totalAmount,
      description: `Trade Accounts Payable for ${pi.invoiceNumber}`,
    });

    const journal = store.postJournalEntry({
      organizationId: pi.organizationId,
      businessId: pi.businessId,
      branchId: pi.branchId,
      entryDate: pi.invoiceDate,
      periodId: pi.periodId,
      description: `Vendor Bill recognition for ${pi.invoiceNumber}`,
      currency: pi.currency,
      lines,
      actorId: params.actorId,
      actorName: params.actorName,
    });

    pi.journalEntryId = journal.id;
    pi.status = "POSTED";
    pi.isImmutable = true;
    pi.postedAt = new Date();
    pi.postedBy = params.actorName;
    pi.updatedAt = new Date();

    store.recordAuditLog({
      action: "PURCHASE_INVOICE_POSTED",
      entityType: "PURCHASE_INVOICE",
      entityId: pi.id,
      reason: `Posted vendor invoice ${pi.invoiceNumber} totaling ৳${pi.totalAmount.toFixed(2)}. AP recognized.`,
      organizationId: pi.organizationId,
      businessId: pi.businessId,
      branchId: pi.branchId,
      actorId: params.actorId,
    });

    return pi;
  }

  public reversePurchaseInvoice(params: {
    id: string;
    reason: string;
    actorId: string;
    actorName: string;
  }): PurchaseInvoiceRecord {
    const pi = this.purchaseInvoices.find((p) => p.id === params.id);
    if (!pi) throw new Error(`Purchase invoice ${params.id} not found.`);
    if (pi.status !== "POSTED") {
      throw new Error(`Cannot reverse purchase invoice with status ${pi.status}.`);
    }
    if (pi.paidAmount > 0) {
      throw new Error(`Cannot reverse purchase invoice with recorded payments (Paid: ৳${pi.paidAmount.toFixed(2)}). Reversal of payments required first.`);
    }

    // Counter GL Entry
    if (pi.journalEntryId) {
      const orig = store.journalEntries.find((j) => j.id === pi.journalEntryId);
      if (orig) {
        const counterLines = orig.lines.map((l) => ({
          accountId: l.accountId,
          debit: l.credit,
          credit: l.debit,
          description: `Reversal of ${l.description}`,
        }));

        store.postJournalEntry({
          organizationId: pi.organizationId,
          businessId: pi.businessId,
          branchId: pi.branchId,
          entryDate: new Date(),
          periodId: pi.periodId,
          description: `REVERSAL of ${pi.invoiceNumber}: ${params.reason}`,
          currency: pi.currency,
          lines: counterLines,
          actorId: params.actorId,
          actorName: params.actorName,
        });
      }
    }

    pi.status = "REVERSED";
    pi.updatedAt = new Date();

    store.recordAuditLog({
      action: "PURCHASE_INVOICE_REVERSED",
      entityType: "PURCHASE_INVOICE",
      entityId: pi.id,
      reason: `Reversed invoice ${pi.invoiceNumber}: ${params.reason}`,
      organizationId: pi.organizationId,
      businessId: pi.businessId,
      branchId: pi.branchId,
      actorId: params.actorId,
    });

    return pi;
  }

  // ============================================================================
  // 6. PURCHASE PAYMENTS
  // ============================================================================

  public createPurchasePayment(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    purchaseInvoiceId: string;
    paymentMethod: "CASH" | "BANK_TRANSFER" | "MOBILE_MONEY" | "CARD";
    sourceAccountId?: string;
    amount: number;
    referenceNumber?: string | null;
    paymentDate?: Date;
    notes?: string | null;
    createdBy: string;
  }): PurchasePaymentRecord {
    const pi = this.purchaseInvoices.find((p) => p.id === params.purchaseInvoiceId);
    if (!pi) throw new Error(`Purchase invoice ${params.purchaseInvoiceId} not found.`);
    if (pi.status !== "POSTED" && pi.status !== "PARTIALLY_PAID") {
      throw new Error(`Cannot make payment on invoice with status ${pi.status}. Must be POSTED or PARTIALLY_PAID.`);
    }

    if (params.amount <= 0) {
      throw new Error("Payment amount must be greater than zero.");
    }
    if (params.amount > pi.balanceAmount) {
      throw new Error(`Payment amount ৳${params.amount.toFixed(2)} exceeds remaining balance ৳${pi.balanceAmount.toFixed(2)}.`);
    }

    const defaultSourceAccount = store.resolveAccount(
      pi.businessId,
      params.sourceAccountId,
      params.paymentMethod === "CASH" ? "1110" : "1120"
    );
    const apAccount = store.resolveAccount(pi.businessId, null, "2110");

    const paymentNumber = `PAY-${Date.now().toString().slice(-6)}`;

    // Balanced GL Entry: DR 2110 Accounts Payable / CR 1110/1120 Cash/Bank
    const journal = store.postJournalEntry({
      organizationId: pi.organizationId,
      businessId: pi.businessId,
      branchId: pi.branchId,
      entryDate: params.paymentDate ? new Date(params.paymentDate) : new Date(),
      periodId: pi.periodId,
      description: `Disbursement payment ${paymentNumber} for Bill ${pi.invoiceNumber}`,
      currency: pi.currency,
      lines: [
        {
          accountId: apAccount.id,
          debit: params.amount,
          credit: 0,
          description: `AP reduction for ${pi.invoiceNumber}`,
        },
        {
          accountId: defaultSourceAccount.id,
          debit: 0,
          credit: params.amount,
          description: `Payment disbursement via ${params.paymentMethod}`,
        },
      ],
      actorId: params.createdBy,
      actorName: store.user.displayName,
    });

    const payment: PurchasePaymentRecord = {
      id: crypto.randomUUID(),
      organizationId: pi.organizationId,
      businessId: pi.businessId,
      branchId: pi.branchId,
      purchaseInvoiceId: pi.id,
      supplierId: pi.supplierId,
      paymentNumber,
      paymentMethod: params.paymentMethod,
      sourceAccountId: defaultSourceAccount.id,
      amount: params.amount,
      referenceNumber: params.referenceNumber ?? null,
      paymentDate: params.paymentDate ? new Date(params.paymentDate) : new Date(),
      journalEntryId: journal.id,
      notes: params.notes ?? null,
      createdBy: params.createdBy,
      createdAt: new Date(),
    };

    this.purchasePayments.push(payment);

    // Update invoice paid & balance amounts
    pi.paidAmount = Number((pi.paidAmount + params.amount).toFixed(4));
    pi.balanceAmount = Number(Math.max(0, pi.totalAmount - pi.paidAmount).toFixed(4));
    pi.status = pi.balanceAmount === 0 ? "PAID" : "PARTIALLY_PAID";
    pi.updatedAt = new Date();

    store.recordAuditLog({
      action: "PURCHASE_PAYMENT_RECORDED",
      entityType: "PURCHASE_PAYMENT",
      entityId: payment.id,
      reason: `Recorded payment ${payment.paymentNumber} of ৳${params.amount.toFixed(2)} for ${pi.invoiceNumber}`,
      organizationId: pi.organizationId,
      businessId: pi.businessId,
      branchId: pi.branchId,
      actorId: params.createdBy,
    });

    return payment;
  }

  // ============================================================================
  // 7. PURCHASE RETURNS (DEBIT NOTES)
  // ============================================================================

  public createPurchaseReturn(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    supplierId: string;
    purchaseInvoiceId?: string | null;
    goodsReceiptId?: string | null;
    returnDate?: Date;
    periodId?: string;
    reason: string;
    items: Array<{
      productId: string;
      variantId?: string | null;
      unitId?: string;
      quantity: number;
      unitCost?: number;
      taxRateId?: string | null;
    }>;
    createdBy: string;
  }): PurchaseReturnRecord {
    if (!params.items || params.items.length === 0) {
      throw new Error("Purchase return must contain at least one item.");
    }
    const supplier = store.suppliers.find((s) => s.id === params.supplierId);
    if (!supplier) throw new Error(`Supplier ${params.supplierId} not found.`);

    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) || store.accountingPeriods.find((p) => p.status === "open") || store.accountingPeriods[0];
      if (!activePeriod) throw new Error("No active open accounting period found.");
      periodId = activePeriod.id;
    }

    const returnId = crypto.randomUUID();
    const returnNumber = `PR-${Date.now().toString().slice(-6)}`;
    let subtotalAmount = 0;
    let taxAmount = 0;

    const lineRecords: PurchaseReturnItemRecord[] = [];
    params.items.forEach((it, idx) => {
      const prod = store.products.find((p) => p.id === it.productId);
      if (!prod) throw new Error(`Product ${it.productId} not found.`);

      const retQty = it.quantity ?? (it as any).returnedQuantity ?? 0;
      // Verify stock availability
      const bal = this.getStockBalance(params.warehouseId, it.productId);
      if (bal.quantityOnHand < retQty) {
        throw new Error(
          `Cannot return ${retQty} of ${prod.name}; only ${bal.quantityOnHand} available in warehouse.`
        );
      }

      const cost = it.unitCost ?? (it as any).unitPrice ?? bal.movingAverageCost;
      const lineSubtotal = Number((retQty * cost).toFixed(4));
      let lineTax = 0;
      if ((it as any).taxRate !== undefined && (it as any).taxRate !== null) {
        lineTax = Number(((lineSubtotal * Number((it as any).taxRate)) / 100).toFixed(4));
      } else if (it.taxRateId || prod.taxRateId) {
        const tax = store.taxRates.find((t) => t.id === (it.taxRateId || prod.taxRateId));
        if (tax && tax.rate > 0) {
          lineTax = Number(((lineSubtotal * tax.rate) / 100).toFixed(4));
        }
      }
      const lineTotal = Number((lineSubtotal + lineTax).toFixed(4));

      subtotalAmount += lineSubtotal;
      taxAmount += lineTax;

      lineRecords.push({
        id: crypto.randomUUID(),
        purchaseReturnId: returnId,
        productId: it.productId,
        variantId: it.variantId ?? null,
        unitId: it.unitId || prod.primaryUnitId,
        quantity: retQty,
        unitCost: cost,
        taxAmount: lineTax,
        lineTotal,
        lineOrder: idx,
      });
    });

    const totalReturnAmount = Number((subtotalAmount + taxAmount).toFixed(4));

    const pr: PurchaseReturnRecord = {
      id: returnId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      returnNumber,
      purchaseInvoiceId: params.purchaseInvoiceId ?? null,
      goodsReceiptId: params.goodsReceiptId ?? null,
      supplierId: params.supplierId,
      returnDate: params.returnDate ? new Date(params.returnDate) : new Date(),
      status: "DRAFT",
      periodId,
      subtotalAmount: Number(subtotalAmount.toFixed(4)),
      taxAmount: Number(taxAmount.toFixed(4)),
      totalReturnAmount,
      journalEntryId: null,
      isImmutable: false,
      reason: params.reason,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: lineRecords,
    };

    this.purchaseReturns.push(pr);
    this.purchaseReturnItems.push(...lineRecords);

    store.recordAuditLog({
      action: "PURCHASE_RETURN_CREATED",
      entityType: "PURCHASE_RETURN",
      entityId: pr.id,
      reason: `Created draft purchase return ${pr.returnNumber} totaling ৳${totalReturnAmount.toFixed(2)}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.createdBy,
    });

    return pr;
  }

  public submitPurchaseReturn(id: string, actorId: string): PurchaseReturnRecord {
    const pr = this.purchaseReturns.find((p) => p.id === id);
    if (!pr) throw new Error(`Purchase return ${id} not found.`);
    if (pr.status !== "DRAFT") throw new Error(`Cannot submit return with status ${pr.status}.`);

    pr.status = "SUBMITTED";
    pr.updatedAt = new Date();

    store.recordAuditLog({
      action: "PURCHASE_RETURN_SUBMITTED",
      entityType: "PURCHASE_RETURN",
      entityId: pr.id,
      reason: `Submitted purchase return ${pr.returnNumber} for checker approval`,
      organizationId: pr.organizationId,
      businessId: pr.businessId,
      branchId: pr.branchId,
      actorId,
    });
    return pr;
  }

  public postPurchaseReturn(params: {
    id: string;
    actorId: string;
    actorName: string;
  }): PurchaseReturnRecord {
    const pr = this.purchaseReturns.find((p) => p.id === params.id);
    if (!pr) throw new Error(`Purchase return ${params.id} not found.`);
    if (pr.status === "POSTED") return pr;

    const items = this.purchaseReturnItems.filter((it) => it.purchaseReturnId === pr.id);
    if (items.length === 0) throw new Error(`Purchase return ${pr.returnNumber} has no items.`);

    const movements: StockMovementRecord[] = [];

    // Deduct stock and append PURCHASE_RETURN movements
    for (const item of items) {
      const { movement } = this.deductStock({
        organizationId: pr.organizationId,
        businessId: pr.businessId,
        branchId: pr.branchId,
        warehouseId: pr.warehouseId,
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        movementType: "PURCHASE_RETURN",
        sourceDocumentType: "PURCHASE_RETURN",
        sourceDocumentId: pr.id,
        sourceDocumentNumber: pr.returnNumber,
        createdBy: params.actorId,
        notes: pr.reason,
      });
      movements.push(movement);
    }

    // GL Double Entry:
    // DR 2110 Accounts Payable (totalReturnAmount)
    // CR 1300 Merchandise Inventory (subtotalAmount)
    // CR 1150 Input VAT (taxAmount)
    const apAccount = store.resolveAccount(pr.businessId, null, "2110");
    const inventoryAccount = store.resolveAccount(pr.businessId, null, "1300");
    const inputVatAccount = store.resolveAccount(pr.businessId, null, "1150");

    const lines = [
      {
        accountId: apAccount.id,
        debit: pr.totalReturnAmount,
        credit: 0,
        description: `AP reduction via Debit Note for ${pr.returnNumber}`,
      },
      {
        accountId: inventoryAccount.id,
        debit: 0,
        credit: pr.subtotalAmount,
        description: `Inventory reduction for return ${pr.returnNumber}`,
      },
    ];

    if (pr.taxAmount > 0) {
      lines.push({
        accountId: inputVatAccount.id,
        debit: 0,
        credit: pr.taxAmount,
        description: `Input VAT reversal for return ${pr.returnNumber}`,
      });
    }

    const journal = store.postJournalEntry({
      organizationId: pr.organizationId,
      businessId: pr.businessId,
      branchId: pr.branchId,
      entryDate: pr.returnDate,
      periodId: pr.periodId,
      description: `Purchase Return / Debit Note ${pr.returnNumber}`,
      currency: "BDT",
      lines,
      actorId: params.actorId,
      actorName: params.actorName,
    });

    pr.journalEntryId = journal.id;
    pr.status = "POSTED";
    pr.isImmutable = true;
    pr.postedAt = new Date();
    pr.postedBy = params.actorName;
    pr.updatedAt = new Date();

    for (const m of movements) {
      m.journalEntryId = journal.id;
    }

    // If linked to an open purchase invoice, reduce invoice balance
    if (pr.purchaseInvoiceId) {
      const pi = this.purchaseInvoices.find((p) => p.id === pr.purchaseInvoiceId);
      if (pi) {
        pi.balanceAmount = Number(Math.max(0, pi.balanceAmount - pr.totalReturnAmount).toFixed(4));
        if (pi.balanceAmount === 0 && pi.paidAmount === 0) {
          pi.status = "REVERSED";
        }
      }
    }

    store.recordAuditLog({
      action: "PURCHASE_RETURN_POSTED",
      entityType: "PURCHASE_RETURN",
      entityId: pr.id,
      reason: `Posted return ${pr.returnNumber} of ৳${pr.totalReturnAmount.toFixed(2)}. Stock reduced and AP reversed.`,
      organizationId: pr.organizationId,
      businessId: pr.businessId,
      branchId: pr.branchId,
      actorId: params.actorId,
    });

    return pr;
  }

  // ============================================================================
  // 8. STOCK TRANSFERS (WAREHOUSE TO WAREHOUSE)
  // ============================================================================

  public createStockTransfer(params: {
    organizationId: string;
    businessId: string;
    sourceWarehouseId: string;
    destinationWarehouseId: string;
    transferDate?: Date;
    expectedArrivalDate?: Date | null;
    notes?: string | null;
    items: Array<{
      productId: string;
      variantId?: string | null;
      unitId?: string;
      dispatchedQuantity: number;
    }>;
    createdBy: string;
  }): StockTransferRecord {
    if (!params.items || params.items.length === 0) {
      throw new Error("Stock transfer must contain at least one item.");
    }
    if (params.sourceWarehouseId === params.destinationWarehouseId) {
      throw new Error("Source and destination warehouses must be different.");
    }

    const transferId = crypto.randomUUID();
    const transferNumber = `TRF-${Date.now().toString().slice(-6)}`;
    let totalValue = 0;

    const lineRecords: StockTransferItemRecord[] = [];
    params.items.forEach((it, idx) => {
      const prod = store.products.find((p) => p.id === it.productId);
      if (!prod) throw new Error(`Product ${it.productId} not found.`);

      const bal = this.getStockBalance(params.sourceWarehouseId, it.productId);
      const qty = it.dispatchedQuantity ?? (it as any).quantity ?? 0;
      if (bal.quantityOnHand < qty) {
        throw new Error(
          `Insufficient stock in source warehouse for ${prod.name}. Available: ${bal.quantityOnHand}, requested: ${qty}.`
        );
      }

      const unitCost = it.unitCost ?? bal.movingAverageCost;
      const totalCost = Number((qty * unitCost).toFixed(4));
      totalValue += totalCost;

      lineRecords.push({
        id: crypto.randomUUID(),
        stockTransferId: transferId,
        productId: it.productId,
        variantId: it.variantId ?? null,
        unitId: it.unitId || prod.primaryUnitId,
        dispatchedQuantity: qty,
        receivedQuantity: 0,
        unitCost,
        totalCost,
        lineOrder: idx,
      });
    });

    totalValue = Number(totalValue.toFixed(4));
    // Require Maker-Checker approval if total value > 50,000 BDT
    const requiresApproval = totalValue > 50000;
    const initialStatus = requiresApproval ? "SUBMITTED" : "APPROVED";

    const transfer: StockTransferRecord = {
      id: transferId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      transferNumber,
      sourceWarehouseId: params.sourceWarehouseId,
      destinationWarehouseId: params.destinationWarehouseId,
      status: initialStatus,
      transferDate: params.transferDate ? new Date(params.transferDate) : new Date(),
      expectedArrivalDate: params.expectedArrivalDate ? new Date(params.expectedArrivalDate) : null,
      totalValue,
      requiresApproval,
      approvalRequestId: null,
      notes: params.notes ?? null,
      createdBy: params.createdBy,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: lineRecords,
    };

    this.stockTransfers.push(transfer);
    this.stockTransferItems.push(...lineRecords);

    store.recordAuditLog({
      action: "STOCK_TRANSFER_CREATED",
      entityType: "STOCK_TRANSFER",
      entityId: transfer.id,
      reason: `Created transfer ${transfer.transferNumber} totaling ৳${totalValue.toFixed(2)} (Requires Approval: ${requiresApproval})`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      actorId: params.createdBy,
    });

    return transfer;
  }

  public submitStockTransfer(id: string, actorId: string): StockTransferRecord {
    const trf = this.stockTransfers.find((t) => t.id === id);
    if (!trf) throw new Error(`Transfer ${id} not found.`);
    if (trf.status !== "DRAFT") throw new Error(`Cannot submit transfer with status ${trf.status}.`);

    trf.status = "SUBMITTED";
    trf.updatedAt = new Date();

    store.recordAuditLog({
      action: "STOCK_TRANSFER_SUBMITTED",
      entityType: "STOCK_TRANSFER",
      entityId: trf.id,
      reason: `Submitted transfer ${trf.transferNumber} for review`,
      organizationId: trf.organizationId,
      businessId: trf.businessId,
      actorId,
    });
    return trf;
  }

  public approveStockTransfer(id: string, approverId: string, approverName: string): StockTransferRecord {
    const trf = this.stockTransfers.find((t) => t.id === id);
    if (!trf) throw new Error(`Transfer ${id} not found.`);
    if (trf.status !== "SUBMITTED" && trf.status !== "DRAFT") {
      throw new Error(`Cannot approve transfer with status ${trf.status}.`);
    }

    if (trf.createdBy && trf.createdBy === approverId) {
      throw new Error("Maker-checker violation: Creator cannot approve their own stock transfer.");
    }

    trf.status = "APPROVED";
    trf.updatedAt = new Date();

    store.recordAuditLog({
      action: "STOCK_TRANSFER_APPROVED",
      entityType: "STOCK_TRANSFER",
      entityId: trf.id,
      reason: `Approved transfer ${trf.transferNumber} by ${approverName}`,
      organizationId: trf.organizationId,
      businessId: trf.businessId,
      actorId: approverId,
    });
    return trf;
  }

  public dispatchStockTransfer(params: {
    id: string;
    actorId: string;
    actorName: string;
  }): StockTransferRecord {
    const trf = this.stockTransfers.find((t) => t.id === params.id);
    if (!trf) throw new Error(`Transfer ${params.id} not found.`);
    if (trf.requiresApproval && trf.status !== "APPROVED") {
      throw new Error(`Transfer ${trf.transferNumber} requires approval before dispatch.`);
    }

    const items = this.stockTransferItems.filter((it) => it.stockTransferId === trf.id);
    const movements: StockMovementRecord[] = [];

    // Deduct stock from source warehouse and append TRANSFER_OUT movement
    const sourceWh = store.warehouses.find((w) => w.id === trf.sourceWarehouseId);
    const branchId = sourceWh?.branchId || store.branches[0].id;

    for (const item of items) {
      const { movement } = this.deductStock({
        organizationId: trf.organizationId,
        businessId: trf.businessId,
        branchId,
        warehouseId: trf.sourceWarehouseId,
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.dispatchedQuantity,
        movementType: "TRANSFER_OUT",
        sourceDocumentType: "STOCK_TRANSFER",
        sourceDocumentId: trf.id,
        sourceDocumentNumber: trf.transferNumber,
        createdBy: params.actorId,
        notes: `Transfer dispatched to warehouse ${trf.destinationWarehouseId}`,
      });
      movements.push(movement);
    }

    // GL Entry: DR 1350 Goods in Transit / CR 1300 Source Inventory
    const gitAccount = store.resolveAccount(trf.businessId, null, "1350");
    const invAccount = store.resolveAccount(trf.businessId, null, "1300");

    const activePeriod = store.accountingPeriods.find(
      (p) => p.businessId === trf.businessId && p.status === "open"
    );

    const journal = store.postJournalEntry({
      organizationId: trf.organizationId,
      businessId: trf.businessId,
      branchId,
      entryDate: new Date(),
      periodId: activePeriod?.id || store.accountingPeriods[0].id,
      description: `Stock Transfer Dispatch ${trf.transferNumber}`,
      currency: "BDT",
      lines: [
        {
          accountId: gitAccount.id,
          debit: trf.totalValue,
          credit: 0,
          description: `Goods in transit from ${sourceWh?.name ?? trf.sourceWarehouseId}`,
        },
        {
          accountId: invAccount.id,
          debit: 0,
          credit: trf.totalValue,
          description: `Inventory reduction at ${sourceWh?.name ?? trf.sourceWarehouseId}`,
        },
      ],
      actorId: params.actorId,
      actorName: params.actorName,
    });

    trf.dispatchJournalId = journal.id;
    (trf as any).dispatchJournalEntryId = journal.id;
    trf.status = "IN_TRANSIT";
    trf.dispatchedAt = new Date();
    trf.dispatchedBy = params.actorName;
    trf.updatedAt = new Date();

    for (const m of movements) {
      m.journalEntryId = journal.id;
    }

    store.recordAuditLog({
      action: "STOCK_TRANSFER_DISPATCHED",
      entityType: "STOCK_TRANSFER",
      entityId: trf.id,
      reason: `Dispatched stock transfer ${trf.transferNumber}. Goods in transit recognized.`,
      organizationId: trf.organizationId,
      businessId: trf.businessId,
      actorId: params.actorId,
    });

    return trf;
  }

  public receiveStockTransfer(params: {
    id: string;
    receivedItems?: Array<{
      productId: string;
      receivedQuantity: number;
    }>;
    actorId: string;
    actorName: string;
  }): StockTransferRecord {
    const trf = this.stockTransfers.find((t) => t.id === params.id);
    if (!trf) throw new Error(`Transfer ${params.id} not found.`);
    if (trf.status !== "DISPATCHED" && trf.status !== "IN_TRANSIT" && trf.status !== "PARTIALLY_RECEIVED") {
      throw new Error(`Cannot receive transfer with status ${trf.status}. Must be IN_TRANSIT or DISPATCHED.`);
    }

    const items = this.stockTransferItems.filter((it) => it.stockTransferId === trf.id);
    const destWh = store.warehouses.find((w) => w.id === trf.destinationWarehouseId);
    const branchId = destWh?.branchId || store.branches[0].id;
    const movements: StockMovementRecord[] = [];
    let totalReceivedValue = 0;

    for (const item of items) {
      const match = params.receivedItems?.find((r) => r.productId === item.productId);
      const qtyToReceive = match ? match.receivedQuantity : item.dispatchedQuantity;
      item.receivedQuantity = Number((item.receivedQuantity + qtyToReceive).toFixed(4));
      const lineCost = Number((qtyToReceive * item.unitCost).toFixed(4));
      totalReceivedValue += lineCost;

      const { movement } = this.receiveStock({
        organizationId: trf.organizationId,
        businessId: trf.businessId,
        branchId,
        warehouseId: trf.destinationWarehouseId,
        productId: item.productId,
        variantId: item.variantId,
        quantity: qtyToReceive,
        unitCost: item.unitCost,
        movementType: "TRANSFER_IN",
        sourceDocumentType: "STOCK_TRANSFER",
        sourceDocumentId: trf.id,
        sourceDocumentNumber: trf.transferNumber,
        createdBy: params.actorId,
        notes: `Received from warehouse ${trf.sourceWarehouseId}`,
      });
      movements.push(movement);
    }

    totalReceivedValue = Number(totalReceivedValue.toFixed(4));

    // GL Entry: DR 1300 Destination Inventory / CR 1350 Goods in Transit
    const gitAccount = store.resolveAccount(trf.businessId, null, "1350");
    const invAccount = store.resolveAccount(trf.businessId, null, "1300");

    const activePeriod = store.accountingPeriods.find(
      (p) => p.businessId === trf.businessId && p.status === "open"
    );

    const journal = store.postJournalEntry({
      organizationId: trf.organizationId,
      businessId: trf.businessId,
      branchId,
      entryDate: new Date(),
      periodId: activePeriod?.id || store.accountingPeriods[0].id,
      description: `Stock Transfer Receipt ${trf.transferNumber}`,
      currency: "BDT",
      lines: [
        {
          accountId: invAccount.id,
          debit: totalReceivedValue,
          credit: 0,
          description: `Inventory addition at ${destWh?.name ?? trf.destinationWarehouseId}`,
        },
        {
          accountId: gitAccount.id,
          debit: 0,
          credit: totalReceivedValue,
          description: `Goods in transit clearing for ${trf.transferNumber}`,
        },
      ],
      actorId: params.actorId,
      actorName: params.actorName,
    });

    trf.receiptJournalId = journal.id;
    (trf as any).receiptJournalEntryId = journal.id;
    trf.status = "COMPLETED";
    trf.receivedAt = new Date();
    trf.receivedBy = params.actorName;
    trf.updatedAt = new Date();

    for (const m of movements) {
      m.journalEntryId = journal.id;
    }

    store.recordAuditLog({
      action: "STOCK_TRANSFER_RECEIVED",
      entityType: "STOCK_TRANSFER",
      entityId: trf.id,
      reason: `Received stock transfer ${trf.transferNumber} totaling ৳${totalReceivedValue.toFixed(2)}`,
      organizationId: trf.organizationId,
      businessId: trf.businessId,
      actorId: params.actorId,
    });

    return trf;
  }

  // ============================================================================
  // 9. STOCK ADJUSTMENTS (CYCLE COUNTS & AUDITS - MAKER-CHECKER)
  // ============================================================================

  public createStockAdjustment(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    adjustmentDate?: Date;
    reason?: string;
    reasonCode?: string;
    notes?: string | null;
    periodId?: string;
    items: Array<{
      productId: string;
      variantId?: string | null;
      unitId?: string;
      physicalQuantity?: number;
      countedQuantity?: number;
      systemQuantity?: number;
    }>;
    requestedBy?: string;
    createdBy?: string;
    autoSubmit?: boolean;
    idempotencyKey?: string;
  }): StockAdjustmentRecord {
    if (params.idempotencyKey) {
      const existing = this.stockAdjustments.find(
        (a) => (a as any).idempotencyKey === params.idempotencyKey
      );
      if (existing) {
        const existingItems = this.stockAdjustmentItems.filter((it) => it.stockAdjustmentId === existing.id);
        return { ...existing, items: existingItems };
      }
    }

    if (!params.items || params.items.length === 0) {
      throw new Error("Stock adjustment must contain at least one line item.");
    }

    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) || store.accountingPeriods.find((p) => p.status === "open") || store.accountingPeriods[0];
      if (!activePeriod) throw new Error("No active open accounting period found.");
      periodId = activePeriod.id;
    }

    const adjustmentId = crypto.randomUUID();
    const adjustmentNumber = `ADJ-${Date.now().toString().slice(-6)}`;
    let totalNetVarianceValue = 0;

    const lineRecords: StockAdjustmentItemRecord[] = [];
    params.items.forEach((it, idx) => {
      const prod = store.products.find((p) => p.id === it.productId);
      if (!prod) throw new Error(`Product ${it.productId} not found.`);

      const bal = this.getStockBalance(params.warehouseId, it.productId);
      const bookQuantity = it.systemQuantity !== undefined ? it.systemQuantity : (it.bookQuantity !== undefined ? it.bookQuantity : bal.quantityOnHand);
      const physicalQuantity = it.physicalQuantity !== undefined ? it.physicalQuantity : (it.countedQuantity !== undefined ? it.countedQuantity : bookQuantity);
      const varianceQuantity = it.varianceQuantity !== undefined
        ? it.varianceQuantity
        : Number((physicalQuantity - bookQuantity).toFixed(4));
      const unitCost = it.unitCost !== undefined ? it.unitCost : (bal.movingAverageCost > 0 ? bal.movingAverageCost : (prod.standardCost || 100));
      const varianceValue = Number((varianceQuantity * unitCost).toFixed(4));

      totalNetVarianceValue += varianceValue;

      lineRecords.push({
        id: crypto.randomUUID(),
        stockAdjustmentId: adjustmentId,
        productId: it.productId,
        variantId: it.variantId ?? null,
        unitId: it.unitId || prod.primaryUnitId,
        bookQuantity,
        physicalQuantity,
        varianceQuantity,
        unitCost,
        varianceValue,
        lineOrder: idx,
      });
    });

    totalNetVarianceValue = Number(totalNetVarianceValue.toFixed(4));
    let totalVarianceQuantity = 0;
    lineRecords.forEach((it) => {
      totalVarianceQuantity += it.varianceQuantity;
    });
    totalVarianceQuantity = Number(totalVarianceQuantity.toFixed(4));

    const reasonText = params.reason || params.notes || params.reasonCode || "Stock Adjustment";
    const creatorId = params.requestedBy || params.createdBy || store.user.id;
    const initialStatus = params.autoSubmit ? "SUBMITTED" : "DRAFT";

    const adj: StockAdjustmentRecord = {
      id: adjustmentId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      adjustmentNumber,
      adjustmentDate: params.adjustmentDate ? new Date(params.adjustmentDate) : new Date(),
      status: initialStatus,
      reason: reasonText,
      periodId,
      totalNetVarianceValue,
      totalVarianceValue: totalNetVarianceValue,
      totalVarianceQuantity,
      journalEntryId: null,
      requestedBy: creatorId,
      isImmutable: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: lineRecords,
      ...({ idempotencyKey: params.idempotencyKey ?? null } as any),
    };

    this.stockAdjustments.push(adj);
    this.stockAdjustmentItems.push(...lineRecords);

    store.recordAuditLog({
      action: "STOCK_ADJUSTMENT_CREATED",
      entityType: "STOCK_ADJUSTMENT",
      entityId: adj.id,
      reason: `Created stock adjustment ${adj.adjustmentNumber} with net variance ৳${totalNetVarianceValue.toFixed(2)}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.requestedBy,
    });

    return adj;
  }

  public submitStockAdjustment(id: string, actorId: string): StockAdjustmentRecord {
    const adj = this.stockAdjustments.find((a) => a.id === id);
    if (!adj) throw new Error(`Adjustment ${id} not found.`);
    if (adj.status !== "DRAFT") throw new Error(`Cannot submit adjustment with status ${adj.status}.`);

    adj.status = "SUBMITTED";
    adj.updatedAt = new Date();

    store.recordAuditLog({
      action: "STOCK_ADJUSTMENT_SUBMITTED",
      entityType: "STOCK_ADJUSTMENT",
      entityId: adj.id,
      reason: `Submitted stock adjustment ${adj.adjustmentNumber} for checker approval`,
      organizationId: adj.organizationId,
      businessId: adj.businessId,
      branchId: adj.branchId,
      actorId,
    });
    return adj;
  }

  /**
   * Maker-Checker Approval for Stock Adjustment:
   * Enforces that Approver !== Requester (Maker cannot self-approve).
   */
  public approveStockAdjustment(
    idOrParams: string | { id: string; approverId: string; approverName: string },
    approverId?: string,
    approverName?: string
  ): StockAdjustmentRecord {
    const id = typeof idOrParams === "string" ? idOrParams : idOrParams.id;
    const actorId = typeof idOrParams === "string" ? (approverId || store.user.id) : idOrParams.approverId;
    const actorName = typeof idOrParams === "string" ? (approverName || store.user.displayName) : idOrParams.approverName;

    const adj = this.stockAdjustments.find((a) => a.id === id);
    if (!adj) throw new Error(`Adjustment ${id} not found.`);
    if (adj.status === "POSTED" || adj.status === "APPROVED") return adj;

    if (adj.status !== "SUBMITTED" && adj.status !== "DRAFT") {
      throw new Error(`Cannot approve adjustment with status ${adj.status}. Must be SUBMITTED.`);
    }

    // Maker-Checker Separation of Duties:
    if (adj.requestedBy && adj.requestedBy === actorId) {
      throw new Error("MAKER_CHECKER_VIOLATION: The user who created/requested this stock adjustment cannot approve it. An independent Checker is required.");
    }

    adj.status = "APPROVED";
    adj.approvedBy = actorName;
    adj.approvedAt = new Date();
    adj.updatedAt = new Date();

    store.recordAuditLog({
      action: "STOCK_ADJUSTMENT_APPROVED",
      entityType: "STOCK_ADJUSTMENT",
      entityId: adj.id,
      reason: `Approved stock adjustment ${adj.adjustmentNumber} by checker ${actorName}`,
      organizationId: adj.organizationId,
      businessId: adj.businessId,
      branchId: adj.branchId,
      actorId,
    });

    return adj;
  }

  public postStockAdjustment(params: {
    id: string;
    actorId: string;
    actorName: string;
  }): StockAdjustmentRecord {
    const adj = this.stockAdjustments.find((a) => a.id === params.id);
    if (!adj) throw new Error(`Adjustment ${params.id} not found.`);
    if (adj.status === "POSTED") return adj;

    if (adj.status !== "APPROVED") {
      throw new Error(`Cannot post adjustment with status ${adj.status}. Must be APPROVED.`);
    }

    const items = this.stockAdjustmentItems.filter((it) => it.stockAdjustmentId === adj.id);
    const movements: StockMovementRecord[] = [];
    const invAccount = store.resolveAccount(adj.businessId, null, "1300");
    const shrinkageAccount = store.resolveAccount(adj.businessId, null, "5110");
    const gainAccount = store.resolveAccount(adj.businessId, null, "5120");

    let totalShrinkageValue = 0;
    let totalGainValue = 0;

    for (const item of items) {
      if (item.varianceQuantity < 0) {
        // Shrinkage / loss
        const lossQty = Math.abs(item.varianceQuantity);
        const lossVal = Math.abs(item.varianceValue);
        totalShrinkageValue += lossVal;

        const { movement } = this.deductStock({
          organizationId: adj.organizationId,
          businessId: adj.businessId,
          branchId: adj.branchId,
          warehouseId: adj.warehouseId,
          productId: item.productId,
          variantId: item.variantId,
          quantity: lossQty,
          movementType: "ADJUSTMENT_DOWN",
          sourceDocumentType: "STOCK_ADJUSTMENT",
          sourceDocumentId: adj.id,
          sourceDocumentNumber: adj.adjustmentNumber,
          createdBy: params.actorId,
          notes: `Shrinkage adjustment: ${adj.reason}`,
        });
        movements.push(movement);
      } else if (item.varianceQuantity > 0) {
        // Gain / surplus
        const gainQty = item.varianceQuantity;
        const gainVal = item.varianceValue;
        totalGainValue += gainVal;

        const { movement } = this.receiveStock({
          organizationId: adj.organizationId,
          businessId: adj.businessId,
          branchId: adj.branchId,
          warehouseId: adj.warehouseId,
          productId: item.productId,
          variantId: item.variantId,
          quantity: gainQty,
          unitCost: item.unitCost,
          movementType: "ADJUSTMENT_UP",
          sourceDocumentType: "STOCK_ADJUSTMENT",
          sourceDocumentId: adj.id,
          sourceDocumentNumber: adj.adjustmentNumber,
          createdBy: params.actorId,
          notes: `Surplus adjustment: ${adj.reason}`,
        });
        movements.push(movement);
      }
    }

    // Post Accounting Journal Entry for Variance
    const glLines: Array<{ accountId: string; debit: number; credit: number; description?: string }> = [];

    if (totalShrinkageValue > 0) {
      glLines.push(
        {
          accountId: shrinkageAccount.id,
          debit: totalShrinkageValue,
          credit: 0,
          description: `Inventory shrinkage loss for ${adj.adjustmentNumber}`,
        },
        {
          accountId: invAccount.id,
          debit: 0,
          credit: totalShrinkageValue,
          description: `Inventory reduction for ${adj.adjustmentNumber}`,
        }
      );
    }

    if (totalGainValue > 0) {
      glLines.push(
        {
          accountId: invAccount.id,
          debit: totalGainValue,
          credit: 0,
          description: `Inventory surplus addition for ${adj.adjustmentNumber}`,
        },
        {
          accountId: gainAccount.id,
          debit: 0,
          credit: totalGainValue,
          description: `Inventory adjustment gain for ${adj.adjustmentNumber}`,
        }
      );
    }

    let journalEntryId: string | null = null;
    if (glLines.length > 0) {
      const activePeriod = store.accountingPeriods.find(
        (p) => p.businessId === adj.businessId && p.status === "open"
      );
      const journal = store.postJournalEntry({
        organizationId: adj.organizationId,
        businessId: adj.businessId,
        branchId: adj.branchId,
        entryDate: adj.adjustmentDate,
        periodId: adj.periodId || activePeriod?.id || store.accountingPeriods[0].id,
        description: `Stock Adjustment ${adj.adjustmentNumber}: ${adj.reason}`,
        currency: "BDT",
        lines: glLines,
        actorId: params.actorId,
        actorName: params.actorName,
      });
      journalEntryId = journal.id;
    }

    adj.journalEntryId = journalEntryId;
    adj.status = "POSTED";
    adj.isImmutable = true;
    adj.postedBy = params.actorName;
    adj.postedAt = new Date();
    adj.updatedAt = new Date();

    for (const m of movements) {
      m.journalEntryId = journalEntryId;
    }

    store.recordAuditLog({
      action: "STOCK_ADJUSTMENT_POSTED",
      entityType: "STOCK_ADJUSTMENT",
      entityId: adj.id,
      reason: `Approved & posted stock adjustment ${adj.adjustmentNumber} by ${params.actorName}`,
      organizationId: adj.organizationId,
      businessId: adj.businessId,
      branchId: adj.branchId,
      actorId: params.actorId,
    });

    return adj;
  }

  public rejectStockAdjustment(id: string, actorId: string, actorName: string, reason?: string): StockAdjustmentRecord {
    const adj = this.stockAdjustments.find((a) => a.id === id);
    if (!adj) throw new Error(`Adjustment ${id} not found.`);
    if (adj.status === "POSTED") throw new Error("Cannot reject an already posted adjustment.");

    adj.status = "REJECTED";
    adj.updatedAt = new Date();

    store.recordAuditLog({
      action: "STOCK_ADJUSTMENT_REJECTED",
      entityType: "STOCK_ADJUSTMENT",
      entityId: adj.id,
      reason: reason || `Rejected adjustment ${adj.adjustmentNumber} by checker ${actorName}`,
      organizationId: adj.organizationId,
      businessId: adj.businessId,
      branchId: adj.branchId,
      actorId,
    });
    return adj;
  }

  public recordOpeningStock(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    productId: string;
    variantId?: string | null;
    quantity: number;
    unitCost: number;
    entryDate?: Date;
    periodId?: string;
    notes?: string | null;
    createdBy: string;
    createdByName: string;
  }): {
    stockBalance: StockBalanceRecord;
    stockMovement: StockMovementRecord;
    journalEntry: any;
  } {
    if (params.quantity <= 0) {
      throw new Error("Opening stock quantity must be greater than zero.");
    }
    if (params.unitCost < 0) {
      throw new Error("Opening stock unit cost cannot be negative.");
    }

    const prod = store.products.find((p) => p.id === params.productId);
    if (!prod) throw new Error(`Product ${params.productId} not found.`);

    let periodId = params.periodId;
    if (!periodId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => (p.businessId === params.businessId || !p.businessId) && p.status === "open"
      ) || store.accountingPeriods.find((p) => p.status === "open") || store.accountingPeriods[0];
      if (!activePeriod) throw new Error("No active open accounting period found.");
      periodId = activePeriod.id;
    }

    const { movement, balance } = this.receiveStock({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      productId: params.productId,
      variantId: params.variantId ?? null,
      quantity: params.quantity,
      unitCost: params.unitCost,
      movementType: "OPENING_STOCK",
      sourceDocumentType: "OPENING_STOCK",
      sourceDocumentId: crypto.randomUUID(),
      sourceDocumentNumber: `OPN-${Date.now().toString().slice(-6)}`,
      createdBy: params.createdBy,
      notes: params.notes || "Opening stock inventory entry",
    });

    const totalCost = Number((params.quantity * params.unitCost).toFixed(4));

    const inventoryAccount = store.resolveAccount(params.businessId, null, "1300");
    const retainedEarningsAccount = store.resolveAccount(params.businessId, null, "3200");

    const lines = [
      {
        accountId: inventoryAccount.id,
        debit: totalCost,
        credit: 0,
        description: `Opening stock inventory capitalization: ${prod.name} (${params.quantity} @ ৳${params.unitCost})`,
      },
      {
        accountId: retainedEarningsAccount.id,
        debit: 0,
        credit: totalCost,
        description: `Opening balance equity offset for ${prod.name}`,
      },
    ];

    const journal = store.postJournalEntry({
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      entryDate: params.entryDate || new Date(),
      periodId,
      description: `Opening inventory balance for ${prod.name}`,
      currency: "BDT",
      lines,
      actorId: params.createdBy,
      actorName: params.createdByName,
    });

    movement.journalEntryId = journal.id;

    store.recordAuditLog({
      action: "OPENING_STOCK_RECORDED",
      entityType: "STOCK_MOVEMENT",
      entityId: movement.id,
      reason: `Recorded opening stock of ${params.quantity} units for ${prod.name} at ৳${params.unitCost}`,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      actorId: params.createdBy,
    });

    return {
      stockBalance: balance,
      stockMovement: movement,
      journalEntry: journal,
    };
  }
}

export const v4Manager = new V4EnterpriseInventoryManager();
