import { Router, type IRouter } from "express";
import { store } from "../data/store";
import { optionalAuth, requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// ============================================================================
// CUSTOMERS
// ============================================================================

router.get("/customers", optionalAuth, (req, res) => {
  const { businessId, search, active, customerType, page = "1", limit = "50" } = req.query;

  // Multi-tenant scope isolation
  if (req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")) {
    if (businessId && typeof businessId === "string" && businessId !== req.session.businessId) {
      res.status(403).json({
        error: "Forbidden: Principal does not have access to target business unit.",
        code: "BUSINESS_SCOPE_DENIED",
      });
      return;
    }
  }

  let items = [...store.customers];
  const effectiveBiz =
    req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")
      ? req.session.businessId
      : typeof businessId === "string"
      ? businessId
      : undefined;

  if (effectiveBiz) {
    items = items.filter((c) => c.businessId === effectiveBiz);
  }
  if (customerType && typeof customerType === "string") {
    items = items.filter((c) => c.customerType === customerType);
  }
  if (active !== undefined) {
    const isActive = active === "true";
    items = items.filter((c) => c.isActive === isActive);
  }
  if (search && typeof search === "string") {
    const q = search.toLowerCase();
    items = items.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.companyName && c.companyName.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
  }

  const pageNum = parseInt(page as string, 10) || 1;
  const limitNum = parseInt(limit as string, 10) || 50;
  const offset = (pageNum - 1) * limitNum;
  const paginated = items.slice(offset, offset + limitNum);

  const enriched = paginated.map((c) => {
    const priceList = store.priceLists.find((pl) => pl.id === c.defaultPriceListId);
    const arAccount = store.accounts.find((a) => a.id === c.arAccountId);
    return {
      ...c,
      priceList: priceList ? { id: priceList.id, name: priceList.name } : null,
      arAccount: arAccount ? { id: arAccount.id, code: arAccount.code, name: arAccount.name } : null,
    };
  });

  res.json({
    items: enriched,
    totalCount: items.length,
    page: pageNum,
    limit: limitNum,
  });
});

router.post(
  "/customers",
  requireAuth,
  requirePermission("parties.create"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const {
        organizationId,
        businessId,
        customerType,
        code,
        name,
        companyName,
        email,
        phone,
        taxId,
        creditLimit,
        creditDays,
        defaultPriceListId,
        arAccountId,
        billingAddress,
        shippingAddress,
      } = req.body;

      if (!businessId || !name || !phone) {
        res.status(400).json({
          error: "Missing required customer fields: businessId, name, phone.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const customer = store.createCustomer({
        organizationId: organizationId || req.session!.organizationId,
        businessId,
        customerType,
        code,
        name,
        companyName,
        email,
        phone,
        taxId,
        creditLimit: creditLimit !== undefined ? Number(creditLimit) : 0,
        creditDays: creditDays !== undefined ? Number(creditDays) : 0,
        defaultPriceListId,
        arAccountId,
        billingAddress,
        shippingAddress,
      });

      res.status(201).json(customer);
    } catch (err: any) {
      if (err.message?.includes("already exists")) {
        res.status(409).json({ error: err.message, code: "CUSTOMER_CODE_EXISTS" });
        return;
      }
      if (err.message?.includes("non-negative")) {
        res.status(400).json({ error: err.message, code: "INVALID_CREDIT" });
        return;
      }
      next(err);
    }
  }
);

router.get("/customers/:id", optionalAuth, (req, res) => {
  const { businessId } = req.query;

  // Multi-tenant scope isolation
  if (req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")) {
    if (businessId && typeof businessId === "string" && businessId !== req.session.businessId) {
      res.status(403).json({
        error: "Forbidden: Principal does not have access to target business unit.",
        code: "BUSINESS_SCOPE_DENIED",
      });
      return;
    }
  }

  const customer = store.customers.find((c) => c.id === req.params.id);
  if (!customer) {
    res.status(404).json({ error: `Customer ${req.params.id} not found.`, code: "NOT_FOUND" });
    return;
  }

  // Cross-tenant scope protection
  if (
    req.session?.businessId &&
    !req.session.roleName?.toLowerCase().includes("super administrator") &&
    customer.businessId !== req.session.businessId
  ) {
    res.status(403).json({
      error: `Access denied. Customer belongs to another business unit.`,
      code: "BUSINESS_SCOPE_DENIED",
    });
    return;
  }

  const priceList = store.priceLists.find((pl) => pl.id === customer.defaultPriceListId);
  const arAccount = store.accounts.find((a) => a.id === customer.arAccountId);

  res.json({
    ...customer,
    priceList,
    arAccount,
  });
});

router.put(
  "/customers/:id",
  requireAuth,
  requirePermission("parties.update"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const updated = store.updateCustomer(req.params.id, req.body);
      res.json(updated);
    } catch (err: any) {
      if (err.message?.includes("not found")) {
        res.status(404).json({ error: err.message, code: "NOT_FOUND" });
        return;
      }
      if (err.message?.includes("non-negative")) {
        res.status(400).json({ error: err.message, code: "INVALID_CREDIT" });
        return;
      }
      next(err);
    }
  }
);

// ============================================================================
// SUPPLIERS
// ============================================================================

router.get("/suppliers", optionalAuth, (req, res) => {
  const { businessId, search, active, supplierType, page = "1", limit = "50" } = req.query;

  // Multi-tenant scope isolation
  if (req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")) {
    if (businessId && typeof businessId === "string" && businessId !== req.session.businessId) {
      res.status(403).json({
        error: "Forbidden: Principal does not have access to target business unit.",
        code: "BUSINESS_SCOPE_DENIED",
      });
      return;
    }
  }

  let items = [...store.suppliers];
  const effectiveBiz =
    req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")
      ? req.session.businessId
      : typeof businessId === "string"
      ? businessId
      : undefined;

  if (effectiveBiz) {
    items = items.filter((s) => s.businessId === effectiveBiz);
  }
  if (supplierType && typeof supplierType === "string") {
    items = items.filter((s) => s.supplierType === supplierType);
  }
  if (active !== undefined) {
    const isActive = active === "true";
    items = items.filter((s) => s.isActive === isActive);
  }
  if (search && typeof search === "string") {
    const q = search.toLowerCase();
    items = items.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q))
    );
  }

  const pageNum = parseInt(page as string, 10) || 1;
  const limitNum = parseInt(limit as string, 10) || 50;
  const offset = (pageNum - 1) * limitNum;
  const paginated = items.slice(offset, offset + limitNum);

  const enriched = paginated.map((s) => {
    const apAccount = store.accounts.find((a) => a.id === s.apAccountId);
    return {
      ...s,
      apAccount: apAccount ? { id: apAccount.id, code: apAccount.code, name: apAccount.name } : null,
    };
  });

  res.json({
    items: enriched,
    totalCount: items.length,
    page: pageNum,
    limit: limitNum,
  });
});

router.post(
  "/suppliers",
  requireAuth,
  requirePermission("parties.create"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const {
        organizationId,
        businessId,
        supplierType,
        code,
        name,
        contactPerson,
        email,
        phone,
        taxId,
        paymentTermsDays,
        apAccountId,
        address,
        bankDetails,
      } = req.body;

      if (!businessId || !name || !phone) {
        res.status(400).json({
          error: "Missing required supplier fields: businessId, name, phone.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const supplier = store.createSupplier({
        organizationId: organizationId || req.session!.organizationId,
        businessId,
        supplierType,
        code,
        name,
        contactPerson,
        email,
        phone,
        taxId,
        paymentTermsDays: paymentTermsDays !== undefined ? Number(paymentTermsDays) : 0,
        apAccountId,
        address,
        bankDetails,
      });

      res.status(201).json(supplier);
    } catch (err: any) {
      if (err.message?.includes("already exists")) {
        res.status(409).json({ error: err.message, code: "SUPPLIER_CODE_EXISTS" });
        return;
      }
      next(err);
    }
  }
);

router.get("/suppliers/:id", optionalAuth, (req, res) => {
  const { businessId } = req.query;

  // Multi-tenant scope isolation
  if (req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")) {
    if (businessId && typeof businessId === "string" && businessId !== req.session.businessId) {
      res.status(403).json({
        error: "Forbidden: Principal does not have access to target business unit.",
        code: "BUSINESS_SCOPE_DENIED",
      });
      return;
    }
  }

  const supplier = store.suppliers.find((s) => s.id === req.params.id);
  if (!supplier) {
    res.status(404).json({ error: `Supplier ${req.params.id} not found.`, code: "NOT_FOUND" });
    return;
  }

  // Cross-tenant scope protection
  if (
    req.session?.businessId &&
    !req.session.roleName?.toLowerCase().includes("super administrator") &&
    supplier.businessId !== req.session.businessId
  ) {
    res.status(403).json({
      error: `Access denied. Supplier belongs to another business unit.`,
      code: "BUSINESS_SCOPE_DENIED",
    });
    return;
  }

  const apAccount = store.accounts.find((a) => a.id === supplier.apAccountId);

  res.json({
    ...supplier,
    apAccount,
  });
});

router.put(
  "/suppliers/:id",
  requireAuth,
  requirePermission("parties.update"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const updated = store.updateSupplier(req.params.id, req.body);
      res.json(updated);
    } catch (err: any) {
      if (err.message?.includes("not found")) {
        res.status(404).json({ error: err.message, code: "NOT_FOUND" });
        return;
      }
      next(err);
    }
  }
);

export default router;
