import app from "./app";
import { logger } from "./lib/logger";

function determineInitialPort(): number {
  // 1. If DEFAULT_APP_PORT is explicitly specified (e.g. by AI Studio container),
  // Nginx binds to NGINX_PORT (8080) and proxies to DEFAULT_APP_PORT (3000).
  if (process.env["DEFAULT_APP_PORT"]) {
    return Number(process.env["DEFAULT_APP_PORT"]) || 3000;
  }
  // 2. If NGINX_PORT is set and matches PORT, Nginx is bound to that port, so the Node app must bind to 3000.
  if (process.env["NGINX_PORT"] && process.env["PORT"] === process.env["NGINX_PORT"]) {
    return 3000;
  }
  // 3. Otherwise (e.g. standalone Cloud Run where Cloud Run routes to PORT directly), use PORT.
  const rawPort = process.env["PORT"] || "3000";
  return Number(rawPort) || 3000;
}

const initialPort = determineInitialPort();

function startServer(port: number, attempt = 1) {
  const server = app.listen(port, "0.0.0.0", () => {
    logger.info({ port, env: process.env.NODE_ENV }, `Server successfully listening on 0.0.0.0:${port}`);
  });

  server.on("error", (err: NodeJS.ErrnoException) => {
    if (err.code === "EADDRINUSE") {
      logger.warn({ port, err: err.message }, `Port ${port} already in use`);
      if (attempt === 1) {
        // If port 8080 failed with EADDRINUSE, fallback to port 3000 (and vice versa)
        const altPort = port === 3000 ? (Number(process.env["PORT"]) || 8080) : 3000;
        if (altPort !== port) {
          logger.info(`Retrying on alternative port ${altPort}...`);
          return startServer(altPort, 2);
        }
      }
    }
    logger.error({ err, port }, "Fatal error starting HTTP server");
    process.exit(1);
  });

  return server;
}

startServer(initialPort);
