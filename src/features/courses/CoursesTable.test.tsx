import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CoursesTable from './CoursesTable';
import { jsonResponse, makeWrapper, sampleCourses } from '@/test/utils';

afterEach(() => jest.restoreAllMocks());

// Bonus coverage: the three UI paths from Activity 13.2 (success / 500 / empty)
describe('CoursesTable', () => {
  test('success: shows loading, then the row', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(jsonResponse(sampleCourses));
    render(<CoursesTable />, { wrapper: makeWrapper() });

    expect(screen.getByText(/loading courses/i)).toBeInTheDocument();
    expect(await screen.findByRole('row', { name: /CSC337/ })).toBeInTheDocument();
  });

  test('API 500: shows an error message and a Retry button that recovers', async () => {
    const spy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ error: 'x' }, 500))
      .mockResolvedValue(jsonResponse(sampleCourses));
    const user = userEvent.setup();
    render(<CoursesTable />, { wrapper: makeWrapper() });

    expect(await screen.findByText(/could not load courses/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByRole('row', { name: /CSC337/ })).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  test('empty list: shows an empty-state message', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(jsonResponse({ data: [], meta: { page: 1, totalPages: 1 } }));
    render(<CoursesTable />, { wrapper: makeWrapper() });
    expect(await screen.findByText(/no courses available/i)).toBeInTheDocument();
  });
});
