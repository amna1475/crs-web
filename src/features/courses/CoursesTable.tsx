'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import CourseRow from './CourseRow';
import { useCourses } from './useCourses';

const MESSAGES: Record<string, string> = {
  COURSE_FULL: 'This course is full.',
  ALREADY_REGISTERED: 'You are already registered for this course.',
  UNAUTHENTICATED: 'Please sign in first.',
};

export default function CoursesTable() {
  const { data, isPending, isError, refetch } = useCourses(1);
  const qc = useQueryClient();
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function register(code: string) {
    setBusy(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const body = await res.json();
      setStatus({ ok: res.ok, text: res.ok ? `Registered for ${code}` : (MESSAGES[body.error] ?? 'Registration failed.') });
      if (res.ok) await qc.invalidateQueries({ queryKey: ['courses'] });
    } catch {
      setStatus({ ok: false, text: 'Network error. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  let body: React.ReactNode;
  if (isPending)
    body = (
      <div aria-busy="true">
        <p>Loading courses…</p>
        <div className="skeleton" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  else if (isError)
    body = (
      <div role="alert" className="alert">
        <p>Could not load courses.</p>
        <button type="button" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  else if (data.data.length === 0) body = <p className="empty">No courses available.</p>;
  else
    body = (
      <div className="table-wrap">
      <table>
        <caption>Open courses</caption>
        <thead>
          <tr>
            <th scope="col">Code</th>
            <th scope="col">Title</th>
            <th scope="col">Seats</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {data.data.map((c) => (
            <CourseRow key={c.code} {...c} onRegister={register} busy={busy} />
          ))}
        </tbody>
      </table>
      </div>
    );

  return (
    <div className="card">
      {body}
      <p role="status" className={`status ${status ? (status.ok ? 'status--ok' : 'status--error') : ''}`}>
        {status?.text}
      </p>
    </div>
  );
}
