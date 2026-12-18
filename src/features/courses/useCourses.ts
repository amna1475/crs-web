import { useQuery } from '@tanstack/react-query';
import type { CoursesResponse } from '@/lib/types';

export async function fetchCourses(page: number): Promise<CoursesResponse> {
  const res = await fetch(`/api/courses?page=${page}`);
  if (!res.ok) throw new Error(`Request failed with ${res.status}`);
  return res.json();
}

export function useCourses(page = 1) {
  return useQuery({ queryKey: ['courses', page], queryFn: () => fetchCourses(page) });
}
