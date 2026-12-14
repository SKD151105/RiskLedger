import express from "express";
import { pino } from "pino";
import request from "supertest";
import { expect, it, vi } from "vitest";
import { once } from "node:events";
import { get } from "node:http";
import { createApp } from "../src/app.js";
import { parseEnv } from "../src/config/env.js";
import { AppError, handleError } from "../src/middleware/errors.js";
import { requestContext } from "../src/middleware/request.js";

const credentials = { POSTGRES_USER: "test", POSTGRES_PASSWORD: "test" };
const config = parseEnv({
  ...credentials,
  NODE_ENV: "production",
  CORS_ORIGINS: "https://example.org",
});
const logger = pino({ level: "silent" });
const healthy = {
  database: async () => 1,
  queueRedis: async () => "PONG",
  cacheRedis: async () => "PONG",
};
const app = createApp(config, logger, healthy);
const live = "/api/v1/health/live";
const ready = "/api/v1/health/ready";

it("reports liveness and generates a request ID", async () => {
  await request(app)
    .get(live)
    .expect("X-Request-ID", /^[a-f0-9-]{36}$/)
    .expect("X-Content-Type-Options", "nosniff")
    .expect("Cache-Control", "no-store")
    .expect(200, { status: "ok" });
});
it("reports readiness when all dependencies are healthy", async () => {
  await request(app)
    .get(ready)
    .expect(200, {
      status: "ready",
      checks: { database: "up", queueRedis: "up", cacheRedis: "up" },
    });
});
it.each([
  ["database", 503, "not_ready"],
  ["queueRedis", 503, "not_ready"],
  ["cacheRedis", 200, "degraded"],
] as const)("handles an unavailable %s", async (key, code, status) => {
  const fixture = createApp(config, logger, {
    ...healthy,
    [key]: async () => {
      throw new Error("secret");
    },
  });
  await request(fixture)
    .get(ready)
    .expect(code, {
      status,
      checks: {
        database: "up",
        queueRedis: "up",
        cacheRedis: "up",
        [key]: "down",
      },
    });
});
it("keeps liveness independent of every probe", async () => {
  const offline = vi.fn().mockRejectedValue(new Error("offline"));
  const fixture = createApp(config, logger, {
    database: offline,
    queueRedis: offline,
    cacheRedis: offline,
  });
  await request(fixture).get(live).expect(200, { status: "ok" });
  expect(offline).not.toHaveBeenCalled();
});
it("propagates the ID in JSON errors and headers", async () => {
  await request(app)
    .get("/missing")
    .set("X-Request-ID", "test-42")
    .expect("X-Request-ID", "test-42")
    .expect(404, {
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
        requestId: "test-42",
      },
    });
});
it("rejects malformed JSON before routing", async () => {
  const response = await request(app)
    .post("/missing")
    .type("json")
    .send('{"secret":')
    .expect(400);
  expect(response.body.error.code).toBe("INVALID_JSON");
  expect(response.text).not.toContain("secret");
});
it("bounds JSON payloads", async () => {
  await request(app)
    .post("/missing")
    .send({ value: "x".repeat(102400) })
    .expect(413);
});
it("allows only configured origins", async () => {
  await request(app)
    .get(live)
    .set("Origin", "https://example.org")
    .expect("Access-Control-Allow-Origin", "https://example.org");
  const denied = await request(app)
    .get(live)
    .set("Origin", "https://other.org");
  expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
});
it("rejects invalid configuration without echoing values", () => {
  expect(() =>
    parseEnv({ ...credentials, PORT: "secret", CORS_ORIGINS: "*" }),
  ).toThrow("Invalid configuration for PORT, CORS_ORIGINS");
});
it("handles async failures and keeps production responses and logs free of sensitive inputs", async () => {
  let logs = "";
  const logger = pino(
    {},
    {
      write(line) {
        logs += line;
      },
    },
  );
  const fixture = express();
  fixture.set("env", config.NODE_ENV);
  fixture.use(requestContext(logger));
  fixture.get("/conflict", async () => {
    throw new AppError(409, "CONFLICT", "Conflict");
  });
  fixture.get("/failure", async () => {
    throw new Error("secret database failure");
  });
  fixture.use(handleError);
  const conflict = await request(fixture).get("/conflict").expect(409);
  expect(conflict.body.error.code).toBe("CONFLICT");
  await request(fixture)
    .get("/failure?token=secret")
    .set("Authorization", "Bearer secret")
    .set("X-Request-ID", "trace1")
    .expect(500, {
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        requestId: "trace1",
      },
    });
  expect(logs).toContain('"requestId":"trace1"');
  expect(logs).toContain('"kind":"unexpected"');
  expect(logs).toContain('"route":"/failure"');
  expect(logs.match(/Request completed/g)).toHaveLength(2);
  expect(logs).not.toMatch(/secret|authorization|stack/i);
});
it("accepts the default development CORS origin", () => {
  expect(
    parseEnv({
      ...credentials,
      CORS_ORIGINS: "http://localhost:5173",
    }).CORS_ORIGINS,
  ).toEqual(["http://localhost:5173"]);
});

it("accepts multiple comma-separated CORS origins", () => {
  expect(
    parseEnv({
      ...credentials,
      CORS_ORIGINS: "http://localhost:5173, https://example.com",
    }).CORS_ORIGINS,
  ).toEqual(["http://localhost:5173", "https://example.com"]);
});

it("logs a disconnected client once with only the route template", async () => {
  const lines: string[] = [];
  const fixture = express();
  fixture.use(
    requestContext(
      pino(
        {},
        {
          write(line) {
            lines.push(line);
          },
        },
      ),
    ),
  );
  fixture.get("/items/:id", (_req, res) => res.write("partial"));
  const server = fixture.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("Missing port");
    const client = get(
      "http://127.0.0.1:" + address.port + "/items/secret?token=secret",
      (res) => res.destroy(),
    );
    await once(client, "close");
    await vi.waitFor(() => expect(lines).toHaveLength(1));
    expect(lines[0]).toContain("Request aborted");
    expect(lines[0]).toContain("/items/:id");
    expect(lines[0]).not.toContain("secret");
  } finally {
    server.close();
  }
});

it.each([
  { POSTGRES_PASSWORD: " " },
  { POSTGRES_USER: "" },
  { POSTGRES_HOST: "postgres://secret@host" },
  { POSTGRES_PORT: "0" },
  { REDIS_QUEUE_HOST: "" },
  { REDIS_QUEUE_PORT: "65536" },
  { REDIS_CACHE_PORT: "6379" },
])("rejects invalid connection settings %#", (input) => {
  expect(() => parseEnv({ ...credentials, ...input })).toThrow(
    /^Invalid configuration for [A-Z_]+$/,
  );
});
