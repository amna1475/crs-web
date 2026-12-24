import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getCourses } from '@/lib/api';
import { COOKIE, readSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const PAGE_SIZE = 10;

export async function GET(req: Request) {
  // Checked here too: hiding the page does not protect its data.
  if (!readSession((await cookies()).get(COOKIE)?.value)) {
    return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 });
  }
  try {
    const page = Math.max(1, Number(new URL(req.url).searchParams.get('page') ?? 1));
    const all = await getCourses();
    const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
    const data = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    return NextResponse.json({ data, meta: { page, totalPages } });
  } catch {
    return NextResponse.json({ error: 'UPSTREAM_FAILED' }, { status: 502 });
  }
}
