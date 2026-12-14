import { once } from "node:events";
import { createServer } from "node:http";
import { pino } from "pino";
import { expect, it, vi } from "vitest";
import { createReadiness } from "../src/infrastructure/readiness.js";
import { createShutdown } from "../src/shutdown.js";

it("probes concurrently, bounds timeouts and shares an outstanding command", async () => {
  vi.useFakeTimers();
  try {
    let release!: () => void;
    const stalled = new Promise<void>((resolve) => {
      release = resolve;
    });
    const database = vi.fn(() => stalled);
    const ping = vi.fn(async () => "PONG");
    const check = createReadiness({
      database,
      queueRedis: ping,
      cacheRedis: ping,
    });
    const first = check();
    const second = check();
    await vi.advanceTimersByTimeAsync(1);
    expect(database).toHaveBeenCalledTimes(1);
    expect(ping).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1999);
    for (const response of [await first, await second, await check()]) {
      expect(response).toEqual({
        status: "not_ready",
        checks: { database: "down", queueRedis: "up", cacheRedis: "up" },
      });
    }
    expect(database).toHaveBeenCalledTimes(1);
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect((await check()).status).toBe("ready");
    expect(database).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});

it("drains requests before closing resources once across repeated signals", async () => {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const resources = { stopRetries: vi.fn(), close: vi.fn(async () => {}) };
  const shutdown = createShutdown(server, resources, pino({ level: "silent" }));
  try {
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("Missing port");
    const response = fetch("http://127.0.0.1:" + address.port, {
      headers: { connection: "close" },
    });
    const [, res] = await once(server, "request");
    shutdown();
    shutdown();
    expect(server.listening).toBe(false);
    expect(resources.stopRetries).toHaveBeenCalledTimes(1);
    expect(resources.close).not.toHaveBeenCalled();
    res.end("done");
    expect(await (await response).text()).toBe("done");
    await vi.waitFor(() => expect(resources.close).toHaveBeenCalledTimes(1));
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
