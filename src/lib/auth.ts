import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE = 'crs_session';

// AUTH_SECRET is server-only. A dev fallback keeps `npm run build` working in CI.
const secret = () => process.env.AUTH_SECRET ?? 'dev-only-secret';
const sign = (v: string) => createHmac('sha256', secret()).update(v).digest('hex');

export function createSession(email: string): string {
  return `${Buffer.from(email).toString('base64url')}.${sign(email)}`;
}

export function readSession(token?: string): string | null {
  if (!token) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const email = Buffer.from(encoded, 'base64url').toString();
  const expected = sign(email);
  if (sig.length !== expected.length) return null;
  return timingSafeEqual(Buffer.from(sig), Buffer.from(expected)) ? email : null;
}
