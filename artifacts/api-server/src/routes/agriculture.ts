import { Router, type IRouter, type Request, type Response } from "express";
import { store } from "../data/store";
import { agricultureManager } from "../data/agricultureManager";
import { optionalAuth, enforceScope } from "../middlewares/authMiddleware";

const router: IRouter = Router();

// ============================================================================
// 1. FARMS (CRUD)
// ============================================================================

// List Farms
router.get(
  "/farms",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, status, ownershipType } = req.query;
      let farms = [...agricultureManager.farms];

      if (organizationId) farms = farms.filter((f) => f.organizationId === organizationId);
      if (businessId) farms = farms.filter((f) => f.businessId === businessId);
      if (branchId) farms = farms.filter((f) => f.branchId === branchId);
      if (status) farms = farms.filter((f) => f.status === status);
      if (ownershipType) farms = farms.filter((f) => f.ownershipType === ownershipType);

      const enriched = farms.map((f) => ({
        ...f,
        plotsCount: agricultureManager.plots.filter((p) => p.farmId === f.id).length,
        activeCyclesCount: agricultureManager.cropCycles.filter(
          (c) => c.farmId === f.id && (c.status === "ACTIVE" || c.status === "HARVESTING")
        ).length,
      }));

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Get Single Farm
router.get(
  "/farms/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const farm = agricultureManager.getFarm(req.params.id);
      if (!farm) {
        res.status(404).json({ error: `Farm '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        farm.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }
      const plots = agricultureManager.plots.filter((p) => p.farmId === farm.id);
      const cycles = agricultureManager.cropCycles.filter((c) => c.farmId === farm.id);
      res.json({ ...farm, plots, cycles });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create Farm
router.post(
  "/farms",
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
        location,
        gpsCoordinates,
        totalArea,
        areaUnit,
        ownershipType,
        leaseStartDate,
        leaseEndDate,
        leaseAnnualCost,
        ownerLessorName,
        ownerLessorContact,
        status,
        notes,
      } = req.body;

      if (!code || !name || !location || totalArea === undefined) {
        res.status(400).json({
          error: "Mandatory farm fields required: code, name, location, and totalArea.",
        });
        return;
      }

      const effectiveOrg = organizationId || req.userContext?.organizationId || store.user.organizationId;
      const effectiveBiz = businessId || req.userContext?.businessId || store.user.businessId || store.businesses[0].id;
      const effectiveBranch = branchId || req.userContext?.branchId || store.user.branchId || store.branches[0].id;
      const createdBy = req.userContext?.id || store.user.id;

      const farm = agricultureManager.createFarm({
        organizationId: effectiveOrg,
        businessId: effectiveBiz,
        branchId: effectiveBranch,
        code,
        name,
        location,
        gpsCoordinates,
        totalArea: Number(totalArea),
        areaUnit,
        ownershipType,
        leaseStartDate,
        leaseEndDate,
        leaseAnnualCost: leaseAnnualCost !== undefined ? Number(leaseAnnualCost) : undefined,
        ownerLessorName,
        ownerLessorContact,
        status,
        notes,
        createdBy,
      });

      res.status(201).json(farm);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Update Farm
router.put(
  "/farms/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const farm = agricultureManager.updateFarm(req.params.id, {
        ...req.body,
        updatedBy: req.userContext?.id || store.user.id,
      });
      res.json(farm);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Delete Farm
router.delete(
  "/farms/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      agricultureManager.deleteFarm(req.params.id);
      res.json({ success: true, message: `Farm '${req.params.id}' deleted successfully.` });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 2. FARM PLOTS (LIST / CREATE under Farm, and standalone CRUD)
// ============================================================================

// List Plots under Farm
router.get(
  "/farms/:id/plots",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const farm = agricultureManager.getFarm(req.params.id);
      if (!farm) {
        res.status(404).json({ error: `Farm '${req.params.id}' not found.` });
        return;
      }
      const plots = agricultureManager.plots.filter((p) => p.farmId === farm.id);
      res.json(plots);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create Plot under Farm
router.post(
  "/farms/:id/plots",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const farm = agricultureManager.getFarm(req.params.id);
      if (!farm) {
        res.status(404).json({ error: `Farm '${req.params.id}' not found.` });
        return;
      }

      const {
        code,
        name,
        area,
        areaUnit,
        soilType,
        irrigationType,
        phLevel,
        status,
        notes,
      } = req.body;

      if (!code || !name || area === undefined) {
        res.status(400).json({ error: "Plot code, name, and area are mandatory." });
        return;
      }

      const createdBy = req.userContext?.id || store.user.id;
      const plot = agricultureManager.createPlot({
        organizationId: farm.organizationId,
        businessId: farm.businessId,
        farmId: farm.id,
        code,
        name,
        area: Number(area),
        areaUnit,
        soilType,
        irrigationType,
        phLevel: phLevel !== undefined ? Number(phLevel) : undefined,
        status,
        notes,
        createdBy,
      });

      res.status(201).json(plot);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Standalone Plots List
router.get(
  "/plots",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, farmId, status, soilType, irrigationType } = req.query;
      let plots = [...agricultureManager.plots];

      if (organizationId) plots = plots.filter((p) => p.organizationId === organizationId);
      if (businessId) plots = plots.filter((p) => p.businessId === businessId);
      if (farmId) plots = plots.filter((p) => p.farmId === farmId);
      if (status) plots = plots.filter((p) => p.status === status);
      if (soilType) plots = plots.filter((p) => p.soilType === soilType);
      if (irrigationType) plots = plots.filter((p) => p.irrigationType === irrigationType);

      const enriched = plots.map((p) => {
        const farm = agricultureManager.getFarm(p.farmId);
        return {
          ...p,
          farmName: farm?.name,
          farmCode: farm?.code,
        };
      });

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Standalone Get Plot
router.get(
  "/plots/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const plot = agricultureManager.getPlot(req.params.id);
      if (!plot) {
        res.status(404).json({ error: `Plot '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        plot.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }
      const farm = agricultureManager.getFarm(plot.farmId);
      const activeCycle = agricultureManager.cropCycles.find(
        (c) => c.plotId === plot.id && (c.status === "ACTIVE" || c.status === "HARVESTING")
      );
      res.json({ ...plot, farm, activeCycle });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Standalone Create Plot
router.post(
  "/plots",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const {
        organizationId,
        businessId,
        farmId,
        code,
        name,
        area,
        areaUnit,
        soilType,
        irrigationType,
        phLevel,
        status,
        notes,
      } = req.body;

      if (!farmId || !code || !name || area === undefined) {
        res.status(400).json({ error: "farmId, code, name, and area are required." });
        return;
      }

      const farm = agricultureManager.getFarm(farmId);
      if (!farm) {
        res.status(404).json({ error: `Farm '${farmId}' not found.` });
        return;
      }

      const effectiveOrg = organizationId || farm.organizationId;
      const effectiveBiz = businessId || farm.businessId;
      const createdBy = req.userContext?.id || store.user.id;

      const plot = agricultureManager.createPlot({
        organizationId: effectiveOrg,
        businessId: effectiveBiz,
        farmId,
        code,
        name,
        area: Number(area),
        areaUnit,
        soilType,
        irrigationType,
        phLevel: phLevel !== undefined ? Number(phLevel) : undefined,
        status,
        notes,
        createdBy,
      });

      res.status(201).json(plot);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Update Plot
router.put(
  "/plots/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const plot = agricultureManager.updatePlot(req.params.id, req.body);
      res.json(plot);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Delete Plot
router.delete(
  "/plots/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      agricultureManager.deletePlot(req.params.id);
      res.json({ success: true, message: `Plot '${req.params.id}' deleted successfully.` });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 3. CROP TYPES (CRUD)
// ============================================================================

// List Crop Types
router.get(
  "/crop-types",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const { businessId, category, active } = req.query;
      let crops = [...agricultureManager.cropTypes];

      if (businessId) crops = crops.filter((c) => c.businessId === businessId);
      if (category) crops = crops.filter((c) => c.category === category);
      if (active !== undefined) {
        const isActive = active === "true" || active === true;
        crops = crops.filter((c) => c.active === isActive);
      }

      res.json(crops);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Get Single Crop Type
router.get(
  "/crop-types/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const crop = agricultureManager.getCropType(req.params.id);
      if (!crop) {
        res.status(404).json({ error: `Crop type '${req.params.id}' not found.` });
        return;
      }
      res.json(crop);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create Crop Type
router.post(
  "/crop-types",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const {
        organizationId,
        businessId,
        code,
        name,
        category,
        variety,
        defaultMaturityDays,
        standardYieldPerDecimalKg,
        productId,
        active,
      } = req.body;

      if (!code || !name || !category || !variety) {
        res.status(400).json({ error: "Crop type code, name, category, and variety are required." });
        return;
      }

      const effectiveOrg = organizationId || req.userContext?.organizationId || store.user.organizationId;
      const effectiveBiz = businessId || req.userContext?.businessId || store.user.businessId || store.businesses[0].id;

      const crop = agricultureManager.createCropType({
        organizationId: effectiveOrg,
        businessId: effectiveBiz,
        code,
        name,
        category,
        variety,
        defaultMaturityDays: defaultMaturityDays ? Number(defaultMaturityDays) : undefined,
        standardYieldPerDecimalKg:
          standardYieldPerDecimalKg !== undefined ? Number(standardYieldPerDecimalKg) : undefined,
        productId,
        active: active !== false,
      });

      res.status(201).json(crop);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Update Crop Type
router.put(
  "/crop-types/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const crop = agricultureManager.updateCropType(req.params.id, req.body);
      res.json(crop);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Delete Crop Type
router.delete(
  "/crop-types/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      agricultureManager.deleteCropType(req.params.id);
      res.json({ success: true, message: `Crop type '${req.params.id}' deleted successfully.` });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 4. CROP CYCLES (LIST, CREATE, GET, CLOSE)
// ============================================================================

// List Crop Cycles
router.get(
  "/crop-cycles",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, farmId, plotId, cropTypeId, status, season } = req.query;
      let cycles = [...agricultureManager.cropCycles];

      if (organizationId) cycles = cycles.filter((c) => c.organizationId === organizationId);
      if (businessId) cycles = cycles.filter((c) => c.businessId === businessId);
      if (branchId) cycles = cycles.filter((c) => c.branchId === branchId);
      if (farmId) cycles = cycles.filter((c) => c.farmId === farmId);
      if (plotId) cycles = cycles.filter((c) => c.plotId === plotId);
      if (cropTypeId) cycles = cycles.filter((c) => c.cropTypeId === cropTypeId);
      if (status) cycles = cycles.filter((c) => c.status === status);
      if (season) cycles = cycles.filter((c) => c.season === season);

      const enriched = cycles.map((c) => {
        const crop = agricultureManager.getCropType(c.cropTypeId);
        const farm = agricultureManager.getFarm(c.farmId);
        const plot = agricultureManager.getPlot(c.plotId);
        return {
          ...c,
          cropName: crop?.name,
          cropCategory: crop?.category,
          variety: crop?.variety,
          farmName: farm?.name,
          plotName: plot?.name,
        };
      });

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Get Single Crop Cycle
router.get(
  "/crop-cycles/:id",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const cycle = agricultureManager.getCropCycle(req.params.id);
      if (!cycle) {
        res.status(404).json({ error: `Crop cycle '${req.params.id}' not found.` });
        return;
      }
      if (
        req.session &&
        !req.session.roleName.toLowerCase().includes("super administrator") &&
        req.session.businessId &&
        cycle.businessId !== req.session.businessId
      ) {
        res.status(403).json({
          error: "Forbidden: Principal does not have access to target business unit.",
          code: "BUSINESS_SCOPE_DENIED",
        });
        return;
      }

      const crop = agricultureManager.getCropType(cycle.cropTypeId);
      const farm = agricultureManager.getFarm(cycle.farmId);
      const plot = agricultureManager.getPlot(cycle.plotId);
      const inputs = agricultureManager.cropInputs.filter((i) => i.cropCycleId === cycle.id);
      const harvests = agricultureManager.cropHarvests.filter((h) => h.cropCycleId === cycle.id);

      res.json({
        ...cycle,
        crop,
        farm,
        plot,
        inputsCount: inputs.length,
        harvestsCount: harvests.length,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create Crop Cycle
router.post(
  "/crop-cycles",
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
        cropTypeId,
        farmId,
        plotId,
        season,
        plantingDate,
        expectedHarvestDate,
        plantedArea,
        areaUnit,
        targetYieldQuantityKg,
        wipAccountId,
        status,
        defaultWarehouseId,
        notes,
      } = req.body;

      if (!cropTypeId || !farmId || !plotId || !season || !plantingDate) {
        res.status(400).json({
          error: "cropTypeId, farmId, plotId, season, and plantingDate are mandatory.",
        });
        return;
      }

      const effectiveOrg = organizationId || req.userContext?.organizationId || store.user.organizationId;
      const effectiveBiz = businessId || req.userContext?.businessId || store.user.businessId || store.businesses[0].id;
      const effectiveBranch = branchId || req.userContext?.branchId || store.user.branchId || store.branches[0].id;
      const createdBy = req.userContext?.id || store.user.id;

      const cycle = agricultureManager.createCropCycle({
        organizationId: effectiveOrg,
        businessId: effectiveBiz,
        branchId: effectiveBranch,
        cropTypeId,
        farmId,
        plotId,
        season,
        plantingDate,
        expectedHarvestDate,
        plantedArea: plantedArea !== undefined ? Number(plantedArea) : undefined,
        areaUnit,
        targetYieldQuantityKg: targetYieldQuantityKg !== undefined ? Number(targetYieldQuantityKg) : undefined,
        wipAccountId,
        status,
        defaultWarehouseId,
        notes,
        createdBy,
      });

      res.status(201).json(cycle);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Start Cultivation for Planned Crop Cycle
router.post(
  "/crop-cycles/:id/start",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const actorId = req.userContext?.id || store.user.id;
      const cycle = agricultureManager.startCropCycle(req.params.id, actorId);
      res.json({
        success: true,
        message: `Cultivation started for crop cycle '${cycle.cycleNumber}'.`,
        cycle,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// Close Crop Cycle (Verify WIP balance = 0 after full harvest)
router.post(
  "/crop-cycles/:id/close",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const closedBy = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;

      const result = agricultureManager.closeCropCycle(req.params.id, closedBy, actorName);
      res.json({
        success: true,
        message: `Crop cycle '${result.cycle.cycleNumber}' successfully closed.`,
        cycle: result.cycle,
        remainingWipVariance: result.remainingWipVariance,
        varianceJournal: result.varianceJournal,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 5. CROP INPUTS (LIST, CREATE under Cycle)
// ============================================================================

// List Inputs for Crop Cycle
router.get(
  "/crop-cycles/:id/inputs",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const cycle = agricultureManager.getCropCycle(req.params.id);
      if (!cycle) {
        res.status(404).json({ error: `Crop cycle '${req.params.id}' not found.` });
        return;
      }
      const inputs = agricultureManager.cropInputs.filter((i) => i.cropCycleId === cycle.id);
      res.json(inputs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create Input for Crop Cycle (Idempotency Handled)
router.post(
  "/crop-cycles/:id/inputs",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const cycle = agricultureManager.getCropCycle(req.params.id);
      if (!cycle) {
        res.status(404).json({ error: `Crop cycle '${req.params.id}' not found.` });
        return;
      }

      const {
        inputType,
        applicationDate,
        productId,
        warehouseId,
        batchId,
        quantity,
        unit,
        unitCost,
        totalCost,
        settlementType,
        creditAccountId,
        vendorId,
        labourHeadcount,
        description,
      } = req.body;

      if (!inputType || !applicationDate || quantity === undefined || !unit || !settlementType || !description) {
        res.status(400).json({
          error: "inputType, applicationDate, quantity, unit, settlementType, and description are required.",
        });
        return;
      }

      const createdBy = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;

      const result = agricultureManager.logCropInput({
        organizationId: cycle.organizationId,
        businessId: cycle.businessId,
        branchId: cycle.branchId,
        cropCycleId: cycle.id,
        inputType,
        applicationDate,
        productId,
        warehouseId,
        batchId,
        quantity: Number(quantity),
        unit,
        unitCost: unitCost !== undefined ? Number(unitCost) : undefined,
        totalCost: totalCost !== undefined ? Number(totalCost) : undefined,
        settlementType,
        creditAccountId,
        vendorId,
        labourHeadcount: labourHeadcount ? Number(labourHeadcount) : undefined,
        description,
        createdBy,
        actorName,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 6. CROP CYCLE COST BREAKDOWN
// ============================================================================

router.get(
  "/crop-cycles/:id/cost-breakdown",
  optionalAuth,
  (req: Request, res: Response): void => {
    try {
      const breakdown = agricultureManager.getCropCycleCostBreakdown(req.params.id);
      res.json(breakdown);
    } catch (error: any) {
      res.status(404).json({ error: error.message });
    }
  }
);

// ============================================================================
// 7. HARVESTS (LIST, CREATE with V4 Integration & DR 1400 / CR 1450 WIP)
// ============================================================================

// List Harvests
router.get(
  "/harvests",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const { organizationId, businessId, branchId, cropCycleId, qualityGrade, status } = req.query;
      let harvests = [...agricultureManager.cropHarvests];

      if (organizationId) harvests = harvests.filter((h) => h.organizationId === organizationId);
      if (businessId) harvests = harvests.filter((h) => h.businessId === businessId);
      if (branchId) harvests = harvests.filter((h) => h.branchId === branchId);
      if (cropCycleId) harvests = harvests.filter((h) => h.cropCycleId === cropCycleId);
      if (qualityGrade) harvests = harvests.filter((h) => h.qualityGrade === qualityGrade);
      if (status) harvests = harvests.filter((h) => h.status === status);

      const enriched = harvests.map((h) => {
        const cycle = agricultureManager.getCropCycle(h.cropCycleId);
        const crop = cycle ? agricultureManager.getCropType(cycle.cropTypeId) : null;
        const warehouse = store.warehouses.find((w) => w.id === h.destinationWarehouseId);
        return {
          ...h,
          cycleNumber: cycle?.cycleNumber,
          cropName: crop?.name,
          warehouseName: warehouse?.name,
        };
      });

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Create / Post Harvest (Idempotency Handled)
router.post(
  "/harvests",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  enforceScope("branch"),
  (req: Request, res: Response): void => {
    try {
      const {
        cropCycleId,
        harvestDate,
        quantityHarvestedKg,
        wasteQuantityKg,
        qualityGrade,
        destinationWarehouseId,
        costToTransfer,
        notes,
      } = req.body;

      if (!cropCycleId || !harvestDate || quantityHarvestedKg === undefined || !destinationWarehouseId) {
        res.status(400).json({
          error: "cropCycleId, harvestDate, quantityHarvestedKg, and destinationWarehouseId are mandatory.",
        });
        return;
      }

      const cycle = agricultureManager.getCropCycle(cropCycleId);
      if (!cycle) {
        res.status(404).json({ error: `Crop cycle '${cropCycleId}' not found.` });
        return;
      }

      const createdBy = req.userContext?.id || store.user.id;
      const actorName = req.userContext?.displayName || store.user.displayName;

      const result = agricultureManager.recordHarvest({
        organizationId: cycle.organizationId,
        businessId: cycle.businessId,
        branchId: cycle.branchId,
        cropCycleId: cycle.id,
        harvestDate,
        quantityHarvestedKg: Number(quantityHarvestedKg),
        wasteQuantityKg: wasteQuantityKg !== undefined ? Number(wasteQuantityKg) : undefined,
        qualityGrade,
        destinationWarehouseId,
        costToTransfer: costToTransfer !== undefined ? Number(costToTransfer) : undefined,
        notes,
        createdBy,
        actorName,
      });

      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

// ============================================================================
// 8. ANALYTICS (YIELD ANALYSIS & PLOT UTILIZATION)
// ============================================================================

// Yield Analysis
router.get(
  "/analytics/yield-analysis",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const effectiveBiz =
        (req.query.businessId as string) ||
        req.userContext?.businessId ||
        store.user.businessId ||
        store.businesses[0].id;

      const analysis = agricultureManager.getYieldAnalysis(effectiveBiz);
      res.json(analysis);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Plot Utilization
router.get(
  "/analytics/plot-utilization",
  optionalAuth,
  enforceScope("organization"),
  enforceScope("business"),
  (req: Request, res: Response): void => {
    try {
      const effectiveBiz =
        (req.query.businessId as string) ||
        req.userContext?.businessId ||
        store.user.businessId ||
        store.businesses[0].id;

      const utilization = agricultureManager.getPlotUtilization(effectiveBiz);
      res.json(utilization);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

export default router;
