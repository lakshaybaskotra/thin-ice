// A small per-visitor limit so one person cannot use up the free AI quota.
// It lives in memory, so each server instance counts separately.
const hits = new Map<string, number[]>();

export function allowed(key: string, max: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, times] of hits) if (now - times[times.length - 1] > windowMs) hits.delete(k);
  return true;
}
export const visitor = (request: Request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
