import express, { type Express } from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes/index";
import { logger } from "./lib/logger";
import { idempotencyMiddleware } from "./middlewares/idempotencyMiddleware";
import { errorHandler } from "./middlewares/errorHandler";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Idempotency Middleware for mutating commands
app.use(idempotencyMiddleware);

// Health endpoints for Cloud Run / GCP load balancer probes
app.get(["/healthz", "/health", "/ready", "/readiness", "/livez"], (_req, res) => {
  res.status(200).json({ status: "ok", version: "1.0.0" });
});

// Mount both standard /api and versioned /api/v1 for API versioning compliance
app.use("/api/v1", router);
app.use("/api", router);

// Serve static frontend assets for full-stack deployment
const possibleDistPaths = [
  path.resolve(process.cwd(), "dist"),
  path.resolve(process.cwd(), "artifacts/siyam-control-center/dist"),
  path.resolve(__dirname, "../../siyam-control-center/dist"),
  path.resolve(__dirname, "../../../dist"),
  path.resolve(__dirname, "../dist"),
  "/app/applet/dist",
  "/app/applet/artifacts/siyam-control-center/dist",
];
const staticDir = possibleDistPaths.find((p) => fs.existsSync(p));

if (staticDir) {
  app.use(express.static(staticDir));
  app.use((req, res, next) => {
    if ((req.method !== "GET" && req.method !== "HEAD") || req.path.startsWith("/api")) {
      return next();
    }
    const indexPath = path.join(staticDir, "index.html");
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      next();
    }
  });
}

// Centralized Error Handling Middleware (replaces unhandled HTML 500s with structured JSON)
app.use(errorHandler);

export default app;
