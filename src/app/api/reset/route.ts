import { NextResponse } from 'next/server';
import { resetStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

// Test-only: exists only when the server is started with E2E=1 (see playwright.config.ts).
export function POST() {
  if (process.env.E2E !== '1') return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  resetStore();
  return NextResponse.json({ ok: true });
}
