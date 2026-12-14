import { pino } from "pino";
import { createApp } from "./app.js";
import { parseEnv } from "./config/env.js";

const config = parseEnv(process.env);
const logger = pino({ level: config.LOG_LEVEL });
const server = createApp(config, logger).listen(config.PORT, () => {
  logger.info({ port: config.PORT }, "API listening");
});
server.on("error", (error: NodeJS.ErrnoException) => {
  logger.fatal({ code: error.code }, "HTTP server error");
  process.exitCode = 1;
});

function shutdown() {
  if (!server.listening) return;
  logger.info("Draining HTTP requests");
  const timeout = setTimeout(() => {
    logger.warn("Closing remaining connections");
    server.closeAllConnections();
  }, 10000).unref();
  server.close(() => {
    clearTimeout(timeout);
    logger.info("HTTP server closed");
  });
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
