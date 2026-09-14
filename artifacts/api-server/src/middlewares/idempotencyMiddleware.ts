import { Request, Response, NextFunction } from "express";
import { store, IdempotencyRecord } from "../data/store";

export function idempotencyMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Only apply to mutating requests
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    next();
    return;
  }

  const rawKey = req.headers["idempotency-key"] || req.headers["Idempotency-Key"] || req.headers["x-idempotency-key"];
  if (!rawKey || typeof rawKey !== "string" || !rawKey.trim()) {
    next();
    return;
  }

  const key = rawKey.trim();
  const existing = store.idempotencyRecords.get(key);

  if (existing) {
    if (existing.status === "COMPLETED") {
      res.setHeader("X-Idempotent-Replay", "true");
      res.status(existing.responseStatus || 200).json(existing.responseBody);
      return;
    }
    if (existing.status === "PROCESSING") {
      res.status(409).json({
        error: "A mutation with this Idempotency-Key is currently in progress.",
        code: "IDEMPOTENCY_IN_PROGRESS",
      });
      return;
    }
  }

  // Record as PROCESSING
  const record: IdempotencyRecord = {
    key,
    endpoint: req.originalUrl,
    status: "PROCESSING",
    createdAt: new Date(),
  };
  store.idempotencyRecords.set(key, record);

  // Hook into response to record completion
  const originalJson = res.json.bind(res);
  const originalSend = res.send.bind(res);

  res.json = function (body: any) {
    record.status = "COMPLETED";
    record.responseStatus = res.statusCode;
    record.responseBody = body;
    store.idempotencyRecords.set(key, record);
    return originalJson(body);
  };

  res.send = function (body: any) {
    record.status = "COMPLETED";
    record.responseStatus = res.statusCode;
    try {
      record.responseBody = typeof body === "string" ? JSON.parse(body) : body;
    } catch {
      record.responseBody = body;
    }
    store.idempotencyRecords.set(key, record);
    return originalSend(body);
  };

  next();
}
