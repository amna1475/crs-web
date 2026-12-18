import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

// POST /api/revalidate with header  x-revalidate-secret: <REVALIDATE_SECRET>
export async function POST(req: Request) {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || req.headers.get('x-revalidate-secret') !== expected) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 });
  }
  revalidatePath('/');
  return NextResponse.json({ revalidated: true });
}
