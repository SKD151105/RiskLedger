type Probe = () => Promise<unknown>;

export interface DependencyChecks {
  database: Probe;
  queueRedis: Probe;
  cacheRedis: Probe;
}

// Share an outstanding probe, even if its HTTP deadline has elapsed.
// The drivers also bound the underlying network operations.
function bounded(probe: Probe, timeoutMs: number) {
  let pending: Promise<"up" | "down"> | undefined;
  return () => {
    if (pending) return pending;
    let timer: NodeJS.Timeout;
    const deadline = new Promise<"down">((resolve) => {
      timer = setTimeout(() => resolve("down"), timeoutMs);
    });
    const result = Promise.resolve()
      .then(probe)
      .then(
        () => "up" as const,
        () => "down" as const,
      )
      .finally(() => {
        clearTimeout(timer);
        pending = undefined;
      });
    pending = Promise.race([result, deadline]);
    return pending;
  };
}

export function createReadiness(checks: DependencyChecks, timeoutMs = 2000) {
  const database = bounded(checks.database, timeoutMs);
  const queue = bounded(checks.queueRedis, timeoutMs);
  const cache = bounded(checks.cacheRedis, timeoutMs);

  return async () => {
    const [db, queueRedis, cacheRedis] = await Promise.all([
      database(),
      queue(),
      cache(),
    ]);
    const requiredUp = db === "up" && queueRedis === "up";
    const status = !requiredUp
      ? "not_ready"
      : cacheRedis === "down"
        ? "degraded"
        : "ready";
    return { status, checks: { database: db, queueRedis, cacheRedis } };
  };
}
