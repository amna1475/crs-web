import { NextResponse } from 'next/server';
import { COOKIE, SESSION_SECONDS, createSession } from '@/lib/auth';
import { clientKey, refundAttempt, takeAttempt } from '@/lib/rateLimit';
import { loginSchema, parseBody } from '@/lib/schemas';
import { USERS } from '@/lib/store';

export async function POST(req: Request) {
  const body = await parseBody(req, loginSchema);
  if (!body.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

  // Fail closed, with no internal detail, if the server has no signing secret.
  if (process.env.NODE_ENV === 'production' && !process.env.AUTH_SECRET) {
    return NextResponse.json({ error: 'AUTH_UNAVAILABLE' }, { status: 503 });
  }

  const key = clientKey(req);
  const retryAfter = takeAttempt(key);
  if (retryAfter) {
    return NextResponse.json(
      { error: 'TOO_MANY_ATTEMPTS' },
      { status: 429, headers: { 'Retry-After': String(retryAfter) } },
    );
  }

  const { email, password } = body.data;
  const user = USERS.find((u) => u.email === email && u.password === password);
  if (!user) {
    return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 });
  }
  refundAttempt(key);

  const res = NextResponse.json({ ok: true, name: user.name });
  res.cookies.set(COOKIE, createSession(user.email), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && !process.env.E2E,
    path: '/',
    maxAge: SESSION_SECONDS,
  });
  return res;
}
