'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      if (res.ok) router.push('/dashboard');
      else if (res.status === 429) setError('Too many attempts. Please wait a minute and try again.');
      else setError('Invalid email or password.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="card card--narrow">
      <h1>Sign in</h1>
      <p className="lead">Use your student account to register for courses.</p>
      <form onSubmit={onSubmit}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <p style={{ marginTop: '1.25rem' }}>
          <button type="submit" className="btn--block" disabled={pending}>
            {pending ? 'Signing in…' : 'Sign in'}
          </button>
        </p>
      </form>
      <p className="hint">Demo account: ali@example.com / password123</p>
    </div>
  );
}
