import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { COOKIE, readSession } from '@/lib/auth';
import { parseBody, registerSchema } from '@/lib/schemas';
import { registerStudent } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const email = readSession((await cookies()).get(COOKIE)?.value);
  if (!email) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });

  const body = await parseBody(req, registerSchema);
  if (!body.success) return NextResponse.json({ error: 'INVALID_INPUT' }, { status: 400 });

  const result = registerStudent(email, body.data.code);
  if (!result.ok) return NextResponse.json({ error: result.code }, { status: result.status });
  return NextResponse.json({ ok: true, course: result.course });
}
