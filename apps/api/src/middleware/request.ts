import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import type { Logger } from "pino";

declare module "express-serve-static-core" {
  interface Request {
    id: string;
    log: Logger;
  }
}

export function requestContext(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const incoming = req.get("x-request-id");
    req.id =
      incoming && /^[a-zA-Z0-9_-]{1,64}$/.test(incoming)
        ? incoming
        : randomUUID();
    res.setHeader("X-Request-ID", req.id);
    req.log = logger.child({ requestId: req.id });
    const start = performance.now();
    res.once("close", () => {
      const metadata = {
        method: req.method,
        route: typeof req.route?.path === "string" ? req.route.path : undefined,
        durationMs: Math.round(performance.now() - start),
      };
      if (res.writableFinished) {
        req.log.info(
          { ...metadata, status: res.statusCode },
          "Request completed",
        );
      } else {
        req.log.warn(metadata, "Request aborted");
      }
    });
    next();
  };
}
