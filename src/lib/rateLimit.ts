/**
 * Fixed-window limiter for failed logins. The counters live in memory, so each server
 * instance counts on its own; a shared store (e.g. Redis) is needed for a global limit.
 */
export const LIMIT = 5;
export const WINDOW_MS = 60_000;

const hits = new Map<string, { count: number; resetAt: number }>();

/** Counts one attempt. Returns 0 if allowed, otherwise the seconds to wait. */
export function takeAttempt(key: string, now = Date.now()): number {
  let entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    hits.set(key, entry);
  }
  if (entry.count >= LIMIT) return Math.ceil((entry.resetAt - now) / 1000);
  entry.count += 1;
  return 0;
}

/** Gives the attempt back after a successful login, so only failures count. */
export function refundAttempt(key: string): void {
  const entry = hits.get(key);
  if (entry && entry.count > 0) entry.count -= 1;
}

// On Vercel x-forwarded-for is set by the platform. Behind another host, make sure the
// proxy overwrites it, or a client can choose its own key.
export const clientKey = (req: Request) =>
  req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
