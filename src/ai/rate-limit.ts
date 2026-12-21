/**
 * A small sliding-window limiter to protect the free Gemini quota (docs/03). In memory, so on
 * serverless it's per instance and best-effort; that's enough for a free student project.
 */
export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 5_000,
  now = () => Date.now(),
}: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
  now?: () => number;
}) {
  const hits = new Map<string, number[]>();
  return function allow(key: string): boolean {
    const t = now();
    const recent = (hits.get(key) ?? []).filter((h) => t - h < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(t);
    hits.delete(key);
    hits.set(key, recent);
    if (hits.size > maxKeys) hits.delete(hits.keys().next().value as string);
    return true;
  };
}
