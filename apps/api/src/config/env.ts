import { z } from "zod";

const origin = z.string().refine((value) => {
  const url = URL.parse(value);

  return (
    url !== null &&
    ["http:", "https:"].includes(url.protocol) &&
    url.origin === value
  );
}, "Expected a valid HTTP or HTTPS origin");
const environment = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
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
});
export type Config = z.infer<typeof environment>;

export function parseEnv(input: NodeJS.ProcessEnv): Config {
  const result = environment.safeParse(input);
  if (!result.success) {
    const keys = result.error.issues.map((issue) => issue.path[0]);
    throw new Error("Invalid configuration for " + keys.join(", "));
  }
  return result.data;
}
