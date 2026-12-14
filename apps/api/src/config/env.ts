import { z } from "zod";

const origin = z.string().refine((value) => {
  const url = URL.parse(value);

  return (
    url !== null &&
    ["http:", "https:"].includes(url.protocol) &&
    url.origin === value
  );
}, "Expected a valid HTTP or HTTPS origin");
const host = z.union([z.hostname(), z.ipv4(), z.ipv6()]).default("127.0.0.1");
const port = z.coerce.number().int().min(1).max(65535);
const environment = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test"])
      .default("development"),
    PORT: port.default(3000),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    CORS_ORIGINS: z
      .string()
      .default("")
      .transform((value) =>
        value
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      )
      .pipe(z.array(origin)),
    POSTGRES_USER: z.string().trim().min(1),
    POSTGRES_PASSWORD: z.string().refine((value) => value.trim().length > 0),
    POSTGRES_HOST: host,
    POSTGRES_PORT: port.default(5432),
    REDIS_QUEUE_HOST: host,
    REDIS_QUEUE_PORT: port.default(6379),
    REDIS_CACHE_HOST: host,
    REDIS_CACHE_PORT: port.default(6380),
  })
  .refine(
    (config) =>
      config.REDIS_QUEUE_HOST !== config.REDIS_CACHE_HOST ||
      config.REDIS_QUEUE_PORT !== config.REDIS_CACHE_PORT,
    { path: ["REDIS_CACHE_PORT"], message: "Use separate Redis endpoints" },
  );
export type Config = z.infer<typeof environment>;

export function parseEnv(input: NodeJS.ProcessEnv): Config {
  const result = environment.safeParse(input);
  if (!result.success) {
    const keys = result.error.issues.map((issue) => issue.path[0]);
    throw new Error("Invalid configuration for " + keys.join(", "));
  }
  return result.data;
}
