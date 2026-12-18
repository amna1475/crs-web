import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { COOKIE, readSession } from '@/lib/auth';
import { registerStudent } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const email = readSession((await cookies()).get(COOKIE)?.value);
  if (!email) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

  const { code } = await req.json().catch(() => ({}));
  const result = registerStudent(email, String(code ?? ''));
  if (!result.ok) return NextResponse.json({ error: result.code }, { status: result.status });
  return NextResponse.json({ ok: true, course: result.course });
}
