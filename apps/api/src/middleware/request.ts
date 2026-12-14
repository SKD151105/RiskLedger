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
    res.once("finish", () => {
      req.log.info(
        {
          method: req.method,
          status: res.statusCode,
          durationMs: Math.round(performance.now() - start),
        },
        "Request completed",
      );
    });
    next();
  };
}
