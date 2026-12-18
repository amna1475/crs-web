import type { Course } from './types';
import { listCourses } from './store';

/**
 * Server-side course loader.
 * - With API_URL set it calls the external CRS API (API_KEY sent as x-api-key).
 * - Without it, it uses the built-in demo data.
 */
export async function getCourses(): Promise<Course[]> {
  // Lab 13.4: no API exists while CI runs `next build`, so do not fail the build.
  if (process.env.NEXT_PHASE === 'phase-production-build' && !process.env.API_URL) return [];

  const base = process.env.API_URL;
  if (!base) return listCourses();

  const res = await fetch(`${base}/courses`, {
    headers: process.env.API_KEY ? { 'x-api-key': process.env.API_KEY } : {},
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`API responded ${res.status}`);
  const body = await res.json();
  return body.data ?? body;
}
