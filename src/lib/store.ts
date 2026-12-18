import type { Course } from './types';

/**
 * In-memory demo "CRS API" data so the project runs with no database.
 * Stored on globalThis so Next.js hot reload / route isolation share one copy.
 */
type Store = { courses: Course[]; registrations: Map<string, Set<string>> };

const seed = (): Course[] => [
  { code: 'CSC331', title: 'Data Mining', enrolled: 30, capacity: 35 },
  { code: 'CSC336', title: 'Mobile App Development', enrolled: 12, capacity: 40 },
  { code: 'CSC337', title: 'Advanced Web Technologies', enrolled: 40, capacity: 40 },
];

const g = globalThis as unknown as { __crs?: Store };
const store: Store = (g.__crs ??= { courses: seed(), registrations: new Map() });

export const USERS = [{ email: 'ali@example.com', password: 'password123', name: 'Ali' }];

export function listCourses(): Course[] {
  return store.courses.map((c) => ({ ...c }));
}

export type RegisterResult =
  | { ok: true; course: Course }
  | { ok: false; status: number; code: 'NOT_FOUND' | 'COURSE_FULL' | 'ALREADY_REGISTERED' };

export function registerStudent(email: string, code: string): RegisterResult {
  const course = store.courses.find((c) => c.code === code);
  if (!course) return { ok: false, status: 404, code: 'NOT_FOUND' };
  const mine = store.registrations.get(email) ?? new Set<string>();
  if (mine.has(code)) return { ok: false, status: 409, code: 'ALREADY_REGISTERED' };
  if (course.enrolled >= course.capacity) return { ok: false, status: 409, code: 'COURSE_FULL' };
  course.enrolled += 1;
  mine.add(code);
  store.registrations.set(email, mine);
  return { ok: true, course: { ...course } };
}

export function resetStore() {
  store.courses = seed();
  store.registrations = new Map();
}
