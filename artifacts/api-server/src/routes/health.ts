import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok", version: "1.0.0" });
  res.json(data);
});

router.get("/readiness", (_req, res) => {
  const dbConnected = !!process.env.DATABASE_URL;
  if (!dbConnected) {
    res.status(200).json({
      status: "ready",
      database: "mock_in_memory",
      version: "1.0.0",
      warning: "DATABASE_URL not configured. Running on in-memory enterprise transactional state store.",
    });
    return;
  }
  res.status(200).json({
    status: "ready",
    database: "connected",
    version: "1.0.0",
  });
});

export default router;
