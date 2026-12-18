import { renderHook, waitFor } from '@testing-library/react';
import { useCourses } from './useCourses';
import { jsonResponse, makeWrapper, sampleCourses } from '@/test/utils';

afterEach(() => jest.restoreAllMocks());

describe('useCourses', () => {
  test('success: returns the course list', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(jsonResponse(sampleCourses));
    const { result } = renderHook(() => useCourses(1), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data[0].code).toBe('CSC337');
    expect(global.fetch).toHaveBeenCalledWith('/api/courses?page=1');
  });

  test('failure: API 500 surfaces as an error', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(jsonResponse({ error: 'boom' }, 500));
    const { result } = renderHook(() => useCourses(1), { wrapper: makeWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toMatch(/500/);
  });
});
