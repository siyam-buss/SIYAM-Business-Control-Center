import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { millManager } from "../data/millManager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// ============================================================================
// 1. MILLS (CRUD)
// ============================================================================

// List Mills
router.get(
  "/mills",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, status, millType } = req.query;
      let mills = [...millManager.mills];

      if (organizationId) mills = mills.filter((m) => m.organizationId === organizationId);
      if (businessId) mills = mills.filter((m) => m.businessId === businessId);
      if (branchId) mills = mills.filter((m) => m.branchId === branchId);
      if (status) mills = mills.filter((m) => m.status === status);
      if (millType) mills = mills.filter((m) => m.millType === millType);

      const enriched = mills.map((m) => ({
        ...m,
        linesCount: millManager.productionLines.filter((l) => l.millId === m.id).length,
        activeBatchesCount: millManager.productionBatches.filter(
          (b) => b.millId === m.id && (b.status === "ISSUED" || b.status === "IN_PROCESS")
        ).length,
      }));

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Get Single Mill
router.get(
  "/mills/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const mill = millManager.getMill(req.params.id);
      if (!mill) {
        res.status(404).json({ error: `Mill '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        mill.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const lines = millManager.productionLines.filter((l) => l.millId === mill.id);
      const batches = millManager.productionBatches.filter((b) => b.millId === mill.id);
      res.json({ ...mill, lines, batches });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create Mill
router.post(
  "/mills",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const {
        organizationId,
        businessId,
        branchId,
        code,
        name,
        millType,
        status,
        rawMaterialWarehouseId,
        finishedGoodsWarehouseId,
        byproductWarehouseId,
        capacityTonsPerDay,
        defaultNormalLossPercent,
        defaultNrvSource,
        notes,
      } = req.body;

      if (!code || !name || !rawMaterialWarehouseId || !finishedGoodsWarehouseId) {
        res.status(400).json({
          error: "Mandatory mill fields required: code, name, rawMaterialWarehouseId, and finishedGoodsWarehouseId.",
        });
        return;
      }

      const effectiveOrg = organizationId || req.userContext?.organizationId || store.user.organizationId;
      const effectiveBiz = businessId || req.userContext?.businessId || store.user.businessId || store.businesses[0].id;
      const effectiveBranch = branchId || req.userContext?.branchId || store.user.branchId || store.branches[0].id;
      const createdBy = req.userContext?.id || store.user.id;

      const mill = millManager.createMill({
        organizationId: effectiveOrg,
        businessId: effectiveBiz,
        branchId: effectiveBranch,
        code,
        name,
        millType,
        status,
        rawMaterialWarehouseId,
        finishedGoodsWarehouseId,
        byproductWarehouseId,
        capacityTonsPerDay: capacityTonsPerDay !== undefined ? Number(capacityTonsPerDay) : undefined,
        defaultNormalLossPercent: defaultNormalLossPercent !== undefined ? Number(defaultNormalLossPercent) : undefined,
        defaultNrvSource,
        notes,
        createdBy,
      });

      res.status(201).json(mill);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Update Mill
router.put(
  "/mills/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const existing = millManager.getMill(req.params.id);
      if (!existing) {
        res.status(404).json({ error: `Mill '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        existing.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const updated = millManager.updateMill(req.params.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Delete Mill
router.delete(
  "/mills/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const existing = millManager.getMill(req.params.id);
      if (!existing) {
        res.status(404).json({ error: `Mill '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        existing.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      millManager.deleteMill(req.params.id);
      res.json({ message: `Mill '${req.params.id}' deleted successfully.` });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 2. PRODUCTION LINES (CRUD under /mills/:id/lines)
// ============================================================================

// List Production Lines for a Mill
router.get(
  "/mills/:id/lines",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const mill = millManager.getMill(req.params.id);
      if (!mill) {
        res.status(404).json({ error: `Mill '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        mill.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const lines = millManager.productionLines.filter((l) => l.millId === mill.id);
      res.json(lines);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create Production Line for a Mill
router.post(
  "/mills/:id/lines",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const mill = millManager.getMill(req.params.id);
      if (!mill) {
        res.status(404).json({ error: `Mill '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        mill.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const {
        code,
        name,
        stage,
        status,
        hourlyPowerRatingKw,
        hourlyLabourCost,
        capacityKgPerHour,
        notes,
      } = req.body;

      if (!code || !name || !stage) {
        res.status(400).json({
          error: "Mandatory line fields required: code, name, and stage.",
        });
        return;
      }

      const line = millManager.createProductionLine({
        organizationId: mill.organizationId,
        businessId: mill.businessId,
        branchId: mill.branchId,
        millId: mill.id,
        code,
        name,
        stage,
        status,
        hourlyPowerRatingKw: hourlyPowerRatingKw !== undefined ? Number(hourlyPowerRatingKw) : undefined,
        hourlyLabourCost: hourlyLabourCost !== undefined ? Number(hourlyLabourCost) : undefined,
        capacityKgPerHour: capacityKgPerHour !== undefined ? Number(capacityKgPerHour) : undefined,
        notes,
      });

      res.status(201).json(line);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Get Single Production Line
router.get(
  "/mills/:id/lines/:lineId",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const line = millManager.getProductionLine(req.params.lineId);
      if (!line || line.millId !== req.params.id) {
        res.status(404).json({ error: `Production line '${req.params.lineId}' not found in mill '${req.params.id}'.` });
        return;
      }
      res.json(line);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Update Production Line
router.put(
  "/mills/:id/lines/:lineId",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const line = millManager.getProductionLine(req.params.lineId);
      if (!line || line.millId !== req.params.id) {
        res.status(404).json({ error: `Production line '${req.params.lineId}' not found in mill '${req.params.id}'.` });
        return;
      }
      const updated = millManager.updateProductionLine(line.id, req.body);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Delete Production Line
router.delete(
  "/mills/:id/lines/:lineId",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const line = millManager.getProductionLine(req.params.lineId);
      if (!line || line.millId !== req.params.id) {
        res.status(404).json({ error: `Production line '${req.params.lineId}' not found in mill '${req.params.id}'.` });
        return;
      }
      millManager.deleteProductionLine(line.id);
      res.json({ message: `Production line '${line.id}' deleted successfully.` });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 3. PRODUCTION BATCHES (List, Create, Get, Complete)
// ============================================================================

// List Production Batches
router.get(
  "/batches",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, millId, status, currentStage } = req.query;
      let batches = [...millManager.productionBatches];

      if (organizationId) batches = batches.filter((b) => b.organizationId === organizationId);
      if (businessId) batches = batches.filter((b) => b.businessId === businessId);
      if (branchId) batches = batches.filter((b) => b.branchId === branchId);
      if (millId) batches = batches.filter((b) => b.millId === millId);
      if (status) batches = batches.filter((b) => b.status === status);
      if (currentStage) batches = batches.filter((b) => b.currentStage === currentStage);

      const enriched = batches.map((b) => {
        const mill = millManager.getMill(b.millId);
        return {
          ...b,
          millName: mill?.name || "Unknown Mill",
          millType: mill?.millType || "AUTO_RICE_MILL",
          inputsCount: millManager.batchInputs.filter((i) => i.batchId === b.id).length,
          outputsCount: millManager.batchOutputs.filter((o) => o.batchId === b.id).length,
          byproductsCount: millManager.batchByproducts.filter((p) => p.batchId === b.id).length,
          wastagesCount: millManager.batchWastages.filter((w) => w.batchId === b.id).length,
        };
      });

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Get Single Production Batch
router.get(
  "/batches/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const batch = millManager.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: `Production batch '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        batch.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const mill = millManager.getMill(batch.millId);
      const inputs = millManager.batchInputs.filter((i) => i.batchId === batch.id);
      const costs = millManager.batchAdditionalCosts.filter((c) => c.batchId === batch.id);
      const outputs = millManager.batchOutputs.filter((o) => o.batchId === batch.id);
      const byproducts = millManager.batchByproducts.filter((b) => b.batchId === batch.id);
      const wastage = millManager.batchWastages.filter((w) => w.batchId === batch.id);

      res.json({
        ...batch,
        mill,
        inputs,
        additionalCosts: costs,
        outputs,
        byproducts,
        wastage,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create Production Batch
router.post(
  "/batches",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const {
        organizationId,
        businessId,
        branchId,
        millId,
        productionLineId,
        batchNumber,
        startDate,
        notes,
      } = req.body;

      if (!millId) {
        res.status(400).json({ error: "millId is required to create a production batch." });
        return;
      }

      const effectiveOrg = organizationId || req.userContext?.organizationId || store.user.organizationId;
      const effectiveBiz = businessId || req.userContext?.businessId || store.user.businessId || store.businesses[0].id;
      const effectiveBranch = branchId || req.userContext?.branchId || store.user.branchId || store.branches[0].id;
      const createdBy = req.userContext?.id || store.user.id;

      const batch = millManager.createBatch({
        organizationId: effectiveOrg,
        businessId: effectiveBiz,
        branchId: effectiveBranch,
        millId,
        productionLineId,
        batchNumber,
        startDate,
        notes,
        createdBy,
      });

      res.status(201).json(batch);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 4. ADVANCE STAGE (/batches/:id/advance-stage)
// ============================================================================

router.post(
  "/batches/:id/advance-stage",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const batch = millManager.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: `Production batch '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        batch.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const { targetStage, productionLineId, notes } = req.body;
      const updated = millManager.advanceStage({
        batchId: batch.id,
        targetStage,
        productionLineId,
        notes,
        actorId: req.userContext?.id || store.user.id,
      });

      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 5. ISSUE INPUT (/batches/:id/issue-input)
// ============================================================================

router.post(
  "/batches/:id/issue-input",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const batch = millManager.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: `Production batch '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        batch.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const {
        productId,
        sourceWarehouseId,
        stockBatchId,
        quantityKg,
        moisturePercentage,
        unitCost,
        inputType,
        notes,
      } = req.body;

      if (!productId || quantityKg === undefined) {
        res.status(400).json({
          error: "Mandatory input fields required: productId and quantityKg.",
        });
        return;
      }

      const createdBy = req.userContext?.id || store.user.id;

      const result = millManager.issueInput({
        organizationId: batch.organizationId,
        businessId: batch.businessId,
        branchId: batch.branchId,
        batchId: batch.id,
        productId,
        sourceWarehouseId,
        stockBatchId,
        quantityKg: Number(quantityKg),
        moisturePercentage: moisturePercentage !== undefined ? Number(moisturePercentage) : undefined,
        unitCost: unitCost !== undefined ? Number(unitCost) : undefined,
        inputType,
        notes,
        createdBy,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 6. ADD ADDITIONAL COST (/batches/:id/add-cost)
// ============================================================================

router.post(
  "/batches/:id/add-cost",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const batch = millManager.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: `Production batch '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        batch.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const {
        costType,
        description,
        amount,
        creditAccountId,
        productionLineId,
        incurredDate,
      } = req.body;

      if (!costType || !description || amount === undefined) {
        res.status(400).json({
          error: "Mandatory cost fields required: costType, description, and amount.",
        });
        return;
      }

      const createdBy = req.userContext?.id || store.user.id;

      const result = millManager.addCost({
        organizationId: batch.organizationId,
        businessId: batch.businessId,
        branchId: batch.branchId,
        batchId: batch.id,
        costType,
        description,
        amount: Number(amount),
        creditAccountId,
        productionLineId,
        incurredDate,
        createdBy,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 7. RECORD BY-PRODUCTS (/batches/:id/record-byproducts)
// ============================================================================

router.post(
  "/batches/:id/record-byproducts",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const batch = millManager.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: `Production batch '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        batch.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const {
        byproductType,
        productId,
        destinationWarehouseId,
        quantityKg,
        nrvSource,
        unitPricePerKg,
        usageIntent,
      } = req.body;

      if (!byproductType || !productId || quantityKg === undefined) {
        res.status(400).json({
          error: "Mandatory byproduct fields required: byproductType, productId, and quantityKg.",
        });
        return;
      }

      const createdBy = req.userContext?.id || store.user.id;

      const result = millManager.recordByproducts({
        organizationId: batch.organizationId,
        businessId: batch.businessId,
        branchId: batch.branchId,
        batchId: batch.id,
        byproductType,
        productId,
        destinationWarehouseId,
        quantityKg: Number(quantityKg),
        nrvSource,
        unitPricePerKg: unitPricePerKg !== undefined ? Number(unitPricePerKg) : undefined,
        usageIntent,
        createdBy,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 8. RECORD WASTAGE (/batches/:id/record-wastage)
// ============================================================================

router.post(
  "/batches/:id/record-wastage",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const batch = millManager.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: `Production batch '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        batch.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const { wastageType, quantityKg, notes } = req.body;

      if (!wastageType || quantityKg === undefined) {
        res.status(400).json({
          error: "Mandatory wastage fields required: wastageType and quantityKg.",
        });
        return;
      }

      const createdBy = req.userContext?.id || store.user.id;

      const result = millManager.recordWastage({
        organizationId: batch.organizationId,
        businessId: batch.businessId,
        branchId: batch.branchId,
        batchId: batch.id,
        wastageType,
        quantityKg: Number(quantityKg),
        notes,
        createdBy,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 9. COMPLETE BATCH (/batches/:id/complete)
// ============================================================================

router.post(
  "/batches/:id/complete",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const batch = millManager.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: `Production batch '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        batch.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const { outputs, notes } = req.body;

      if (!outputs || !Array.isArray(outputs) || outputs.length === 0) {
        res.status(400).json({
          error: "Batch completion requires an 'outputs' array with at least one output item.",
        });
        return;
      }

      const createdBy = req.userContext?.id || store.user.id;

      const result = millManager.completeBatch({
        organizationId: batch.organizationId,
        businessId: batch.businessId,
        branchId: batch.branchId,
        batchId: batch.id,
        outputs,
        notes,
        createdBy,
      });

      res.status(200).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 10. COST SHEET (/batches/:id/cost-sheet)
// ============================================================================

router.get(
  "/batches/:id/cost-sheet",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const batch = millManager.getBatch(req.params.id);
      if (!batch) {
        res.status(404).json({ error: `Production batch '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName?.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        batch.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const costSheet = millManager.getCostSheet(batch.id);
      res.json(costSheet);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 11. NORMAL LOSS THRESHOLDS (/thresholds)
// ============================================================================

router.get(
  "/thresholds",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const { businessId, millType } = req.query;
      let thresholds = [...millManager.normalLossThresholds];
      if (businessId) thresholds = thresholds.filter((t) => t.businessId === businessId);
      if (millType) thresholds = thresholds.filter((t) => t.millType === millType);
      res.json(thresholds);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.post(
  "/thresholds",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const {
        organizationId,
        businessId,
        millType,
        productId,
        maxNormalLossPercent,
        description,
      } = req.body;

      if (!millType || maxNormalLossPercent === undefined) {
        res.status(400).json({
          error: "Mandatory threshold fields required: millType and maxNormalLossPercent.",
        });
        return;
      }

      const effectiveOrg = organizationId || req.userContext?.organizationId || store.user.organizationId;
      const effectiveBiz = businessId || req.userContext?.businessId || store.user.businessId || store.businesses[0].id;

      const threshold = millManager.setThreshold({
        organizationId: effectiveOrg,
        businessId: effectiveBiz,
        millType,
        productId,
        maxNormalLossPercent: Number(maxNormalLossPercent),
        description,
      });

      res.status(201).json(threshold);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
