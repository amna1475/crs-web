import { NextResponse } from 'next/server';
import { COOKIE, createSession } from '@/lib/auth';
import { USERS } from '@/lib/store';

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const user = USERS.find((u) => u.email === email && u.password === password);
  if (!user) {
    return NextResponse.json({ error: 'INVALID_CREDENTIALS' }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true, name: user.name });
  res.cookies.set(COOKIE, createSession(user.email), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && !process.env.E2E,
    path: '/',
    maxAge: 60 * 60 * 8,
  });
  return res;
}
