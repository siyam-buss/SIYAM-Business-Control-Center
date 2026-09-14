import { Router, type IRouter } from "express";
import { ReadinessCheckResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/readiness", (_req, res) => {
  const data = ReadinessCheckResponse.parse({
    status: "ready",
    database: "ok",
    version: "1.0.0",
  });
  res.json(data);
});

export default router;
