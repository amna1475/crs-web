/** @jest-environment node */
import { SESSION_SECONDS, createSession, readSession } from './auth';

describe('session token', () => {
  test('round-trips the email', () => {
    expect(readSession(createSession('ali@example.com'))).toBe('ali@example.com');
  });

  test('rejects a missing or malformed token', () => {
    expect(readSession(undefined)).toBeNull();
    expect(readSession('')).toBeNull();
    expect(readSession('no-dot-here')).toBeNull();
  });

  test('rejects a token whose email was tampered with', () => {
    const [, expires, sig] = createSession('ali@example.com').split('.');
    const forged = `${Buffer.from('admin@example.com').toString('base64url')}.${expires}.${sig}`;
    expect(readSession(forged)).toBeNull();
  });

  test('rejects a token with a wrong-length signature', () => {
    const encoded = Buffer.from('ali@example.com').toString('base64url');
    expect(readSession(`${encoded}.9999999999.abc`)).toBeNull();
  });

  test('rejects an expired token', () => {
    const token = createSession('ali@example.com', 0);
    expect(readSession(token, SESSION_SECONDS * 1000)).toBeNull();
  });
});
