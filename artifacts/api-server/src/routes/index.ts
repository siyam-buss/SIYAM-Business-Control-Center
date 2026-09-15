import { Router, type IRouter } from "express";
import healthRouter from "./health";
import readinessRouter from "./readiness";
import authRouter from "./auth";
import organizationsRouter from "./organizations";
import businessesRouter from "./businesses";
import branchesRouter from "./branches";
import warehousesRouter from "./warehouses";
import rolesRouter from "./roles";
import accountingRouter from "./accounting";
import auditRouter from "./audit";
import approvalsRouter from "./approvals";
import systemRouter from "./system";
import catalogRouter from "./catalog";
import pricingRouter from "./pricing";
import partiesRouter from "./parties";
import salesRouter from "./sales";

const router: IRouter = Router();

router.use(healthRouter);
router.use(readinessRouter);
router.use(authRouter);
router.use(organizationsRouter);
router.use(businessesRouter);
router.use(branchesRouter);
router.use(warehousesRouter);
router.use(rolesRouter);
router.use(accountingRouter);
router.use(auditRouter);
router.use(approvalsRouter);
router.use(systemRouter);
router.use(catalogRouter);
router.use(pricingRouter);
router.use(partiesRouter);
router.use(salesRouter);

export default router;
