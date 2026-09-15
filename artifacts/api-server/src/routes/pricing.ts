import { Router, type IRouter } from "express";
import { store } from "../data/store";
import { requireAuth, requirePermission, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// ============================================================================
// PRICE LISTS
// ============================================================================

router.get("/price-lists", (req, res) => {
  const { businessId, active } = req.query;
  let items = [...store.priceLists];

  if (businessId && typeof businessId === "string") {
    items = items.filter((pl) => pl.businessId === businessId);
  }
  if (active !== undefined) {
    const isActive = active === "true";
    items = items.filter((pl) => pl.isActive === isActive);
  }

  const enriched = items.map((pl) => {
    const listItems = store.priceListItems.filter((i) => i.priceListId === pl.id);
    return {
      ...pl,
      items: listItems,
      itemCount: listItems.length,
    };
  });

  res.json({ items: enriched, totalCount: enriched.length });
});

router.post(
  "/price-lists",
  requireAuth,
  requirePermission("pricing.manage"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { organizationId, businessId, name, currencyCode, isDefault, validFrom, validTo } = req.body;
      if (!businessId || !name) {
        res.status(400).json({
          error: "Missing required price list fields: businessId, name.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const priceList = store.createPriceList({
        organizationId: organizationId || req.session!.organizationId,
        businessId,
        name,
        currencyCode,
        isDefault,
        validFrom: validFrom ? new Date(validFrom) : null,
        validTo: validTo ? new Date(validTo) : null,
      });

      res.status(201).json(priceList);
    } catch (err) {
      next(err);
    }
  }
);

router.get("/price-lists/:id", (req, res) => {
  const priceList = store.priceLists.find((pl) => pl.id === req.params.id);
  if (!priceList) {
    res.status(404).json({ error: `Price list ${req.params.id} not found.`, code: "NOT_FOUND" });
    return;
  }
  const items = store.priceListItems.filter((i) => i.priceListId === priceList.id);
  const enrichedItems = items.map((it) => {
    const product = store.products.find((p) => p.id === it.productId);
    const variant = it.productVariantId
      ? store.productVariants.find((v) => v.id === it.productVariantId)
      : null;
    return {
      ...it,
      productName: product?.name,
      productSku: product?.sku,
      variantName: variant?.variantName,
    };
  });

  res.json({
    ...priceList,
    items: enrichedItems,
  });
});

router.put(
  "/price-lists/:id",
  requireAuth,
  requirePermission("pricing.manage"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const updated = store.updatePriceList(req.params.id, req.body);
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

// Bulk upsert price list items
router.put(
  "/price-lists/:id/items",
  requireAuth,
  requirePermission("pricing.manage"),
  enforceScope("business"),
  (req, res, next) => {
    try {
      const { items } = req.body;
      if (!Array.isArray(items)) {
        res.status(400).json({
          error: "Payload must include an 'items' array.",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      for (const it of items) {
        if (!it.productId || it.unitPrice === undefined) {
          res.status(400).json({
            error: "Each price list item requires 'productId' and non-negative 'unitPrice'.",
            code: "VALIDATION_ERROR",
          });
          return;
        }
      }

      const updatedItems = store.setPriceListItems(req.params.id, items);
      res.json({
        priceListId: req.params.id,
        items: updatedItems,
        totalItems: updatedItems.length,
      });
    } catch (err: any) {
      if (err.message?.includes("not found")) {
        res.status(404).json({ error: err.message, code: "NOT_FOUND" });
        return;
      }
      if (err.message?.includes("non-negative") || err.message?.includes("greater than 0")) {
        res.status(400).json({ error: err.message, code: "INVALID_AMOUNT" });
        return;
      }
      next(err);
    }
  }
);

export default router;
