import express from "express";
import { pino } from "pino";
import request from "supertest";
import { expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { parseEnv } from "../src/config/env.js";
import { AppError, handleError } from "../src/middleware/errors.js";
import { requestContext } from "../src/middleware/request.js";

const config = parseEnv({
  NODE_ENV: "production",
  CORS_ORIGINS: "https://example.org",
});
const app = createApp(config, pino({ level: "silent" }));
const live = "/api/v1/health/live";

it("reports liveness and generates a request ID", async () => {
  await request(app)
    .get(live)
    .expect("X-Request-ID", /^[a-f0-9-]{36}$/)
    .expect("X-Content-Type-Options", "nosniff")
    .expect(200, { status: "ok" });
});
it("withholds readiness while checks are pending", async () => {
  await request(app)
    .get("/api/v1/health/ready")
    .expect(503, {
      status: "not_ready",
      checks: { database: "pending", redis: "pending" },
    });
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
  expect(() => parseEnv({ PORT: "secret", CORS_ORIGINS: "*" })).toThrow(
    "Invalid configuration for PORT, CORS_ORIGINS",
  );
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
  expect(logs).not.toMatch(/secret|authorization|stack/i);
});
it("accepts the default development CORS origin", () => {
  expect(
    parseEnv({
      CORS_ORIGINS: "http://localhost:5173",
    }).CORS_ORIGINS,
  ).toEqual(["http://localhost:5173"]);
});

it("accepts multiple comma-separated CORS origins", () => {
  expect(
    parseEnv({
      CORS_ORIGINS: "http://localhost:5173, https://example.com",
    }).CORS_ORIGINS,
  ).toEqual(["http://localhost:5173", "https://example.com"]);
});
