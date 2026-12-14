import { pino } from "pino";
import { expect, it, vi } from "vitest";
import { parseEnv } from "../src/config/env.js";
import { createConnections } from "../src/infrastructure/connections.js";
import { createReadiness } from "../src/infrastructure/readiness.js";

it("queries PostgreSQL, pings both Redis instances and closes the clients", async () => {
  const connections = createConnections(
    parseEnv(process.env),
    pino({ level: "silent" }),
  );
  const readiness = createReadiness(connections.checks);
  try {
    await vi.waitFor(
      async () => expect((await readiness()).status).toBe("ready"),
      { timeout: 5000, interval: 100 },
    );
  } finally {
    connections.stopRetries();
    await connections.close();
  }
  expect((await readiness()).checks).toEqual({
    database: "down",
    queueRedis: "down",
    cacheRedis: "down",
  });
}, 10000);
