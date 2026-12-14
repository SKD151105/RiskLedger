import { Redis } from "ioredis";
import { Pool } from "pg";
import type { Logger } from "pino";
import type { Config } from "../config/env.js";
import type { DependencyChecks } from "./readiness.js";

const timeoutMs = 800;

export function createConnections(config: Config, logger: Logger) {
  let stopping = false;
  const pool = new Pool({
    host: config.POSTGRES_HOST,
    port: config.POSTGRES_PORT,
    user: config.POSTGRES_USER,
    password: config.POSTGRES_PASSWORD,
    database: "riskledger",
    connectionTimeoutMillis: timeoutMs,
    query_timeout: timeoutMs,
    max: 5,
  });
  pool.on("error", () =>
    logger.warn({ dependency: "database" }, "Idle connection error"),
  );

  function redis(dependency: string, host: string, port: number) {
    const client = new Redis({
      host,
      port,
      family: host.includes(":") ? 6 : 4,
      connectTimeout: timeoutMs,
      socketTimeout: timeoutMs,
      commandTimeout: timeoutMs,
      enableOfflineQueue: false,
      autoResendUnfulfilledCommands: false,
      maxRetriesPerRequest: 0,
      retryStrategy: (attempt) =>
        stopping ? null : Math.min(attempt * 250, 3000),
    });
    client.on("error", () =>
      logger.warn({ dependency }, "Redis connection error"),
    );
    return client;
  }

  const queue = redis(
    "queueRedis",
    config.REDIS_QUEUE_HOST,
    config.REDIS_QUEUE_PORT,
  );
  const cache = redis(
    "cacheRedis",
    config.REDIS_CACHE_HOST,
    config.REDIS_CACHE_PORT,
  );
  const checks: DependencyChecks = {
    database: () => pool.query("SELECT 1"),
    queueRedis: () => queue.ping(),
    cacheRedis: () => cache.ping(),
  };

  return {
    checks,
    stopRetries() {
      stopping = true;
      for (const client of [queue, cache]) {
        if (client.status !== "ready") client.disconnect();
      }
    },
    close() {
      stopping = true;
      queue.disconnect();
      cache.disconnect();
      return pool.end();
    },
  };
}
