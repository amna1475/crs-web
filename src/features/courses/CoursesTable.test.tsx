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

describe('CoursesTable registration', () => {
  const sampleRow = { data: [{ code: 'CSC336', title: 'Mobile', enrolled: 12, capacity: 40 }], meta: { page: 1, totalPages: 1 } };

  async function registerWith(registerReply: () => Promise<Response>) {
    jest.spyOn(global, 'fetch').mockImplementation((input) =>
      String(input).startsWith('/api/register') ? registerReply() : Promise.resolve(jsonResponse(sampleRow)),
    );
    const user = userEvent.setup();
    render(<CoursesTable />, { wrapper: makeWrapper() });
    await user.click(await screen.findByRole('button', { name: /register/i }));
  }

  test('success: announces the registration', async () => {
    await registerWith(async () => jsonResponse({ ok: true }));
    expect(await screen.findByRole('status')).toHaveTextContent('Registered for CSC336');
  });

  test('failure: course full is explained', async () => {
    await registerWith(async () => jsonResponse({ error: 'COURSE_FULL' }, 409));
    expect(await screen.findByText('This course is full.')).toBeInTheDocument();
  });

  test('failure: signed-out user is asked to sign in', async () => {
    await registerWith(async () => jsonResponse({ error: 'UNAUTHENTICATED' }, 401));
    expect(await screen.findByText('Please sign in first.')).toBeInTheDocument();
  });

  test('failure: network error is reported and the button recovers', async () => {
    await registerWith(() => Promise.reject(new Error('offline')));
    expect(await screen.findByText(/network error/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /register/i })).toBeEnabled();
  });
});
