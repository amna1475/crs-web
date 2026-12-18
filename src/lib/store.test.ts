/** @jest-environment node */
import { listCourses, registerStudent, resetStore } from './store';

beforeEach(() => resetStore());

describe('registerStudent', () => {
  test('success: takes a seat', () => {
    const before = listCourses().find((c) => c.code === 'CSC336')!.enrolled;
    const result = registerStudent('ali@example.com', 'CSC336');
    expect(result.ok).toBe(true);
    expect(listCourses().find((c) => c.code === 'CSC336')!.enrolled).toBe(before + 1);
  });

  test('failure: unknown course is NOT_FOUND', () => {
    expect(registerStudent('ali@example.com', 'NOPE')).toMatchObject({ ok: false, status: 404, code: 'NOT_FOUND' });
  });

  test('failure: a full course is COURSE_FULL and does not overbook', () => {
    expect(registerStudent('ali@example.com', 'CSC337')).toMatchObject({ ok: false, code: 'COURSE_FULL' });
    expect(listCourses().find((c) => c.code === 'CSC337')!.enrolled).toBe(40);
  });

  test('failure: registering twice is ALREADY_REGISTERED and takes only one seat', () => {
    registerStudent('ali@example.com', 'CSC336');
    expect(registerStudent('ali@example.com', 'CSC336')).toMatchObject({ ok: false, code: 'ALREADY_REGISTERED' });
    expect(listCourses().find((c) => c.code === 'CSC336')!.enrolled).toBe(13);
  });

  test('resetStore restores the seed data', () => {
    registerStudent('ali@example.com', 'CSC336');
    resetStore();
    expect(listCourses().find((c) => c.code === 'CSC336')!.enrolled).toBe(12);
  });
});
