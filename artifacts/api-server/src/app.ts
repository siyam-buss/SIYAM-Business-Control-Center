import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes/index";
import { logger } from "./lib/logger";
import { idempotencyMiddleware } from "./middlewares/idempotencyMiddleware";
import { errorHandler } from "./middlewares/errorHandler";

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

// Mount both standard /api and versioned /api/v1 for API versioning compliance
app.use("/api/v1", router);
app.use("/api", router);

// Centralized Error Handling Middleware (replaces unhandled HTML 500s with structured JSON)
app.use(errorHandler);

export default app;
