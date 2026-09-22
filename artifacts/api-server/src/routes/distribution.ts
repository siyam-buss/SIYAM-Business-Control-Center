import { Router, Request, Response } from "express";
import { store } from "../data/store";
import { distributionManager } from "../data/distributionManager";
import {
  requireAuth,
  optionalAuth,
  enforceScope,
} from "../middlewares/authMiddleware";

const router = Router();

// ============================================================================
// 1. DISTRIBUTORS (CRUD)
// GET    /distributors
// POST   /distributors
// GET    /distributors/:id
// PUT    /distributors/:id
// DELETE /distributors/:id
// ============================================================================

router.get("/distributors", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const organizationId = (req.query.organizationId as string) || (req.userContext?.organizationId as string) || store.organizations[0].id;
    const status = req.query.status as any;
    const territoryZone = req.query.territoryZone as string;

    const data = distributionManager.listDistributors({
      businessId,
      organizationId,
      status,
      territoryZone,
    });

    res.json({ success: true, data, total: data.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/distributors", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const {
      customerId,
      distributorName,
      distributorCode,
      status,
      commissionType,
      commissionRate,
      territoryZone,
      assignedWarehouseId,
      contactPerson,
      contactPhone,
      contactEmail,
      contractStartDate,
      contractEndDate,
      notes,
    } = req.body;

    if (!customerId || !distributorName || !territoryZone) {
      res.status(400).json({
        error: "Missing required fields: customerId, distributorName, territoryZone",
      });
      return;
    }

    const businessId = req.body.businessId || req.userContext?.businessId || store.businesses[0].id;
    const organizationId = req.body.organizationId || req.userContext?.organizationId || store.organizations[0].id;

    const distributor = distributionManager.createDistributor({
      organizationId,
      businessId,
      customerId,
      distributorName,
      distributorCode,
      status,
      commissionType,
      commissionRate,
      territoryZone,
      assignedWarehouseId,
      contactPerson,
      contactPhone,
      contactEmail,
      contractStartDate: contractStartDate ? new Date(contractStartDate) : null,
      contractEndDate: contractEndDate ? new Date(contractEndDate) : null,
      notes,
    });

    res.status(201).json({ success: true, data: distributor, distributor });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get("/distributors/:id", optionalAuth, (req: Request, res: Response): void => {
  try {
    const dist = distributionManager.getDistributor(req.params.id);
    if (!dist) {
      res.status(404).json({ error: `Distributor '${req.params.id}' not found.` });
      return;
    }
    res.json({ success: true, data: dist, distributor: dist });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/distributors/:id", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const dist = distributionManager.updateDistributor(req.params.id, req.body);
    res.json({ success: true, data: dist, distributor: dist });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete("/distributors/:id", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    distributionManager.deleteDistributor(req.params.id);
    res.json({ success: true, message: `Distributor '${req.params.id}' deleted successfully.` });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================================================
// 2. DISTRIBUTION ROUTES & STOPS (CRUD)
// GET    /routes
// POST   /routes
// GET    /routes/:id
// PUT    /routes/:id
// DELETE /routes/:id
// GET    /routes/:id/stops
// POST   /routes/:id/stops
// PUT    /routes/:id/stops/:stopId
// DELETE /routes/:id/stops/:stopId
// ============================================================================

router.get("/routes", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const organizationId = (req.query.organizationId as string) || (req.userContext?.organizationId as string) || store.organizations[0].id;
    const originWarehouseId = req.query.originWarehouseId as string;
    const status = req.query.status as any;

    const data = distributionManager.listRoutes({
      businessId,
      organizationId,
      originWarehouseId,
      status,
    });

    res.json({ success: true, data, total: data.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/routes", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const {
      originWarehouseId,
      routeName,
      routeCode,
      description,
      status,
      startLocationName,
      endLocationName,
      estimatedDistanceKm,
      estimatedDurationHours,
      scheduleFrequency,
    } = req.body;

    if (!originWarehouseId || !routeName) {
      res.status(400).json({
        error: "Missing required fields: originWarehouseId, routeName",
      });
      return;
    }

    const businessId = req.body.businessId || req.userContext?.businessId || store.businesses[0].id;
    const organizationId = req.body.organizationId || req.userContext?.organizationId || store.organizations[0].id;

    const route = distributionManager.createRoute({
      organizationId,
      businessId,
      originWarehouseId,
      routeName,
      routeCode,
      description,
      status,
      startLocationName,
      endLocationName,
      estimatedDistanceKm,
      estimatedDurationHours,
      scheduleFrequency,
    });

    res.status(201).json({ success: true, data: route, route });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get("/routes/:id", optionalAuth, (req: Request, res: Response): void => {
  try {
    const route = distributionManager.getRoute(req.params.id);
    if (!route) {
      res.status(404).json({ error: `Route '${req.params.id}' not found.` });
      return;
    }
    const stops = distributionManager.listRouteStops(route.id);
    res.json({ success: true, data: { ...route, stops }, route: { ...route, stops } });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/routes/:id", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const route = distributionManager.updateRoute(req.params.id, req.body);
    res.json({ success: true, data: route, route });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete("/routes/:id", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    distributionManager.deleteRoute(req.params.id);
    res.json({ success: true, message: `Route '${req.params.id}' deleted successfully.` });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Route Stops Sub-resources
router.get("/routes/:id/stops", optionalAuth, (req: Request, res: Response): void => {
  try {
    const stops = distributionManager.listRouteStops(req.params.id);
    res.json({ success: true, data: stops, total: stops.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/routes/:id/stops", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const {
      customerId,
      stopSequence,
      status,
      estimatedDropDurationMinutes,
      deliveryLatitude,
      deliveryLongitude,
      geofenceRadiusMeters,
      specialDeliveryInstructions,
      contactPerson,
      contactPhone,
    } = req.body;

    if (!customerId) {
      res.status(400).json({ error: "Missing required field: customerId" });
      return;
    }

    const stop = distributionManager.addRouteStop({
      routeId: req.params.id,
      customerId,
      stopSequence,
      status,
      estimatedDropDurationMinutes,
      deliveryLatitude,
      deliveryLongitude,
      geofenceRadiusMeters,
      specialDeliveryInstructions,
      contactPerson,
      contactPhone,
    });

    res.status(201).json({ success: true, data: stop, stop });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put("/routes/:id/stops/:stopId", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const stop = distributionManager.updateRouteStop(req.params.stopId, req.body);
    res.json({ success: true, data: stop, stop });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete("/routes/:id/stops/:stopId", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    distributionManager.deleteRouteStop(req.params.stopId);
    res.json({ success: true, message: `Route stop '${req.params.stopId}' deleted successfully.` });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================================================
// 3. ROUTE ASSIGNMENTS (CRUD)
// GET    /route-assignments
// POST   /route-assignments
// PUT    /route-assignments/:id
// DELETE /route-assignments/:id
// ============================================================================

router.get("/route-assignments", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const organizationId = (req.query.organizationId as string) || (req.userContext?.organizationId as string) || store.organizations[0].id;
    const routeId = req.query.routeId as string;
    const isActive = req.query.isActive !== undefined ? req.query.isActive === "true" : undefined;

    const data = distributionManager.listRouteAssignments({
      businessId,
      organizationId,
      routeId,
      isActive,
    });

    res.json({ success: true, data, total: data.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/route-assignments", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const {
      routeId,
      driverName,
      driverPhone,
      vehiclePlateNumber,
      assignedStaffUserId,
      effectiveDate,
      endDate,
      isActive,
      notes,
    } = req.body;

    if (!routeId || !driverName || !vehiclePlateNumber) {
      res.status(400).json({
        error: "Missing required fields: routeId, driverName, vehiclePlateNumber",
      });
      return;
    }

    const businessId = req.body.businessId || req.userContext?.businessId || store.businesses[0].id;
    const organizationId = req.body.organizationId || req.userContext?.organizationId || store.organizations[0].id;

    const assignment = distributionManager.createRouteAssignment({
      organizationId,
      businessId,
      routeId,
      driverName,
      driverPhone,
      vehiclePlateNumber,
      assignedStaffUserId,
      effectiveDate: effectiveDate ? new Date(effectiveDate) : undefined,
      endDate: endDate ? new Date(endDate) : null,
      isActive,
      notes,
    });

    res.status(201).json({ success: true, data: assignment, assignment });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put("/route-assignments/:id", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const assignment = distributionManager.updateRouteAssignment(req.params.id, req.body);
    res.json({ success: true, data: assignment, assignment });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.delete("/route-assignments/:id", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    distributionManager.deleteRouteAssignment(req.params.id);
    res.json({ success: true, message: `Route assignment '${req.params.id}' deleted successfully.` });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================================================
// 4. WHOLESALE SALES ORDERS
// GET  /orders
// POST /orders
// GET  /orders/:id
// POST /orders/:id/confirm
// POST /orders/:id/approve
// ============================================================================

router.get("/orders", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const organizationId = (req.query.organizationId as string) || (req.userContext?.organizationId as string) || store.organizations[0].id;
    const branchId = req.query.branchId as string;
    const warehouseId = req.query.warehouseId as string;
    const customerId = req.query.customerId as string;
    const distributorId = req.query.distributorId as string;
    const routeId = req.query.routeId as string;
    const status = req.query.status as any;

    const data = distributionManager.listOrders({
      businessId,
      organizationId,
      branchId,
      warehouseId,
      customerId,
      distributorId,
      routeId,
      status,
    });

    res.json({ success: true, data, total: data.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/orders", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const {
      branchId,
      warehouseId,
      customerId,
      distributorId,
      routeId,
      expectedDeliveryDate,
      currency,
      notes,
      overrideCreditLimit,
      overrideReason,
      items,
    } = req.body;

    if (!customerId || !warehouseId || !items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({
        error: "Missing required fields: customerId, warehouseId, items (non-empty array)",
      });
      return;
    }

    const businessId = req.body.businessId || req.userContext?.businessId || store.businesses[0].id;
    const organizationId = req.body.organizationId || req.userContext?.organizationId || store.organizations[0].id;
    const effectiveBranchId = branchId || req.userContext?.branchId || store.branches[0].id;

    const order = distributionManager.createOrder({
      organizationId,
      businessId,
      branchId: effectiveBranchId,
      warehouseId,
      customerId,
      distributorId,
      routeId,
      expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : null,
      currency,
      notes,
      overrideCreditLimit,
      overrideReason,
      createdBy: req.userContext?.displayName || store.user.displayName,
      items,
    });

    res.status(201).json({ success: true, data: order, order });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.get("/orders/:id", optionalAuth, (req: Request, res: Response): void => {
  try {
    const order = distributionManager.getOrder(req.params.id);
    if (!order) {
      res.status(404).json({ error: `Wholesale order '${req.params.id}' not found.` });
      return;
    }
    res.json({ success: true, data: order, order });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/orders/:id/confirm", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const actorId = req.userContext?.id || store.user.id;
    const actorName = req.userContext?.displayName || store.user.displayName;

    const order = distributionManager.confirmOrder(req.params.id, actorId, actorName);
    res.json({ success: true, data: order, order });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/orders/:id/approve", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const { overrideReason } = req.body;
    if (!overrideReason) {
      res.status(400).json({ error: "Missing required field: overrideReason" });
      return;
    }

    const actorId = req.userContext?.id || store.user.id;
    const actorName = req.userContext?.displayName || store.user.displayName;

    const order = distributionManager.approveOrderOverride({
      orderId: req.params.id,
      overrideReason,
      actorId,
      actorName,
    });

    res.json({ success: true, data: order, order });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ============================================================================
// 5. DELIVERIES (Execution, Dispatch, Items, Confirmation)
// GET  /deliveries
// POST /deliveries
// GET  /deliveries/:id
// POST /deliveries/:id/dispatch
// PUT  /deliveries/:id/items
// POST /deliveries/:id/confirm
// ============================================================================

router.get("/deliveries", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const organizationId = (req.query.organizationId as string) || (req.userContext?.organizationId as string) || store.organizations[0].id;
    const salesOrderId = req.query.salesOrderId as string;
    const routeId = req.query.routeId as string;
    const status = req.query.status as any;

    const data = distributionManager.listDeliveries({
      businessId,
      organizationId,
      salesOrderId,
      routeId,
      status,
    });

    res.json({ success: true, data, total: data.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/deliveries", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const {
      salesOrderId,
      branchId,
      warehouseId,
      routeId,
      scheduledDate,
      driverName,
      driverPhone,
      vehiclePlateNumber,
      items,
    } = req.body;

    if (!salesOrderId) {
      res.status(400).json({ error: "Missing required field: salesOrderId" });
      return;
    }

    const order = distributionManager.getOrder(salesOrderId);
    if (!order) {
      res.status(404).json({ error: `Sales order '${salesOrderId}' not found.` });
      return;
    }

    const businessId = req.body.businessId || order.businessId;
    const organizationId = req.body.organizationId || order.organizationId;
    const effectiveBranchId = branchId || order.branchId;
    const effectiveWarehouseId = warehouseId || order.warehouseId;

    const delivery = distributionManager.createDelivery({
      organizationId,
      businessId,
      branchId: effectiveBranchId,
      warehouseId: effectiveWarehouseId,
      salesOrderId,
      routeId,
      scheduledDate: scheduledDate ? new Date(scheduledDate) : undefined,
      driverName,
      driverPhone,
      vehiclePlateNumber,
      createdBy: req.userContext?.displayName || store.user.displayName,
      items,
    });

    res.status(201).json({ success: true, data: delivery, delivery });
  } catch (error: any) {
    console.error("POST /deliveries ERROR:", error);
    res.status(400).json({ error: error.message });
  }
});

router.get("/deliveries/:id", optionalAuth, (req: Request, res: Response): void => {
  try {
    const delivery = distributionManager.getDelivery(req.params.id);
    if (!delivery) {
      res.status(404).json({ error: `Delivery '${req.params.id}' not found.` });
      return;
    }
    res.json({ success: true, data: delivery, delivery });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/deliveries/:id/dispatch", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const actorId = req.userContext?.id || store.user.id;
    const actorName = req.userContext?.displayName || store.user.displayName;

    const delivery = distributionManager.dispatchDelivery({
      deliveryId: req.params.id,
      actorId,
      actorName,
    });

    res.json({ success: true, data: delivery, delivery });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.put("/deliveries/:id/items", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const { items } = req.body;
    if (!items || !Array.isArray(items)) {
      res.status(400).json({ error: "Missing required field: items (array of delivery items)" });
      return;
    }

    const delivery = distributionManager.recordDeliveryItems({
      deliveryId: req.params.id,
      items,
    });

    res.json({ success: true, data: delivery, delivery });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

router.post("/deliveries/:id/confirm", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const {
      proofOfDeliveryRef,
      receiverName,
      receiverPhone,
      actualLatitude,
      actualLongitude,
      deliveryRemarks,
    } = req.body;

    const actorId = req.userContext?.id || store.user.id;
    const actorName = req.userContext?.displayName || store.user.displayName;

    const result = distributionManager.confirmDelivery({
      deliveryId: req.params.id,
      proofOfDeliveryRef,
      receiverName,
      receiverPhone,
      actualLatitude,
      actualLongitude,
      deliveryRemarks,
      actorId,
      actorName,
    });

    res.json({
      success: true,
      data: result.delivery,
      delivery: result.delivery,
      invoice: result.invoice,
      commissionJournal: result.commissionJournal,
    });
  } catch (error: any) {
    console.error("POST /deliveries/:id/confirm ERROR:", error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================================================
// 6. COLLECTIONS (Payment Recording against Invoice)
// GET  /collections
// POST /collections
// ============================================================================

router.get("/collections", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const organizationId = (req.query.organizationId as string) || (req.userContext?.organizationId as string) || store.organizations[0].id;
    const customerId = req.query.customerId as string;
    const salesInvoiceId = req.query.salesInvoiceId as string;
    const deliveryId = req.query.deliveryId as string;
    const status = req.query.status as any;

    const data = distributionManager.listCollections({
      businessId,
      organizationId,
      customerId,
      salesInvoiceId,
      deliveryId,
      status,
    });

    res.json({ success: true, data, total: data.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/collections", requireAuth, enforceScope("business"), (req: Request, res: Response): void => {
  try {
    const {
      salesInvoiceId,
      deliveryId,
      paymentMethod,
      amount,
      destinationAccountId,
      referenceNumber,
      chequeNumber,
      chequeDate,
      collectionDate,
      notes,
    } = req.body;

    if (!salesInvoiceId || !paymentMethod || !amount) {
      res.status(400).json({
        error: "Missing required fields: salesInvoiceId, paymentMethod, amount",
      });
      return;
    }

    const invoice = store.salesInvoices.find((i) => i.id === salesInvoiceId);
    if (!invoice) {
      res.status(404).json({ error: `Sales invoice '${salesInvoiceId}' not found.` });
      return;
    }

    const businessId = req.body.businessId || invoice.businessId;
    const organizationId = req.body.organizationId || invoice.organizationId;
    const branchId = req.body.branchId || invoice.branchId;

    const actorId = req.userContext?.id || store.user.id;
    const actorName = req.userContext?.displayName || store.user.displayName;

    const collection = distributionManager.recordCollection({
      organizationId,
      businessId,
      branchId,
      salesInvoiceId,
      deliveryId,
      paymentMethod,
      amount: Number(amount),
      destinationAccountId,
      referenceNumber,
      chequeNumber,
      chequeDate: chequeDate ? new Date(chequeDate) : null,
      collectionDate: collectionDate ? new Date(collectionDate) : new Date(),
      collectedBy: req.userContext?.displayName || store.user.displayName,
      notes,
      actorId,
      actorName,
    });

    res.status(201).json({ success: true, data: collection, collection });
  } catch (error: any) {
    console.error("POST /collections ERROR:", error);
    res.status(400).json({ error: error.message });
  }
});

// ============================================================================
// 7. RECEIVABLES AGING REPORT
// GET /receivables/aging
// ============================================================================

router.get("/receivables/aging", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const report = distributionManager.getReceivablesAging(businessId);
    res.json({ success: true, data: report, report });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// 8. REPORTS
// GET /reports/route-performance
// GET /reports/distributor-sales
// ============================================================================

router.get("/reports/route-performance", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const report = distributionManager.getRoutePerformanceReport(businessId);
    res.json({ success: true, data: report, report });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/reports/distributor-sales", optionalAuth, (req: Request, res: Response): void => {
  try {
    const businessId = (req.query.businessId as string) || (req.userContext?.businessId as string) || store.businesses[0].id;
    const report = distributionManager.getDistributorSalesReport(businessId);
    res.json({ success: true, data: report, report });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
