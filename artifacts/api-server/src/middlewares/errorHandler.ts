import { Request, Response, NextFunction } from "express";

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction): void {
  if (err?.name === "ZodError" && Array.isArray(err?.issues)) {
    res.status(400).json({
      error: "Request validation failed",
      code: "VALIDATION_ERROR",
      details: err.issues.map((i: any) => ({
        path: Array.isArray(i.path) ? i.path.join(".") : String(i.path),
        message: i.message,
        code: i.code,
      })),
    });
    return;
  }

  const message = err.message || "An unexpected internal server error occurred.";

  if (message.includes("append-only")) {
    res.status(403).json({
      error: message,
      code: "AUDIT_APPEND_ONLY",
    });
    return;
  }

  if (message.includes("Double-entry violation") || message.includes("Cannot post transaction")) {
    res.status(400).json({
      error: message,
      code: "ACCOUNTING_VALIDATION_ERROR",
    });
    return;
  }

  if (message.includes("Segregation of duties violation")) {
    res.status(403).json({
      error: message,
      code: "MAKER_CHECKER_VIOLATION",
    });
    return;
  }

  if (message.includes("immutable") || message.includes("cannot be altered or deleted")) {
    res.status(409).json({
      error: message,
      code: "RECORD_IMMUTABLE",
    });
    return;
  }

  res.status(err.status || err.statusCode || 500).json({
    error: message,
    code: err.code || "INTERNAL_SERVER_ERROR",
  });
}
