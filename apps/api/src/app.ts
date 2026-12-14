import express from "express";
import helmet from "helmet";
import cors from "cors";
import type { Logger } from "pino";
import type { Config } from "./config/env.js";
import { requestContext } from "./middleware/request.js";
import { AppError, handleError } from "./middleware/errors.js";
import {
  createReadiness,
  type DependencyChecks,
} from "./infrastructure/readiness.js";

export function createApp(
  config: Config,
  logger: Logger,
  checks: DependencyChecks,
) {
  const app = express();
  app.disable("etag");
  const readiness = createReadiness(checks);
  app.use(requestContext(logger));
  app.use(helmet());
  app.use(
    cors({ origin: config.CORS_ORIGINS, exposedHeaders: ["X-Request-ID"] }),
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/v1/health/live", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ status: "ok" });
  });
  app.get("/api/v1/health/ready", async (_req, res) => {
    const result = await readiness();
    res
      .set("Cache-Control", "no-store")
      .status(result.status === "not_ready" ? 503 : 200)
      .json(result);
  });
  app.use((_req, _res, next) =>
    next(new AppError(404, "NOT_FOUND", "Route not found")),
  );
  app.use(handleError);
  return app;
}
