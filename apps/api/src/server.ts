import { pino } from "pino";
import { createApp } from "./app.js";
import { parseEnv } from "./config/env.js";
import { createConnections } from "./infrastructure/connections.js";
import { createShutdown } from "./shutdown.js";

const config = parseEnv(process.env);
const logger = pino({ level: config.LOG_LEVEL });
const connections = createConnections(config, logger);
const server = createApp(config, logger, connections.checks).listen(
  config.PORT,
  () => {
    logger.info({ port: config.PORT }, "API listening");
  },
);

const shutdown = createShutdown(server, connections, logger);
server.on("error", (error: NodeJS.ErrnoException) => {
  logger.fatal({ code: error.code }, "HTTP server error");
  process.exitCode = 1;
  shutdown();
});
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
