import { Router, type IRouter } from "express";
import { store } from "../data/store";
import { optionalAuth, requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// ============================================================================
// PRODUCT UNITS
// ============================================================================

router.get("/units", (req, res) => {
  const { businessId, active } = req.query;
  let items = [...store.productUnits];
  if (businessId && typeof businessId === "string") {
    items = items.filter((u) => u.businessId === businessId);
  }
  if (active !== undefined) {
    const isActive = active === "true";
    items = items.filter((u) => u.isActive === isActive);
  }
  res.json({ items, totalCount: items.length });
});

router.post(
  "/units",
  requireAuth,
  requirePermission("catalog.create"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { organizationId, businessId, name, code, symbol, allowDecimals } = req.body;
      if (!businessId || !name || !code || !symbol) {
        res.status(400).json({
          error: "Missing required unit fields: businessId, name, code, symbol.",
          code: "VALIDATION_ERROR",
        });
        return;
      }
      const unit = store.createProductUnit({
        organizationId: organizationId || req.session!.organizationId,
        businessId,
        name,
        code,
        symbol,
        allowDecimals,
      });
      res.status(201).json(unit);
    } catch (err: any) {
      if (err.message?.includes("already exists")) {
        res.status(409).json({ error: err.message, code: "UNIT_CODE_EXISTS" });
        return;
      }
      next(err);
    }
  }
);

router.get("/units/:id", (req, res) => {
  const unit = store.productUnits.find((u) => u.id === req.params.id);
  if (!unit) {
    res.status(404).json({ error: `Unit ${req.params.id} not found.`, code: "NOT_FOUND" });
    return;
  }
  res.json(unit);
});

router.put(
  "/units/:id",
  requireAuth,
  requirePermission("catalog.update"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const updated = store.updateProductUnit(req.params.id, req.body);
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

// ============================================================================
// PRODUCT CATEGORIES
// ============================================================================

router.get("/categories", (req, res) => {
  const { businessId, parentId } = req.query;
  let items = [...store.productCategories];
  if (businessId && typeof businessId === "string") {
    items = items.filter((c) => c.businessId === businessId);
  }
  if (parentId !== undefined) {
    items = items.filter((c) => c.parentId === (parentId === "null" ? null : parentId));
  }
  res.json({ items, totalCount: items.length });
});

router.post(
  "/categories",
  requireAuth,
  requirePermission("catalog.create"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { organizationId, businessId, parentId, name, slug, code, description } = req.body;
      if (!businessId || !name || !code) {
        res.status(400).json({
          error: "Missing required category fields: businessId, name, code.",
          code: "VALIDATION_ERROR",
        });
        return;
      }
      const category = store.createProductCategory({
        organizationId: organizationId || req.session!.organizationId,
        businessId,
        parentId,
        name,
        slug,
        code,
        description,
      });
      res.status(201).json(category);
    } catch (err: any) {
      if (err.message?.includes("already exists")) {
        res.status(409).json({ error: err.message, code: "CATEGORY_CODE_EXISTS" });
        return;
      }
      next(err);
    }
  }
);

router.get("/categories/:id", (req, res) => {
  const category = store.productCategories.find((c) => c.id === req.params.id);
  if (!category) {
    res.status(404).json({ error: `Category ${req.params.id} not found.`, code: "NOT_FOUND" });
    return;
  }
  res.json(category);
});

router.put(
  "/categories/:id",
  requireAuth,
  requirePermission("catalog.update"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const updated = store.updateProductCategory(req.params.id, req.body);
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

// ============================================================================
// BRANDS
// ============================================================================

router.get("/brands", (req, res) => {
  const { businessId } = req.query;
  let items = [...store.brands];
  if (businessId && typeof businessId === "string") {
    items = items.filter((b) => b.businessId === businessId);
  }
  res.json({ items, totalCount: items.length });
});

router.post(
  "/brands",
  requireAuth,
  requirePermission("catalog.create"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { organizationId, businessId, name, code } = req.body;
      if (!businessId || !name || !code) {
        res.status(400).json({
          error: "Missing required brand fields: businessId, name, code.",
          code: "VALIDATION_ERROR",
        });
        return;
      }
      const brand = store.createBrand({
        organizationId: organizationId || req.session!.organizationId,
        businessId,
        name,
        code,
      });
      res.status(201).json(brand);
    } catch (err: any) {
      if (err.message?.includes("already exists")) {
        res.status(409).json({ error: err.message, code: "BRAND_CODE_EXISTS" });
        return;
      }
      next(err);
    }
  }
);

router.get("/brands/:id", (req, res) => {
  const brand = store.brands.find((b) => b.id === req.params.id);
  if (!brand) {
    res.status(404).json({ error: `Brand ${req.params.id} not found.`, code: "NOT_FOUND" });
    return;
  }
  res.json(brand);
});

router.put(
  "/brands/:id",
  requireAuth,
  requirePermission("catalog.update"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const updated = store.updateBrand(req.params.id, req.body);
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

// ============================================================================
// PRODUCTS & VARIANTS
// ============================================================================

router.get("/products", optionalAuth, (req, res) => {
  const { businessId, categoryId, brandId, search, active, page = "1", limit = "50" } = req.query;

  // Multi-tenant scope isolation: block cross-tenant queries if caller is scoped to a business
  if (req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")) {
    if (businessId && typeof businessId === "string" && businessId !== req.session.businessId) {
      res.status(403).json({
        error: "Forbidden: Principal does not have access to target business unit.",
        code: "BUSINESS_SCOPE_DENIED",
      });
      return;
    }
  }

  let items = [...store.products];
  const effectiveBiz =
    req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")
      ? req.session.businessId
      : typeof businessId === "string"
      ? businessId
      : undefined;

  if (effectiveBiz) {
    items = items.filter((p) => p.businessId === effectiveBiz);
  }
  if (categoryId && typeof categoryId === "string") {
    items = items.filter((p) => p.categoryId === categoryId);
  }
  if (brandId && typeof brandId === "string") {
    items = items.filter((p) => p.brandId === brandId);
  }
  if (active !== undefined) {
    const isActive = active === "true";
    items = items.filter((p) => p.isActive === isActive);
  }
  if (search && typeof search === "string") {
    const q = search.toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q))
    );
  }

  const pageNum = parseInt(page as string, 10) || 1;
  const limitNum = parseInt(limit as string, 10) || 50;
  const offset = (pageNum - 1) * limitNum;
  const paginated = items.slice(offset, offset + limitNum);

  // Attach enriched details
  const enriched = paginated.map((p) => {
    const unit = store.productUnits.find((u) => u.id === p.primaryUnitId);
    const category = store.productCategories.find((c) => c.id === p.categoryId);
    const brand = store.brands.find((b) => b.id === p.brandId);
    const taxRate = store.taxRates.find((t) => t.id === p.defaultTaxRateId);
    const variants = store.productVariants.filter((v) => v.productId === p.id);
    return {
      ...p,
      unit,
      category,
      brand,
      taxRate,
      variants,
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
  "/products",
  requireAuth,
  requirePermission("catalog.create"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const {
        organizationId,
        businessId,
        categoryId,
        brandId,
        primaryUnitId,
        name,
        sku,
        barcode,
        productType,
        description,
        standardCost,
        standardPrice,
        defaultTaxRateId,
        incomeAccountId,
        expenseAccountId,
      } = req.body;

      if (!businessId || !primaryUnitId || !name || !sku) {
        res.status(400).json({
          error: "Missing required product fields: businessId, primaryUnitId, name, sku.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      // Verify primaryUnitId exists
      const unit = store.productUnits.find((u) => u.id === primaryUnitId);
      if (!unit) {
        res.status(400).json({
          error: `Primary unit ${primaryUnitId} does not exist.`,
          code: "INVALID_UNIT",
        });
        return;
      }

      const product = store.createProduct({
        organizationId: organizationId || req.session!.organizationId,
        businessId,
        categoryId,
        brandId,
        primaryUnitId,
        name,
        sku,
        barcode,
        productType,
        description,
        standardCost: standardCost !== undefined ? Number(standardCost) : 0,
        standardPrice: standardPrice !== undefined ? Number(standardPrice) : 0,
        defaultTaxRateId,
        incomeAccountId,
        expenseAccountId,
      });

      res.status(201).json(product);
    } catch (err: any) {
      if (err.message?.includes("SKU_ALREADY_EXISTS")) {
        res.status(409).json({ error: err.message, code: "SKU_ALREADY_EXISTS" });
        return;
      }
      if (err.message?.includes("non-negative")) {
        res.status(400).json({ error: err.message, code: "INVALID_AMOUNT" });
        return;
      }
      next(err);
    }
  }
);

// Fast SKU / Barcode lookup endpoint
router.get("/products/by-sku/:sku", optionalAuth, (req, res) => {
  const { businessId } = req.query;
  const skuQuery = req.params.sku.toLowerCase();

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

  const effectiveBiz =
    req.session?.businessId && !req.session.roleName?.toLowerCase().includes("super administrator")
      ? req.session.businessId
      : typeof businessId === "string"
      ? businessId
      : undefined;

  let product = store.products.find((p) => {
    const matchBiz = !effectiveBiz || p.businessId === effectiveBiz;
    return matchBiz && (p.sku.toLowerCase() === skuQuery || p.barcode?.toLowerCase() === skuQuery);
  });

  let variantMatch: any = null;
  if (!product) {
    // Check if it's a variant SKU or barcode
    variantMatch = store.productVariants.find((v) => {
      const matchSku = v.sku.toLowerCase() === skuQuery || v.barcode?.toLowerCase() === skuQuery;
      if (!matchSku) return false;
      if (!effectiveBiz) return true;
      const parentProd = store.products.find((p) => p.id === v.productId);
      return parentProd?.businessId === effectiveBiz;
    });
    if (variantMatch) {
      product = store.products.find((p) => p.id === variantMatch.productId);
    }
  }

  if (!product) {
    res.status(404).json({
      error: `Product with SKU or Barcode '${req.params.sku}' not found.`,
      code: "PRODUCT_NOT_FOUND",
    });
    return;
  }

  const unit = store.productUnits.find((u) => u.id === product!.primaryUnitId);
  const variants = store.productVariants.filter((v) => v.productId === product!.id);
  const taxRate = store.taxRates.find((t) => t.id === product!.defaultTaxRateId);

  res.json({
    product,
    matchedVariant: variantMatch,
    unit,
    variants,
    taxRate,
  });
});

router.get("/products/:id", optionalAuth, (req, res) => {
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

  const product = store.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: `Product ${req.params.id} not found.`, code: "NOT_FOUND" });
    return;
  }

  // Cross-tenant scope protection on entity
  if (
    req.session?.businessId &&
    !req.session.roleName?.toLowerCase().includes("super administrator") &&
    product.businessId !== req.session.businessId
  ) {
    res.status(403).json({
      error: `Access denied. Product belongs to business unit '${product.businessId}', not '${req.session.businessId}'.`,
      code: "BUSINESS_SCOPE_DENIED",
    });
    return;
  }

  const unit = store.productUnits.find((u) => u.id === product.primaryUnitId);
  const category = store.productCategories.find((c) => c.id === product.categoryId);
  const brand = store.brands.find((b) => b.id === product.brandId);
  const taxRate = store.taxRates.find((t) => t.id === product.defaultTaxRateId);
  const variants = store.productVariants.filter((v) => v.productId === product.id);

  res.json({
    ...product,
    unit,
    category,
    brand,
    taxRate,
    variants,
  });
});

router.put(
  "/products/:id",
  requireAuth,
  requirePermission("catalog.update"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const updated = store.updateProduct(req.params.id, req.body);
      res.json(updated);
    } catch (err: any) {
      if (err.message?.includes("not found")) {
        res.status(404).json({ error: err.message, code: "NOT_FOUND" });
        return;
      }
      if (err.message?.includes("SKU_ALREADY_EXISTS")) {
        res.status(409).json({ error: err.message, code: "SKU_ALREADY_EXISTS" });
        return;
      }
      next(err);
    }
  }
);

// Add product variant endpoint
router.post(
  "/products/:id/variants",
  requireAuth,
  requirePermission("catalog.create"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { sku, barcode, variantName, attributesJson, costOverride, priceOverride } = req.body;
      if (!sku || !variantName) {
        res.status(400).json({
          error: "Missing required variant fields: sku, variantName.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const variant = store.createProductVariant(req.params.id, {
        sku,
        barcode,
        variantName,
        attributesJson,
        costOverride: costOverride !== undefined ? Number(costOverride) : undefined,
        priceOverride: priceOverride !== undefined ? Number(priceOverride) : undefined,
      });

      res.status(201).json(variant);
    } catch (err: any) {
      if (err.message?.includes("not found")) {
        res.status(404).json({ error: err.message, code: "NOT_FOUND" });
        return;
      }
      if (err.message?.includes("already exists")) {
        res.status(409).json({ error: err.message, code: "VARIANT_SKU_EXISTS" });
        return;
      }
      next(err);
    }
  }
);

export default router;
