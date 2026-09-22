import crypto from "crypto";
import { store, JournalEntryRecord, SalesInvoiceRecord } from "./store";
import { v4Manager } from "./v4Manager";
import {
  DistributorRecord,
  DistributionRouteRecord,
  RouteStopRecord,
  RouteAssignmentRecord,
  WholesaleSalesOrderRecord,
  WholesaleOrderItemRecord,
  DeliveryRecord,
  DeliveryItemRecord,
  DeliveryCollectionRecord,
  DistributorStatus,
  DistributorCommissionType,
  RouteStatus,
  RouteStopStatus,
  SalesOrderStatus,
  DeliveryStatus,
  PaymentMethod,
  CollectionStatus,
} from "./distributionTypes";

export class V8EnterpriseDistributionManager {
  public distributors: DistributorRecord[] = [];
  public routes: DistributionRouteRecord[] = [];
  public routeStops: RouteStopRecord[] = [];
  public routeAssignments: RouteAssignmentRecord[] = [];
  public salesOrders: WholesaleSalesOrderRecord[] = [];
  public orderItems: WholesaleOrderItemRecord[] = [];
  public deliveries: DeliveryRecord[] = [];
  public deliveryItems: DeliveryItemRecord[] = [];
  public deliveryCollections: DeliveryCollectionRecord[] = [];

  constructor() {
    this.seedBaselineDistribution();
  }

  private seedBaselineDistribution(): void {
    const org = store.organizations[0];
    const biz = store.businesses[0];
    const branch = store.branches[0];
    const wh = store.warehouses[0];
    const cust = store.customers[0];

    if (!org || !biz || !branch || !wh || !cust) return;

    // Seed Distributor
    const distId = "dist-001";
    this.distributors.push({
      id: distId,
      organizationId: org.id,
      businessId: biz.id,
      customerId: cust.id,
      distributorCode: "DIST-DHK-001",
      distributorName: "Bismillah Wholesale Enterprise",
      status: "ACTIVE",
      commissionType: "PERCENTAGE",
      commissionRate: 5.0, // 5% commission
      territoryZone: "Dhaka North & Gazipur",
      assignedWarehouseId: wh.id,
      contactPerson: cust.name,
      contactPhone: cust.phone,
      contactEmail: cust.email || "distributor@bismillah.com",
      contractStartDate: new Date("2026-01-01"),
      contractEndDate: new Date("2026-12-31"),
      notes: "Primary distributor for packaged Miniket & Najirshail rice.",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Seed Distribution Route
    const routeId = "route-001";
    this.routes.push({
      id: routeId,
      organizationId: org.id,
      businessId: biz.id,
      originWarehouseId: wh.id,
      routeCode: "RT-DHK-GZP-01",
      routeName: "Dhaka Central to Gazipur Industrial Route",
      description: "Daily wholesale supply corridor covering Tongi, Board Bazar, and Gazipur Chowrasta.",
      status: "ACTIVE",
      startLocationName: wh.name,
      endLocationName: "Gazipur Chowrasta Hub",
      estimatedDistanceKm: 38.5,
      estimatedDurationHours: 2.5,
      scheduleFrequency: "DAILY",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Seed Route Stops (GPS Coordinates separate from V6 Farm)
    this.routeStops.push(
      {
        id: "stop-001",
        routeId,
        customerId: cust.id,
        stopSequence: 1,
        status: "ACTIVE",
        estimatedDropDurationMinutes: 30,
        deliveryLatitude: 23.8103,
        deliveryLongitude: 90.4125,
        geofenceRadiusMeters: 100,
        specialDeliveryInstructions: "Deliver directly to back unloading ramp. Call warehouse supervisor upon arrival.",
        contactPerson: cust.name,
        contactPhone: cust.phone,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "stop-002",
        routeId,
        customerId: cust.id,
        stopSequence: 2,
        status: "ACTIVE",
        estimatedDropDurationMinutes: 25,
        deliveryLatitude: 23.9989,
        deliveryLongitude: 90.4219,
        geofenceRadiusMeters: 120,
        specialDeliveryInstructions: "Morning delivery preferred before 11:00 AM.",
        contactPerson: "Al-Amin Store Manager",
        contactPhone: "+8801700998877",
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );

    // Seed Route Assignment (String vehicle plate number)
    this.routeAssignments.push({
      id: "assign-001",
      organizationId: org.id,
      businessId: biz.id,
      routeId,
      driverName: "Rafiqul Islam",
      driverPhone: "+8801911223344",
      vehiclePlateNumber: "Dhaka Metro-TA-11-2345",
      assignedStaffUserId: store.user.id,
      effectiveDate: new Date(),
      isActive: true,
      notes: "Assigned 5-ton covered truck for daily route dispatch.",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  // ============================================================================
  // 1. DISTRIBUTORS (CRUD)
  // ============================================================================

  public listDistributors(filter: {
    organizationId?: string;
    businessId?: string;
    status?: DistributorStatus;
    territoryZone?: string;
  }): DistributorRecord[] {
    return this.distributors.filter((d) => {
      if (filter.organizationId && d.organizationId !== filter.organizationId) return false;
      if (filter.businessId && d.businessId !== filter.businessId) return false;
      if (filter.status && d.status !== filter.status) return false;
      if (filter.territoryZone && !d.territoryZone.toLowerCase().includes(filter.territoryZone.toLowerCase())) {
        return false;
      }
      return true;
    });
  }

  public getDistributor(id: string): DistributorRecord | undefined {
    return this.distributors.find((d) => d.id === id);
  }

  public createDistributor(params: {
    organizationId: string;
    businessId: string;
    customerId: string;
    distributorCode?: string;
    distributorName: string;
    status?: DistributorStatus;
    commissionType?: DistributorCommissionType;
    commissionRate?: number;
    territoryZone: string;
    assignedWarehouseId?: string | null;
    contactPerson?: string | null;
    contactPhone?: string | null;
    contactEmail?: string | null;
    contractStartDate?: Date | null;
    contractEndDate?: Date | null;
    notes?: string | null;
  }): DistributorRecord {
    const customer = store.customers.find((c) => c.id === params.customerId);
    if (!customer) {
      throw new Error(`Customer '${params.customerId}' does not exist in V2 Customer Master.`);
    }

    const code =
      params.distributorCode ||
      store.allocateDocumentNumber(params.businessId, "DIST", "2026");

    const existing = this.distributors.find(
      (d) => d.businessId === params.businessId && (d.distributorCode === code || d.customerId === params.customerId)
    );
    if (existing) {
      throw new Error(`Distributor with code '${code}' or linked customer already exists in this business.`);
    }

    const record: DistributorRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      customerId: params.customerId,
      distributorCode: code,
      distributorName: params.distributorName,
      status: params.status || "ACTIVE",
      commissionType: params.commissionType || "PERCENTAGE",
      commissionRate: Number(params.commissionRate ?? 0),
      territoryZone: params.territoryZone,
      assignedWarehouseId: params.assignedWarehouseId || null,
      contactPerson: params.contactPerson || customer.name,
      contactPhone: params.contactPhone || customer.phone,
      contactEmail: params.contactEmail || customer.email || null,
      contractStartDate: params.contractStartDate || null,
      contractEndDate: params.contractEndDate || null,
      notes: params.notes || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.distributors.push(record);
    return record;
  }

  public updateDistributor(id: string, updates: Partial<DistributorRecord>): DistributorRecord {
    const dist = this.getDistributor(id);
    if (!dist) throw new Error(`Distributor '${id}' not found.`);

    if (updates.distributorName) dist.distributorName = updates.distributorName;
    if (updates.status) dist.status = updates.status;
    if (updates.commissionType) dist.commissionType = updates.commissionType;
    if (updates.commissionRate !== undefined) dist.commissionRate = Number(updates.commissionRate);
    if (updates.territoryZone) dist.territoryZone = updates.territoryZone;
    if (updates.assignedWarehouseId !== undefined) dist.assignedWarehouseId = updates.assignedWarehouseId;
    if (updates.contactPerson !== undefined) dist.contactPerson = updates.contactPerson;
    if (updates.contactPhone !== undefined) dist.contactPhone = updates.contactPhone;
    if (updates.contactEmail !== undefined) dist.contactEmail = updates.contactEmail;
    if (updates.notes !== undefined) dist.notes = updates.notes;
    dist.updatedAt = new Date();

    return dist;
  }

  public deleteDistributor(id: string): void {
    const idx = this.distributors.findIndex((d) => d.id === id);
    if (idx === -1) throw new Error(`Distributor '${id}' not found.`);

    const hasOrders = this.salesOrders.some((o) => o.distributorId === id);
    if (hasOrders) {
      throw new Error(`Cannot delete distributor '${id}' because wholesale orders are associated with it.`);
    }

    this.distributors.splice(idx, 1);
  }

  // ============================================================================
  // 2. DISTRIBUTION ROUTES & STOPS (CRUD)
  // ============================================================================

  public listRoutes(filter: {
    organizationId?: string;
    businessId?: string;
    originWarehouseId?: string;
    status?: RouteStatus;
  }): DistributionRouteRecord[] {
    return this.routes.filter((r) => {
      if (filter.organizationId && r.organizationId !== filter.organizationId) return false;
      if (filter.businessId && r.businessId !== filter.businessId) return false;
      if (filter.originWarehouseId && r.originWarehouseId !== filter.originWarehouseId) return false;
      if (filter.status && r.status !== filter.status) return false;
      return true;
    });
  }

  public getRoute(id: string): DistributionRouteRecord | undefined {
    return this.routes.find((r) => r.id === id);
  }

  public createRoute(params: {
    organizationId: string;
    businessId: string;
    originWarehouseId: string;
    routeCode?: string;
    routeName: string;
    description?: string | null;
    status?: RouteStatus;
    startLocationName?: string | null;
    endLocationName?: string | null;
    estimatedDistanceKm?: number | null;
    estimatedDurationHours?: number | null;
    scheduleFrequency?: string | null;
  }): DistributionRouteRecord {
    const wh = store.warehouses.find((w) => w.id === params.originWarehouseId);
    if (!wh) {
      throw new Error(`Origin warehouse '${params.originWarehouseId}' not found.`);
    }

    const code =
      params.routeCode ||
      store.allocateDocumentNumber(params.businessId, "RT", "2026");

    const record: DistributionRouteRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      originWarehouseId: params.originWarehouseId,
      routeCode: code,
      routeName: params.routeName,
      description: params.description || null,
      status: params.status || "ACTIVE",
      startLocationName: params.startLocationName || wh.name,
      endLocationName: params.endLocationName || null,
      estimatedDistanceKm: params.estimatedDistanceKm ? Number(params.estimatedDistanceKm) : null,
      estimatedDurationHours: params.estimatedDurationHours ? Number(params.estimatedDurationHours) : null,
      scheduleFrequency: params.scheduleFrequency || "DAILY",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.routes.push(record);
    return record;
  }

  public updateRoute(id: string, updates: Partial<DistributionRouteRecord>): DistributionRouteRecord {
    const route = this.getRoute(id);
    if (!route) throw new Error(`Route '${id}' not found.`);

    if (updates.routeName) route.routeName = updates.routeName;
    if (updates.status) route.status = updates.status;
    if (updates.description !== undefined) route.description = updates.description;
    if (updates.startLocationName !== undefined) route.startLocationName = updates.startLocationName;
    if (updates.endLocationName !== undefined) route.endLocationName = updates.endLocationName;
    if (updates.estimatedDistanceKm !== undefined) route.estimatedDistanceKm = updates.estimatedDistanceKm;
    if (updates.estimatedDurationHours !== undefined) route.estimatedDurationHours = updates.estimatedDurationHours;
    if (updates.scheduleFrequency !== undefined) route.scheduleFrequency = updates.scheduleFrequency;
    route.updatedAt = new Date();

    return route;
  }

  public deleteRoute(id: string): void {
    const idx = this.routes.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Route '${id}' not found.`);

    const hasOrders = this.salesOrders.some((o) => o.routeId === id);
    if (hasOrders) {
      throw new Error(`Cannot delete route '${id}' because sales orders are attached to it.`);
    }

    this.routeStops = this.routeStops.filter((s) => s.routeId !== id);
    this.routeAssignments = this.routeAssignments.filter((a) => a.routeId !== id);
    this.routes.splice(idx, 1);
  }

  // Route Stops
  public listRouteStops(routeId: string): RouteStopRecord[] {
    return this.routeStops
      .filter((s) => s.routeId === routeId)
      .sort((a, b) => a.stopSequence - b.stopSequence);
  }

  public addRouteStop(params: {
    routeId: string;
    customerId: string;
    stopSequence?: number;
    status?: RouteStopStatus;
    estimatedDropDurationMinutes?: number;
    deliveryLatitude?: number | null;
    deliveryLongitude?: number | null;
    geofenceRadiusMeters?: number;
    specialDeliveryInstructions?: string | null;
    contactPerson?: string | null;
    contactPhone?: string | null;
  }): RouteStopRecord {
    const route = this.getRoute(params.routeId);
    if (!route) throw new Error(`Route '${params.routeId}' not found.`);

    const customer = store.customers.find((c) => c.id === params.customerId);
    if (!customer) throw new Error(`Customer '${params.customerId}' not found.`);

    const existingStops = this.routeStops.filter((s) => s.routeId === params.routeId);
    const seq = params.stopSequence ?? existingStops.length + 1;

    const stop: RouteStopRecord = {
      id: crypto.randomUUID(),
      routeId: params.routeId,
      customerId: params.customerId,
      stopSequence: seq,
      status: params.status || "ACTIVE",
      estimatedDropDurationMinutes: params.estimatedDropDurationMinutes ?? 20,
      deliveryLatitude: params.deliveryLatitude !== undefined ? params.deliveryLatitude : null,
      deliveryLongitude: params.deliveryLongitude !== undefined ? params.deliveryLongitude : null,
      geofenceRadiusMeters: params.geofenceRadiusMeters ?? 100,
      specialDeliveryInstructions: params.specialDeliveryInstructions || null,
      contactPerson: params.contactPerson || customer.name,
      contactPhone: params.contactPhone || customer.phone,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.routeStops.push(stop);
    return stop;
  }

  public updateRouteStop(id: string, updates: Partial<RouteStopRecord>): RouteStopRecord {
    const stop = this.routeStops.find((s) => s.id === id);
    if (!stop) throw new Error(`Route stop '${id}' not found.`);

    if (updates.stopSequence !== undefined) stop.stopSequence = updates.stopSequence;
    if (updates.status) stop.status = updates.status;
    if (updates.estimatedDropDurationMinutes !== undefined) {
      stop.estimatedDropDurationMinutes = updates.estimatedDropDurationMinutes;
    }
    if (updates.deliveryLatitude !== undefined) stop.deliveryLatitude = updates.deliveryLatitude;
    if (updates.deliveryLongitude !== undefined) stop.deliveryLongitude = updates.deliveryLongitude;
    if (updates.geofenceRadiusMeters !== undefined) stop.geofenceRadiusMeters = updates.geofenceRadiusMeters;
    if (updates.specialDeliveryInstructions !== undefined) {
      stop.specialDeliveryInstructions = updates.specialDeliveryInstructions;
    }
    if (updates.contactPerson !== undefined) stop.contactPerson = updates.contactPerson;
    if (updates.contactPhone !== undefined) stop.contactPhone = updates.contactPhone;
    stop.updatedAt = new Date();

    return stop;
  }

  public deleteRouteStop(id: string): void {
    const idx = this.routeStops.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error(`Route stop '${id}' not found.`);
    this.routeStops.splice(idx, 1);
  }

  // ============================================================================
  // 3. ROUTE ASSIGNMENTS (CRUD)
  // ============================================================================

  public listRouteAssignments(filter: {
    organizationId?: string;
    businessId?: string;
    routeId?: string;
    isActive?: boolean;
  }): RouteAssignmentRecord[] {
    return this.routeAssignments.filter((a) => {
      if (filter.organizationId && a.organizationId !== filter.organizationId) return false;
      if (filter.businessId && a.businessId !== filter.businessId) return false;
      if (filter.routeId && a.routeId !== filter.routeId) return false;
      if (filter.isActive !== undefined && a.isActive !== filter.isActive) return false;
      return true;
    });
  }

  public createRouteAssignment(params: {
    organizationId: string;
    businessId: string;
    routeId: string;
    driverName: string;
    driverPhone?: string | null;
    vehiclePlateNumber: string;
    assignedStaffUserId?: string | null;
    effectiveDate?: Date;
    endDate?: Date | null;
    isActive?: boolean;
    notes?: string | null;
  }): RouteAssignmentRecord {
    const route = this.getRoute(params.routeId);
    if (!route) throw new Error(`Route '${params.routeId}' not found.`);

    if (!params.driverName || !params.vehiclePlateNumber) {
      throw new Error("Driver name and vehicle plate number are required for route assignment.");
    }

    const assignment: RouteAssignmentRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      routeId: params.routeId,
      driverName: params.driverName,
      driverPhone: params.driverPhone || null,
      vehiclePlateNumber: params.vehiclePlateNumber,
      assignedStaffUserId: params.assignedStaffUserId || null,
      effectiveDate: params.effectiveDate || new Date(),
      endDate: params.endDate || null,
      isActive: params.isActive !== undefined ? params.isActive : true,
      notes: params.notes || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.routeAssignments.push(assignment);
    return assignment;
  }

  public updateRouteAssignment(id: string, updates: Partial<RouteAssignmentRecord>): RouteAssignmentRecord {
    const assignment = this.routeAssignments.find((a) => a.id === id);
    if (!assignment) throw new Error(`Route assignment '${id}' not found.`);

    if (updates.driverName) assignment.driverName = updates.driverName;
    if (updates.driverPhone !== undefined) assignment.driverPhone = updates.driverPhone;
    if (updates.vehiclePlateNumber) assignment.vehiclePlateNumber = updates.vehiclePlateNumber;
    if (updates.assignedStaffUserId !== undefined) assignment.assignedStaffUserId = updates.assignedStaffUserId;
    if (updates.effectiveDate) assignment.effectiveDate = updates.effectiveDate;
    if (updates.endDate !== undefined) assignment.endDate = updates.endDate;
    if (updates.isActive !== undefined) assignment.isActive = updates.isActive;
    if (updates.notes !== undefined) assignment.notes = updates.notes;
    assignment.updatedAt = new Date();

    return assignment;
  }

  public deleteRouteAssignment(id: string): void {
    const idx = this.routeAssignments.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error(`Route assignment '${id}' not found.`);
    this.routeAssignments.splice(idx, 1);
  }

  // ============================================================================
  // 4. WHOLESALE SALES ORDERS & LIFECYCLE
  // Lifecycle: DRAFT → PENDING_APPROVAL → CREDIT_HOLD → CONFIRMED → PROCESSING → PARTIALLY_DELIVERED → DELIVERED
  // ============================================================================

  public listOrders(filter: {
    organizationId?: string;
    businessId?: string;
    branchId?: string;
    warehouseId?: string;
    customerId?: string;
    distributorId?: string;
    routeId?: string;
    status?: SalesOrderStatus;
  }): WholesaleSalesOrderRecord[] {
    return this.salesOrders.filter((o) => {
      if (filter.organizationId && o.organizationId !== filter.organizationId) return false;
      if (filter.businessId && o.businessId !== filter.businessId) return false;
      if (filter.branchId && o.branchId !== filter.branchId) return false;
      if (filter.warehouseId && o.warehouseId !== filter.warehouseId) return false;
      if (filter.customerId && o.customerId !== filter.customerId) return false;
      if (filter.distributorId && o.distributorId !== filter.distributorId) return false;
      if (filter.routeId && o.routeId !== filter.routeId) return false;
      if (filter.status && o.status !== filter.status) return false;
      return true;
    });
  }

  public getOrder(id: string): WholesaleSalesOrderRecord | undefined {
    const order = this.salesOrders.find((o) => o.id === id);
    if (!order) return undefined;
    const items = this.orderItems.filter((it) => it.salesOrderId === order.id);
    order.items = items;
    return order;
  }

  public createOrder(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    customerId: string;
    distributorId?: string | null;
    routeId?: string | null;
    expectedDeliveryDate?: Date | null;
    currency?: string;
    notes?: string | null;
    overrideCreditLimit?: boolean;
    overrideReason?: string | null;
    createdBy?: string | null;
    items: Array<{
      productId: string;
      variantId?: string | null;
      unitId?: string;
      orderedQuantity: number;
      unitPrice?: number;
      discountAmount?: number;
    }>;
  }): WholesaleSalesOrderRecord {
    const customer = store.customers.find((c) => c.id === params.customerId);
    if (!customer) {
      throw new Error(`Customer '${params.customerId}' not found in V2 Customer Master.`);
    }

    if (!params.items || params.items.length === 0) {
      throw new Error("Wholesale order must contain at least one product line item.");
    }

    const orderId = crypto.randomUUID();
    const orderNumber = store.allocateDocumentNumber(params.businessId, "WSO", "2026");

    let subtotal = 0;
    let totalDiscount = 0;
    let totalWeight = 0;
    const createdItems: WholesaleOrderItemRecord[] = [];

    for (const line of params.items) {
      if (line.orderedQuantity <= 0) {
        throw new Error("Ordered quantity must be greater than zero.");
      }

      const product = store.products.find((p) => p.id === line.productId);
      if (!product) {
        throw new Error(`Product '${line.productId}' not found in catalog.`);
      }

      const price = line.unitPrice !== undefined ? line.unitPrice : product.standardPrice;
      if (price < 0) throw new Error("Unit price cannot be negative.");

      const discount = Number(line.discountAmount ?? 0);
      const gross = Number((line.orderedQuantity * price).toFixed(4));
      const netLine = Number((gross - discount).toFixed(4));

      subtotal += gross;
      totalDiscount += discount;

      // Calculate weight estimate (if unit is KG or has weight)
      const unit = store.productUnits.find((u) => u.id === (line.unitId || product.primaryUnitId));
      let lineWeight = line.orderedQuantity;
      if (unit && unit.symbol.toLowerCase() !== "kg") {
        lineWeight = line.orderedQuantity; // default kg estimation
      }
      totalWeight += lineWeight;

      const itemRecord: WholesaleOrderItemRecord = {
        id: crypto.randomUUID(),
        salesOrderId: orderId,
        productId: product.id,
        variantId: line.variantId || null,
        unitId: line.unitId || product.primaryUnitId,
        orderedQuantity: line.orderedQuantity,
        deliveredQuantity: 0,
        unitPrice: price,
        unitCostEstimate: product.standardCost,
        discountAmount: discount,
        lineTotal: netLine,
      };

      createdItems.push(itemRecord);
    }

    const totalAmount = Number((subtotal - totalDiscount).toFixed(4));

    // Calculate distributor commission if linked
    let commission = 0;
    if (params.distributorId) {
      const dist = this.getDistributor(params.distributorId);
      if (dist && dist.status === "ACTIVE") {
        if (dist.commissionType === "PERCENTAGE") {
          commission = Number(((totalAmount * dist.commissionRate) / 100).toFixed(4));
        } else if (dist.commissionType === "FIXED_PER_UNIT") {
          commission = Number((totalWeight * dist.commissionRate).toFixed(4));
        }
      }
    }

    const order: WholesaleSalesOrderRecord = {
      id: orderId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      orderNumber,
      customerId: params.customerId,
      distributorId: params.distributorId || null,
      routeId: params.routeId || null,
      status: "DRAFT",
      orderDate: new Date(),
      expectedDeliveryDate: params.expectedDeliveryDate || null,
      currency: params.currency || "BDT",
      subtotalAmount: subtotal,
      discountAmount: totalDiscount,
      taxAmount: 0,
      totalAmount,
      totalWeightKg: totalWeight,
      creditLimitChecked: false,
      creditHoldReason: null,
      overrideCreditLimit: Boolean(params.overrideCreditLimit),
      overrideReason: params.overrideReason || null,
      commissionAmount: commission,
      generatedInvoiceId: null,
      commissionJournalEntryId: null,
      notes: params.notes || null,
      createdBy: params.createdBy || store.user.displayName,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: createdItems,
    };

    this.salesOrders.push(order);
    this.orderItems.push(...createdItems);

    store.recordAuditLog({
      action: "WHOLESALE_ORDER_CREATED",
      entityType: "WHOLESALE_ORDER",
      entityId: order.id,
      reason: `Created wholesale order ${order.orderNumber} for customer ${customer.name} (Amount: ৳${order.totalAmount})`,
      organizationId: order.organizationId,
      businessId: order.businessId,
      actorId: store.user.id,
    });

    return order;
  }

  /**
   * Confirm Wholesale Order:
   * Performs V2/V3 Credit Limit check.
   * If customer outstanding balance + order amount > customer.creditLimit, moves to CREDIT_HOLD.
   * If approved/within limit, status becomes CONFIRMED.
   * IDEMPOTENT: If already CONFIRMED, returns existing order.
   */
  public confirmOrder(orderId: string, actorId: string, actorName: string): WholesaleSalesOrderRecord {
    const order = this.getOrder(orderId);
    if (!order) throw new Error(`Wholesale order '${orderId}' not found.`);

    // Idempotency: If already CONFIRMED or PROCESSING, return cleanly
    if (order.status === "CONFIRMED" || order.status === "PROCESSING") {
      return order;
    }

    if (order.status === "DELIVERED" || order.status === "CANCELLED") {
      throw new Error(`Cannot confirm order in '${order.status}' status.`);
    }

    const customer = store.customers.find((c) => c.id === order.customerId);
    if (!customer) throw new Error(`Customer '${order.customerId}' not found.`);

    const outstandingBalance = store.getCustomerOutstandingBalance(customer.id);
    const projectedTotal = outstandingBalance + order.totalAmount;
    order.creditLimitChecked = true;

    // Check Credit Limit (unless override granted)
    if (projectedTotal > customer.creditLimit && !order.overrideCreditLimit) {
      order.status = "CREDIT_HOLD";
      order.creditHoldReason = `Credit limit of ৳${customer.creditLimit.toFixed(2)} exceeded. Current outstanding: ৳${outstandingBalance.toFixed(2)}, Order: ৳${order.totalAmount.toFixed(2)}, Projected: ৳${projectedTotal.toFixed(2)}. Requires Maker-Checker approval override.`;
      order.updatedAt = new Date();

      store.recordAuditLog({
        action: "WHOLESALE_ORDER_CREDIT_HOLD",
        entityType: "WHOLESALE_ORDER",
        entityId: order.id,
        reason: order.creditHoldReason,
        organizationId: order.organizationId,
        businessId: order.businessId,
        actorId,
      });

      return order;
    }

    // Passed credit check
    order.status = "CONFIRMED";
    order.creditHoldReason = null;
    order.updatedAt = new Date();

    store.recordAuditLog({
      action: "WHOLESALE_ORDER_CONFIRMED",
      entityType: "WHOLESALE_ORDER",
      entityId: order.id,
      reason: `Order ${order.orderNumber} confirmed by ${actorName}. Credit check passed.`,
      organizationId: order.organizationId,
      businessId: order.businessId,
      actorId,
    });

    return order;
  }

  /**
   * Approve Credit Hold Order (Maker-Checker Override)
   */
  public approveOrderOverride(params: {
    orderId: string;
    overrideReason: string;
    actorId: string;
    actorName: string;
  }): WholesaleSalesOrderRecord {
    const order = this.getOrder(params.orderId);
    if (!order) throw new Error(`Wholesale order '${params.orderId}' not found.`);

    if (order.status === "CONFIRMED" || order.status === "PROCESSING") {
      return order; // idempotent
    }

    if (order.status !== "CREDIT_HOLD" && order.status !== "PENDING_APPROVAL" && order.status !== "DRAFT") {
      throw new Error(`Order ${order.orderNumber} cannot be approved in state '${order.status}'.`);
    }

    order.overrideCreditLimit = true;
    order.overrideReason = params.overrideReason;
    order.status = "CONFIRMED";
    order.creditHoldReason = null;
    order.updatedAt = new Date();

    store.recordAuditLog({
      action: "WHOLESALE_ORDER_OVERRIDE_APPROVED",
      entityType: "WHOLESALE_ORDER",
      entityId: order.id,
      reason: `Credit limit override approved by ${params.actorName}: ${params.overrideReason}`,
      organizationId: order.organizationId,
      businessId: order.businessId,
      actorId: params.actorId,
    });

    return order;
  }

  // ============================================================================
  // 5. DELIVERIES (Fulfillment, Dispatch, Items, Confirmation)
  // Integrations:
  // - Delivery Dispatch -> V4 stock_movement OUT (SALES_DISPATCH)
  // - Delivery Confirm -> V3 Sales Invoice (WHOLESALE, POSTED)
  // - Accounting -> DR 1100/1200 AR / CR 4000/4100 Wholesale Sales + DR 5000 COGS / CR 1300/1400 Inventory
  // - Commission Accrual -> DR 6200 Distributor Commission / CR 2050 Accrued Distributor Payable
  // ============================================================================

  public listDeliveries(filter: {
    organizationId?: string;
    businessId?: string;
    salesOrderId?: string;
    routeId?: string;
    status?: DeliveryStatus;
  }): DeliveryRecord[] {
    return this.deliveries.filter((d) => {
      if (filter.organizationId && d.organizationId !== filter.organizationId) return false;
      if (filter.businessId && d.businessId !== filter.businessId) return false;
      if (filter.salesOrderId && d.salesOrderId !== filter.salesOrderId) return false;
      if (filter.routeId && d.routeId !== filter.routeId) return false;
      if (filter.status && d.status !== filter.status) return false;
      return true;
    });
  }

  public getDelivery(id: string): DeliveryRecord | undefined {
    const delivery = this.deliveries.find((d) => d.id === id);
    if (!delivery) return undefined;
    const items = this.deliveryItems.filter((it) => it.deliveryId === delivery.id);
    delivery.items = items;
    return delivery;
  }

  public createDelivery(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    warehouseId: string;
    salesOrderId: string;
    routeId?: string | null;
    scheduledDate?: Date;
    driverName?: string | null;
    driverPhone?: string | null;
    vehiclePlateNumber?: string | null;
    createdBy?: string | null;
    items?: Array<{
      orderItemId: string;
      productId: string;
      dispatchedQuantity: number;
    }>;
  }): DeliveryRecord {
    const order = this.getOrder(params.salesOrderId);
    if (!order) throw new Error(`Sales order '${params.salesOrderId}' not found.`);

    if (order.status !== "CONFIRMED" && order.status !== "PROCESSING" && order.status !== "PARTIALLY_DELIVERED") {
      throw new Error(
        `Cannot create delivery for order ${order.orderNumber} because it is in '${order.status}' status. Order must be CONFIRMED first.`
      );
    }

    const deliveryId = crypto.randomUUID();
    const deliveryNumber = store.allocateDocumentNumber(params.businessId, "DEL", "2026");

    // Default driver and vehicle from route assignment if not provided
    let driverName = params.driverName || null;
    let driverPhone = params.driverPhone || null;
    let vehiclePlate = params.vehiclePlateNumber || null;

    if (!driverName && params.routeId) {
      const assignment = this.routeAssignments.find((a) => a.routeId === params.routeId && a.isActive);
      if (assignment) {
        driverName = assignment.driverName;
        driverPhone = assignment.driverPhone || null;
        vehiclePlate = assignment.vehiclePlateNumber;
      }
    }

    // Build delivery items from order lines if not explicitly passed
    const deliveryLineItems: DeliveryItemRecord[] = [];
    const sourceItems = params.items || order.items || [];

    for (const line of sourceItems) {
      const ordItem = this.orderItems.find((it) => it.id === (line as any).orderItemId || it.productId === line.productId);
      if (!ordItem) continue;

      const dispatchedQty = (line as any).dispatchedQuantity !== undefined ? (line as any).dispatchedQuantity : ordItem.orderedQuantity;

      deliveryLineItems.push({
        id: crypto.randomUUID(),
        deliveryId,
        orderItemId: ordItem.id,
        productId: ordItem.productId,
        dispatchedQuantity: dispatchedQty,
        deliveredQuantity: 0,
        returnedQuantity: 0,
        damagedQuantity: 0,
        returnReason: null,
      });
    }

    if (deliveryLineItems.length === 0) {
      throw new Error("Delivery manifest must contain at least one item.");
    }

    const delivery: DeliveryRecord = {
      id: deliveryId,
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      warehouseId: params.warehouseId,
      deliveryNumber,
      salesOrderId: params.salesOrderId,
      routeId: params.routeId || order.routeId || null,
      status: "PLANNED",
      scheduledDate: params.scheduledDate || new Date(),
      dispatchedAt: null,
      deliveredAt: null,
      driverName,
      driverPhone,
      vehiclePlateNumber: vehiclePlate,
      totalWeightKg: order.totalWeightKg,
      proofOfDeliveryRef: null,
      receiverName: null,
      receiverPhone: null,
      actualLatitude: null,
      actualLongitude: null,
      deliveryRemarks: null,
      stockMovementId: null,
      salesInvoiceId: null,
      createdBy: params.createdBy || store.user.displayName,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: deliveryLineItems,
    };

    this.deliveries.push(delivery);
    this.deliveryItems.push(...deliveryLineItems);

    order.status = "PROCESSING";
    order.updatedAt = new Date();

    return delivery;
  }

  /**
   * Dispatch Delivery:
   * - Deducts warehouse stock via V4 stock_movement OUT (SALES_DISPATCH)
   * - Sets delivery status to DISPATCHED
   * - IDEMPOTENT: If already DISPATCHED or DELIVERED, returns cleanly
   */
  public dispatchDelivery(params: {
    deliveryId: string;
    actorId: string;
    actorName: string;
  }): DeliveryRecord {
    const delivery = this.getDelivery(params.deliveryId);
    if (!delivery) throw new Error(`Delivery '${params.deliveryId}' not found.`);

    // Idempotency check
    if (delivery.status === "DISPATCHED" || delivery.status === "IN_TRANSIT" || delivery.status === "DELIVERED") {
      return delivery;
    }

    const items = this.deliveryItems.filter((it) => it.deliveryId === delivery.id);
    if (items.length === 0) {
      throw new Error("Cannot dispatch delivery with zero items.");
    }

    // Verify stock availability and deduct from V4 inventory
    const createdMovements: string[] = [];
    for (const item of items) {
      const stockBal = v4Manager.getStockBalance(delivery.warehouseId, item.productId);
      if (stockBal.quantityOnHand < item.dispatchedQuantity) {
        const prod = store.products.find((p) => p.id === item.productId);
        throw new Error(
          `INSUFFICIENT_STOCK: Available stock for "${prod?.name || item.productId}" is ${stockBal.quantityOnHand.toFixed(
            2
          )}, dispatch requires ${item.dispatchedQuantity.toFixed(2)}.`
        );
      }

      const { movement } = v4Manager.deductStock({
        organizationId: delivery.organizationId,
        businessId: delivery.businessId,
        branchId: delivery.branchId,
        warehouseId: delivery.warehouseId,
        productId: item.productId,
        quantity: item.dispatchedQuantity,
        movementType: "SALES_DISPATCH",
        sourceDocumentType: "DELIVERY",
        sourceDocumentId: delivery.id,
        sourceDocumentNumber: delivery.deliveryNumber,
        createdBy: params.actorId,
        notes: `Wholesale dispatch under delivery ${delivery.deliveryNumber}`,
      });

      createdMovements.push(movement.id);
    }

    delivery.status = "DISPATCHED";
    delivery.dispatchedAt = new Date();
    delivery.stockMovementId = createdMovements[0] || null;
    delivery.updatedAt = new Date();

    store.recordAuditLog({
      action: "DELIVERY_DISPATCHED",
      entityType: "DELIVERY",
      entityId: delivery.id,
      reason: `Dispatched delivery ${delivery.deliveryNumber} with ${items.length} items from warehouse. Stock deducted via V4.`,
      organizationId: delivery.organizationId,
      businessId: delivery.businessId,
      actorId: params.actorId,
    });

    return delivery;
  }

  /**
   * Record Actual Delivered / Returned / Damaged Items on a Delivery
   */
  public recordDeliveryItems(params: {
    deliveryId: string;
    items: Array<{
      deliveryItemId: string;
      deliveredQuantity: number;
      returnedQuantity?: number;
      damagedQuantity?: number;
      returnReason?: string | null;
    }>;
  }): DeliveryRecord {
    const delivery = this.getDelivery(params.deliveryId);
    if (!delivery) throw new Error(`Delivery '${params.deliveryId}' not found.`);

    for (const update of params.items) {
      const item = this.deliveryItems.find((it) => it.id === update.deliveryItemId && it.deliveryId === delivery.id);
      if (!item) continue;

      item.deliveredQuantity = Number(update.deliveredQuantity ?? 0);
      item.returnedQuantity = Number(update.returnedQuantity ?? 0);
      item.damagedQuantity = Number(update.damagedQuantity ?? 0);
      if (update.returnReason !== undefined) item.returnReason = update.returnReason;
    }

    delivery.updatedAt = new Date();
    return this.getDelivery(delivery.id)!;
  }

  /**
   * Confirm Delivery:
   * 1. Creates V3 Sales Invoice (WHOLESALE, POSTED)
   * 2. Double Entry: DR 1100/1200 AR / CR 4000/4100 Wholesale Sales + DR 5000 COGS / CR 1300/1400 Inventory
   * 3. Commission Accrual: DR 6200 Distributor Commission / CR 2050 Accrued Distributor Payable
   * 4. Updates order delivered quantities and status (DELIVERED / PARTIALLY_DELIVERED)
   * IDEMPOTENT: If already confirmed (DELIVERED), returns cleanly.
   */
  public confirmDelivery(params: {
    deliveryId: string;
    proofOfDeliveryRef?: string | null;
    receiverName?: string | null;
    receiverPhone?: string | null;
    actualLatitude?: number | null;
    actualLongitude?: number | null;
    deliveryRemarks?: string | null;
    actorId: string;
    actorName: string;
  }): { delivery: DeliveryRecord; invoice: SalesInvoiceRecord; commissionJournal?: JournalEntryRecord } {
    const delivery = this.getDelivery(params.deliveryId);
    if (!delivery) throw new Error(`Delivery '${params.deliveryId}' not found.`);

    const order = this.getOrder(delivery.salesOrderId);
    if (!order) throw new Error(`Sales order '${delivery.salesOrderId}' not found.`);

    // Idempotency: If already DELIVERED and invoice generated, return cleanly
    if (delivery.status === "DELIVERED" && delivery.salesInvoiceId) {
      const existingInvoice = store.salesInvoices.find((i) => i.id === delivery.salesInvoiceId)!;
      const existingCommJournal = order.commissionJournalEntryId
        ? store.journalEntries.find((j) => j.id === order.commissionJournalEntryId)
        : undefined;
      return { delivery, invoice: existingInvoice, commissionJournal: existingCommJournal };
    }

    const items = this.deliveryItems.filter((it) => it.deliveryId === delivery.id);
    if (items.length === 0) throw new Error("Delivery contains no items to confirm.");

    // Default delivered quantities to dispatched quantities if not specifically recorded
    for (const it of items) {
      if (it.deliveredQuantity === 0 && it.returnedQuantity === 0 && it.damagedQuantity === 0) {
        it.deliveredQuantity = it.dispatchedQuantity;
      }
    }

    // Build line items for V3 wholesale sales invoice
    const invoiceItems: Array<{
      productId: string;
      variantId?: string | null;
      unitId?: string;
      quantity: number;
      unitPrice: number;
    }> = [];

    let totalDeliveredKg = 0;
    let anyReturned = false;

    for (const it of items) {
      if (it.deliveredQuantity > 0) {
        const ordItem = this.orderItems.find((oi) => oi.id === it.orderItemId);
        invoiceItems.push({
          productId: it.productId,
          variantId: ordItem?.variantId || null,
          unitId: ordItem?.unitId,
          quantity: it.deliveredQuantity,
          unitPrice: ordItem?.unitPrice || 0,
        });
        totalDeliveredKg += it.deliveredQuantity;

        if (ordItem) {
          ordItem.deliveredQuantity += it.deliveredQuantity;
        }
      }

      if (it.returnedQuantity > 0 || it.damagedQuantity > 0) {
        anyReturned = true;
      }
    }

    if (invoiceItems.length === 0) {
      throw new Error("Cannot confirm delivery: zero items were delivered to recipient.");
    }

    // 1. Create and Post V3 Sales Invoice (WHOLESALE)
    const invoice = store.createSalesInvoice({
      organizationId: delivery.organizationId,
      businessId: delivery.businessId,
      branchId: delivery.branchId,
      warehouseId: delivery.warehouseId,
      invoiceType: "WHOLESALE",
      customerId: order.customerId,
      invoiceDate: new Date(),
      currency: order.currency,
      notes: `Wholesale delivery invoice for Order ${order.orderNumber} / Delivery ${delivery.deliveryNumber}`,
      items: invoiceItems,
      autoPost: true, // Posts GL revenue & perpetual COGS
      overrideCreditLimit: order.overrideCreditLimit,
      actorId: params.actorId,
      actorName: params.actorName,
    });

    delivery.salesInvoiceId = invoice.id;
    delivery.status = anyReturned ? "PARTIALLY_DELIVERED" : "DELIVERED";
    delivery.deliveredAt = new Date();
    delivery.proofOfDeliveryRef = params.proofOfDeliveryRef || null;
    delivery.receiverName = params.receiverName || null;
    delivery.receiverPhone = params.receiverPhone || null;
    delivery.actualLatitude = params.actualLatitude !== undefined ? params.actualLatitude : null;
    delivery.actualLongitude = params.actualLongitude !== undefined ? params.actualLongitude : null;
    delivery.deliveryRemarks = params.deliveryRemarks || null;
    delivery.updatedAt = new Date();

    order.generatedInvoiceId = invoice.id;

    // Check if entire order is delivered
    const allDelivered = (order.items || []).every((oi) => oi.deliveredQuantity >= oi.orderedQuantity);
    order.status = allDelivered ? "DELIVERED" : "PARTIALLY_DELIVERED";
    order.updatedAt = new Date();

    // 2. Commission Accrual Journal (DR 6200 Commission Expense / CR 2050 Accrued Distributor Payable)
    let commissionJournal: JournalEntryRecord | undefined;
    if (order.distributorId && order.commissionAmount > 0 && !order.commissionJournalEntryId) {
      const activePeriod = store.accountingPeriods.find(
        (p) => p.businessId === order.businessId && p.status === "open"
      );
      const periodId = activePeriod ? activePeriod.id : invoice.periodId;

      const commissionExpenseAcc = store.resolveAccount(order.businessId, null, "6200");
      const commissionPayableAcc = store.resolveAccount(order.businessId, null, "2050");

      commissionJournal = store.postJournalEntry({
        organizationId: order.organizationId,
        businessId: order.businessId,
        branchId: order.branchId,
        entryDate: new Date(),
        periodId,
        description: `Accrue distributor commission for wholesale order ${order.orderNumber} (Invoice ${invoice.invoiceNumber})`,
        currency: order.currency,
        lines: [
          {
            accountId: commissionExpenseAcc.id,
            debit: order.commissionAmount,
            credit: 0,
            description: `Distributor commission expense for ${order.orderNumber}`,
          },
          {
            accountId: commissionPayableAcc.id,
            debit: 0,
            credit: order.commissionAmount,
            description: `Accrued distributor payable for ${order.orderNumber}`,
          },
        ],
        actorId: params.actorId,
        actorName: params.actorName,
      });

      order.commissionJournalEntryId = commissionJournal.id;
    }

    store.recordAuditLog({
      action: "DELIVERY_CONFIRMED",
      entityType: "DELIVERY",
      entityId: delivery.id,
      reason: `Confirmed delivery ${delivery.deliveryNumber}. Generated Wholesale Invoice ${invoice.invoiceNumber} (Amount: ৳${invoice.totalAmount}).`,
      organizationId: delivery.organizationId,
      businessId: delivery.businessId,
      actorId: params.actorId,
    });

    return { delivery, invoice, commissionJournal };
  }

  // ============================================================================
  // 6. COLLECTIONS (Payment Recording against Invoice)
  // Integrations:
  // - V3 sales_receipts
  // - GL Double Entry: DR Bank/Cash / CR 1100/1200 AR
  // - Updates customer outstanding balance and credit limit headroom
  // ============================================================================

  public listCollections(filter: {
    organizationId?: string;
    businessId?: string;
    customerId?: string;
    salesInvoiceId?: string;
    deliveryId?: string;
    status?: CollectionStatus;
  }): DeliveryCollectionRecord[] {
    return this.deliveryCollections.filter((c) => {
      if (filter.organizationId && c.organizationId !== filter.organizationId) return false;
      if (filter.businessId && c.businessId !== filter.businessId) return false;
      if (filter.customerId && c.customerId !== filter.customerId) return false;
      if (filter.salesInvoiceId && c.salesInvoiceId !== filter.salesInvoiceId) return false;
      if (filter.deliveryId && c.deliveryId !== filter.deliveryId) return false;
      if (filter.status && c.status !== filter.status) return false;
      return true;
    });
  }

  public recordCollection(params: {
    organizationId: string;
    businessId: string;
    branchId: string;
    salesInvoiceId: string;
    deliveryId?: string | null;
    paymentMethod: PaymentMethod;
    amount: number;
    destinationAccountId?: string | null;
    referenceNumber?: string | null;
    chequeNumber?: string | null;
    chequeDate?: Date | null;
    collectionDate?: Date;
    collectedBy?: string | null;
    notes?: string | null;
    actorId: string;
    actorName: string;
  }): DeliveryCollectionRecord {
    const invoice = store.salesInvoices.find((i) => i.id === params.salesInvoiceId);
    if (!invoice) throw new Error(`Sales invoice '${params.salesInvoiceId}' not found.`);

    if (invoice.status !== "POSTED") {
      throw new Error(`Collections can only be recorded against POSTED invoices (current: ${invoice.status}).`);
    }

    if (params.amount <= 0) {
      throw new Error("Collection amount must be strictly greater than zero.");
    }

    if (params.amount > invoice.balanceAmount + 0.0001) {
      throw new Error(
        `Collection amount (৳${params.amount.toFixed(2)}) exceeds invoice outstanding balance (৳${invoice.balanceAmount.toFixed(2)}).`
      );
    }

    const defaultBank = store.accounts.find((a) => a.code === "1120" && a.businessId === params.businessId);
    const defaultCash = store.accounts.find((a) => a.code === "1110" && a.businessId === params.businessId);
    const destinationAcc = params.destinationAccountId
      ? store.resolveAccount(params.businessId, params.destinationAccountId, "1120")
      : params.paymentMethod === "CASH"
      ? defaultCash || store.resolveAccount(params.businessId, null, "1110")
      : defaultBank || store.resolveAccount(params.businessId, null, "1120");

    // Check collection status: CHEQUE starts as PENDING until cleared, others CLEARED immediately
    const initialStatus: CollectionStatus = params.paymentMethod === "CHEQUE" ? "PENDING" : "CLEARED";

    // Post V3 Sales Receipt & Double Entry Journal if CLEARED
    let journalEntryId: string | null = null;
    if (initialStatus === "CLEARED") {
      const receipt = store.createSalesReceipt({
        organizationId: params.organizationId,
        businessId: params.businessId,
        branchId: params.branchId,
        salesInvoiceId: invoice.id,
        paymentMethod: params.paymentMethod === "CHEQUE" ? "BANK_TRANSFER" : (params.paymentMethod as any),
        destinationAccountId: destinationAcc.id,
        amount: params.amount,
        referenceNumber: params.referenceNumber || params.chequeNumber || undefined,
        actorId: params.actorId,
        actorName: params.actorName,
      });
      journalEntryId = receipt.journalEntryId || null;
    }

    const collectionNumber = store.allocateDocumentNumber(params.businessId, "COL", "2026");

    const collection: DeliveryCollectionRecord = {
      id: crypto.randomUUID(),
      organizationId: params.organizationId,
      businessId: params.businessId,
      branchId: params.branchId,
      collectionNumber,
      deliveryId: params.deliveryId || null,
      salesOrderId: invoice.metadata?.salesOrderId || null,
      salesInvoiceId: invoice.id,
      customerId: invoice.customerId || "",
      status: initialStatus,
      paymentMethod: params.paymentMethod,
      amount: params.amount,
      destinationAccountId: destinationAcc.id,
      referenceNumber: params.referenceNumber || null,
      chequeNumber: params.chequeNumber || null,
      chequeDate: params.chequeDate || null,
      collectionDate: params.collectionDate || new Date(),
      journalEntryId,
      collectedBy: params.collectedBy || params.actorName,
      notes: params.notes || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.deliveryCollections.push(collection);

    store.recordAuditLog({
      action: "DELIVERY_COLLECTION_RECORDED",
      entityType: "DELIVERY_COLLECTION",
      entityId: collection.id,
      reason: `Recorded collection of ৳${collection.amount} via ${collection.paymentMethod} for Invoice ${invoice.invoiceNumber}. New open balance: ৳${invoice.balanceAmount}`,
      organizationId: collection.organizationId,
      businessId: collection.businessId,
      actorId: params.actorId,
    });

    return collection;
  }

  // ============================================================================
  // 7. RECEIVABLES & AGING REPORT
  // ============================================================================

  public getReceivablesAging(businessId: string) {
    const now = Date.now();
    const invoices = store.salesInvoices.filter(
      (inv) => inv.businessId === businessId && inv.status === "POSTED" && inv.balanceAmount > 0
    );

    let totalOutstanding = 0;
    let current_0_30 = 0;
    let overdue_31_60 = 0;
    let overdue_61_90 = 0;
    let overdue_90_plus = 0;

    const customerSummaryMap = new Map<
      string,
      {
        customerId: string;
        customerName: string;
        creditLimit: number;
        totalOutstanding: number;
        current: number;
        bucket31_60: number;
        bucket61_90: number;
        bucket90Plus: number;
        oldestInvoiceDays: number;
      }
    >();

    for (const inv of invoices) {
      const cust = store.customers.find((c) => c.id === inv.customerId);
      const custId = inv.customerId || "UNKNOWN";
      const custName = cust?.name || "Cash Customer";
      const creditLimit = cust?.creditLimit || 0;

      const dueTime = inv.dueDate ? new Date(inv.dueDate).getTime() : new Date(inv.invoiceDate).getTime();
      const diffDays = Math.floor((now - dueTime) / (1000 * 60 * 60 * 24));
      const daysOverdue = Math.max(0, diffDays);

      totalOutstanding += inv.balanceAmount;

      let isCurrent = daysOverdue <= 30;
      let is31_60 = daysOverdue > 30 && daysOverdue <= 60;
      let is61_90 = daysOverdue > 60 && daysOverdue <= 90;
      let is90Plus = daysOverdue > 90;

      if (isCurrent) current_0_30 += inv.balanceAmount;
      else if (is31_60) overdue_31_60 += inv.balanceAmount;
      else if (is61_90) overdue_61_90 += inv.balanceAmount;
      else if (is90Plus) overdue_90_plus += inv.balanceAmount;

      let summary = customerSummaryMap.get(custId);
      if (!summary) {
        summary = {
          customerId: custId,
          customerName: custName,
          creditLimit,
          totalOutstanding: 0,
          current: 0,
          bucket31_60: 0,
          bucket61_90: 0,
          bucket90Plus: 0,
          oldestInvoiceDays: 0,
        };
        customerSummaryMap.set(custId, summary);
      }

      summary.totalOutstanding += inv.balanceAmount;
      if (isCurrent) summary.current += inv.balanceAmount;
      if (is31_60) summary.bucket31_60 += inv.balanceAmount;
      if (is61_90) summary.bucket61_90 += inv.balanceAmount;
      if (is90Plus) summary.bucket90Plus += inv.balanceAmount;
      if (daysOverdue > summary.oldestInvoiceDays) {
        summary.oldestInvoiceDays = daysOverdue;
      }
    }

    return {
      businessId,
      totalOutstanding: Number(totalOutstanding.toFixed(2)),
      agingBuckets: {
        current_0_30: Number(current_0_30.toFixed(2)),
        overdue_31_60: Number(overdue_31_60.toFixed(2)),
        overdue_61_90: Number(overdue_61_90.toFixed(2)),
        overdue_90_plus: Number(overdue_90_plus.toFixed(2)),
      },
      customers: Array.from(customerSummaryMap.values()),
    };
  }

  // ============================================================================
  // 8. REPORTS: ROUTE PERFORMANCE & DISTRIBUTOR SALES
  // ============================================================================

  public getRoutePerformanceReport(businessId: string) {
    const routes = this.routes.filter((r) => r.businessId === businessId);
    return routes.map((route) => {
      const routeDeliveries = this.deliveries.filter((d) => d.routeId === route.id);
      const stops = this.routeStops.filter((s) => s.routeId === route.id);
      const assignments = this.routeAssignments.filter((a) => a.routeId === route.id && a.isActive);

      const totalDeliveredOrders = routeDeliveries.filter((d) => d.status === "DELIVERED").length;
      const totalVolumeDispatchedKg = routeDeliveries.reduce((acc, d) => acc + (d.totalWeightKg || 0), 0);

      // Revenue generated across deliveries on this route
      const deliveryInvoiceIds = routeDeliveries.map((d) => d.salesInvoiceId).filter(Boolean);
      const totalRevenue = store.salesInvoices
        .filter((inv) => deliveryInvoiceIds.includes(inv.id))
        .reduce((acc, inv) => acc + inv.totalAmount, 0);

      const onTimeRate =
        routeDeliveries.length > 0
          ? Number(((totalDeliveredOrders / routeDeliveries.length) * 100).toFixed(1))
          : 100;

      return {
        routeId: route.id,
        routeCode: route.routeCode,
        routeName: route.routeName,
        status: route.status,
        totalStops: stops.length,
        activeDriver: assignments[0]?.driverName || "Unassigned",
        vehiclePlate: assignments[0]?.vehiclePlateNumber || "N/A",
        totalTrips: routeDeliveries.length,
        completedDeliveries: totalDeliveredOrders,
        successRatePercent: onTimeRate,
        totalVolumeDispatchedKg: Number(totalVolumeDispatchedKg.toFixed(2)),
        totalRevenueGenerated: Number(totalRevenue.toFixed(2)),
      };
    });
  }

  public getDistributorSalesReport(businessId: string) {
    const distributors = this.distributors.filter((d) => d.businessId === businessId);

    return distributors.map((dist) => {
      const orders = this.salesOrders.filter((o) => o.distributorId === dist.id);
      const completedOrders = orders.filter((o) => o.status === "DELIVERED");

      const totalOrderedAmount = orders.reduce((acc, o) => acc + o.totalAmount, 0);
      const totalFulfilledAmount = completedOrders.reduce((acc, o) => acc + o.totalAmount, 0);
      const totalCommissionAccrued = completedOrders.reduce((acc, o) => acc + (o.commissionAmount || 0), 0);
      const totalWeightDeliveredKg = completedOrders.reduce((acc, o) => acc + (o.totalWeightKg || 0), 0);

      return {
        distributorId: dist.id,
        distributorCode: dist.distributorCode,
        distributorName: dist.distributorName,
        territoryZone: dist.territoryZone,
        status: dist.status,
        commissionType: dist.commissionType,
        commissionRate: dist.commissionRate,
        totalOrdersCount: orders.length,
        deliveredOrdersCount: completedOrders.length,
        totalOrderedAmount: Number(totalOrderedAmount.toFixed(2)),
        totalFulfilledAmount: Number(totalFulfilledAmount.toFixed(2)),
        totalCommissionAccrued: Number(totalCommissionAccrued.toFixed(2)),
        totalWeightDeliveredKg: Number(totalWeightDeliveredKg.toFixed(2)),
      };
    });
  }
}

export const distributionManager = new V8EnterpriseDistributionManager();
