import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { v4Manager } from "../data/v4Manager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// 1. Get Stock Balances
router.get(
  "/stock/balances",
  optionalAuth,
  enforceScope("warehouse"),
  (req: Request, res: Response): void => {
    try {
      const { warehouseId, productId, lowStockOnly } = req.query;
      let balances = [...v4Manager.stockBalances];

      if (warehouseId) {
        balances = balances.filter((b) => b.warehouseId === warehouseId);
      }
      if (productId) {
        balances = balances.filter((b) => b.productId === productId);
      }

      // Enrich with product & warehouse names
      const enriched = balances.map((b) => {
        const product = store.products.find((p) => p.id === b.productId);
        const warehouse = store.warehouses.find((w) => w.id === b.warehouseId);
        const isLowStock = product ? b.quantityOnHand <= (product.minStockLevel || 10) : false;

        return {
          ...b,
          productCode: product?.code,
          productName: product?.name,
          warehouseName: warehouse?.name,
          warehouseCode: warehouse?.code,
          minStockLevel: product?.minStockLevel || 10,
          isLowStock,
        };
      });

      if (lowStockOnly === "true" || lowStockOnly === true) {
        res.json(enriched.filter((e) => e.isLowStock));
        return;
      }

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 2. Get Single Stock Balance
router.get(
  "/stock/balance/:warehouseId/:productId",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const { warehouseId, productId } = req.params;
      const bal = v4Manager.getStockBalance(warehouseId, productId);
      const product = store.products.find((p) => p.id === productId);
      const warehouse = store.warehouses.find((w) => w.id === warehouseId);

      res.json({
        ...bal,
        productCode: product?.code,
        productName: product?.name,
        warehouseName: warehouse?.name,
        warehouseCode: warehouse?.code,
        minStockLevel: product?.minStockLevel || 10,
        isLowStock: product ? bal.quantityOnHand <= (product.minStockLevel || 10) : false,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 3. Get Stock Movements Ledger (Immutable audit trail of all movements)
router.get(
  "/stock/movements",
  optionalAuth,
  enforceScope("warehouse"),
  (req: Request, res: Response): void => {
    try {
      const { warehouseId, productId, movementType, sourceDocumentType, sourceDocumentId } = req.query;
      let movements = [...v4Manager.stockMovements];

      if (warehouseId) {
        movements = movements.filter((m) => m.warehouseId === warehouseId);
      }
      if (productId) {
        movements = movements.filter((m) => m.productId === productId);
      }
      if (movementType) {
        movements = movements.filter((m) => m.movementType === movementType);
      }
      if (sourceDocumentType) {
        movements = movements.filter((m) => m.sourceDocumentType === sourceDocumentType);
      }
      if (sourceDocumentId) {
        movements = movements.filter((m) => m.sourceDocumentId === sourceDocumentId);
      }

      // Enrich with product name
      const enriched = movements.map((m) => {
        const product = store.products.find((p) => p.id === m.productId);
        const warehouse = store.warehouses.find((w) => w.id === m.warehouseId);
        return {
          ...m,
          productCode: product?.code,
          productName: product?.name,
          warehouseName: warehouse?.name,
        };
      });

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// 4. Low Stock Alerts
router.get(
  "/stock/alerts",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const { warehouseId } = req.query;
      let balances = [...v4Manager.stockBalances];
      if (warehouseId) {
        balances = balances.filter((b) => b.warehouseId === warehouseId);
      }

      const alerts = [];
      for (const b of balances) {
        const product = store.products.find((p) => p.id === b.productId);
        const minLevel = product?.minStockLevel || 10;
        if (b.quantityOnHand <= minLevel) {
          const warehouse = store.warehouses.find((w) => w.id === b.warehouseId);
          alerts.push({
            productId: b.productId,
            productName: product?.name,
            productCode: product?.code,
            warehouseId: b.warehouseId,
            warehouseName: warehouse?.name,
            quantityOnHand: b.quantityOnHand,
            minStockLevel: minLevel,
            deficit: minLevel - b.quantityOnHand,
            movingAverageCost: b.movingAverageCost,
          });
        }
      }

      res.json(alerts);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

export default router;
