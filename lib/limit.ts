// Small per-visitor limits so one person cannot use up the free AI quota.
// They live in memory, so each server instance counts separately.
const counts = new Map<string, { used: number; until: number }>();

export function allowed(key: string, max: number, windowMs = 60_000): boolean {
  const now = Date.now();
  if (counts.size > 5000) for (const [k, c] of counts) if (c.until <= now) counts.delete(k);
  const current = counts.get(key);
  if (!current || current.until <= now) { counts.set(key, { used: 1, until: now + windowMs }); return true; }
  if (current.used >= max) return false;
  current.used++;
  return true;
}
export const DAY = 86_400_000;
export const visitor = (request: Request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

/**
 * Turns away requests that another website sends from a visitor's browser, and
 * bodies far larger than any message, before reading them.
 */
export function refusal(request: Request): Response | null {
  const origin = request.headers.get('origin');
  let foreign = false;
  try { foreign = origin !== null && new URL(origin).host !== request.headers.get('host'); } catch { foreign = true; }
  if (foreign) return Response.json({ error: 'This only works from the Thin Ice site.' }, { status: 403 });
  if (Number(request.headers.get('content-length') ?? 0) > 40_000) return Response.json({ error: 'That is too long. Paste only the suspicious part.' }, { status: 413 });
  return null;
}
