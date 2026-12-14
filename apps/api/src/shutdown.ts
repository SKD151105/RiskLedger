import type { Server } from "node:http";
import type { Logger } from "pino";

interface Resources {
  stopRetries(): void;
  close(): Promise<void>;
}

export function createShutdown(
  server: Server,
  resources: Resources,
  logger: Logger,
) {
  let stopping = false;
  return function shutdown() {
    if (stopping) return;
    stopping = true;
    resources.stopRetries();
    logger.info("Draining HTTP requests");

    // Reserve the last second of the ten-second budget for resource cleanup.
    const drain = setTimeout(() => server.closeAllConnections(), 9000).unref();
    const deadline = setTimeout(() => {
      logger.fatal("Shutdown deadline exceeded");
      process.exit(1);
    }, 10000).unref();

    server.close(async () => {
      clearTimeout(drain);
      try {
        await resources.close();
        clearTimeout(deadline);
        logger.info("HTTP server and dependencies closed");
      } catch {
        logger.error("Dependency cleanup failed");
        process.exitCode = 1;
      }
    });
  };
}
