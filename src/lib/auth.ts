import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE = 'crs_session';
export const SESSION_SECONDS = 60 * 60 * 8;

// AUTH_SECRET is server-only. The fallback exists for local development and tests only:
// this file is public, so production must never sign with it.
function secret(): string | null {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  return process.env.NODE_ENV === 'production' ? null : 'dev-only-secret';
}

const sign = (v: string, key: string) => createHmac('sha256', key).update(v).digest('hex');

export function createSession(email: string, now = Date.now()): string {
  const key = secret();
  if (!key) throw new Error('AUTH_SECRET is not set');
  const expires = Math.floor(now / 1000) + SESSION_SECONDS;
  const payload = `${Buffer.from(email).toString('base64url')}.${expires}`;
  return `${payload}.${sign(payload, key)}`;
}

export function readSession(token?: string, now = Date.now()): string | null {
  const key = secret();
  if (!key || !token) return null;
  const [encoded, expires, sig] = token.split('.');
  if (!encoded || !expires || !sig) return null;
  const given = Buffer.from(sig);
  const expected = Buffer.from(sign(`${encoded}.${expires}`, key));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  // The expiry is inside the signature, so a client cannot extend it.
  if (Number(expires) * 1000 <= now) return null;
  return Buffer.from(encoded, 'base64url').toString();
}
