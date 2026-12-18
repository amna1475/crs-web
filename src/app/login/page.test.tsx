import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './page';
import { jsonResponse } from '@/test/utils';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

beforeEach(() => push.mockClear());
afterEach(() => jest.restoreAllMocks());

async function signIn(password: string) {
  const user = userEvent.setup();
  render(<LoginPage />);
  await user.type(screen.getByLabelText('Email'), 'ali@example.com');
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('LoginPage', () => {
  test('success: posts credentials and goes to the dashboard', async () => {
    const spy = jest.spyOn(global, 'fetch').mockResolvedValue(jsonResponse({ ok: true }));
    await signIn('password123');

    expect(spy).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({ body: JSON.stringify({ email: 'ali@example.com', password: 'password123' }) }),
    );
    expect(push).toHaveBeenCalledWith('/dashboard');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('failure: wrong password shows an error and does not navigate', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(jsonResponse({ error: 'INVALID_CREDENTIALS' }, 401));
    await signIn('wrong');

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  test('failure: network error shows a message and re-enables the button', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    await signIn('password123');

    expect(await screen.findByRole('alert')).toHaveTextContent(/network error/i);
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  test('validation: empty form does not call the API', async () => {
    const spy = jest.spyOn(global, 'fetch');
    render(<LoginPage />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign in' }));
    expect(spy).not.toHaveBeenCalled();
  });
});
