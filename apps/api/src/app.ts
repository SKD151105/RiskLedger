import express from "express";
import helmet from "helmet";
import cors from "cors";
import type { Logger } from "pino";
import type { Config } from "./config/env.js";
import { requestContext } from "./middleware/request.js";
import { AppError, handleError } from "./middleware/errors.js";

export function createApp(config: Config, logger: Logger) {
  const app = express();
  app.use(requestContext(logger));
  app.use(helmet());
  app.use(
    cors({ origin: config.CORS_ORIGINS, exposedHeaders: ["X-Request-ID"] }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/v1/health/live", (_req, res) => {
    res.json({ status: "ok" });
  });
  app.get("/api/v1/health/ready", (_req, res) => {
    res.status(503).json({
      status: "not_ready",
      checks: { database: "pending", redis: "pending" },
    });
  });
  app.use((_req, _res, next) =>
    next(new AppError(404, "NOT_FOUND", "Route not found")),
  );
  app.use(handleError);
  return app;
}
