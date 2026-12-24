/** @jest-environment node */
import { LIMIT, WINDOW_MS, refundAttempt, takeAttempt } from './rateLimit';

describe('login rate limit', () => {
  test('blocks after the limit and opens again after the window', () => {
    for (let i = 0; i < LIMIT; i++) expect(takeAttempt('a', 0)).toBe(0);
    expect(takeAttempt('a', 0)).toBe(WINDOW_MS / 1000);
    expect(takeAttempt('a', WINDOW_MS)).toBe(0);
  });

  test('does not count successful logins', () => {
    for (let i = 0; i < LIMIT * 3; i++) {
      expect(takeAttempt('b', 0)).toBe(0);
      refundAttempt('b');
    }
  });
});
