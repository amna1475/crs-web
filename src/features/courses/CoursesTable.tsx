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
  const [status, setStatus] = useState('');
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
      setStatus(res.ok ? `Registered for ${code}` : (MESSAGES[body.error] ?? 'Registration failed.'));
      if (res.ok) await qc.invalidateQueries({ queryKey: ['courses'] });
    } catch {
      setStatus('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  let body: React.ReactNode;
  if (isPending) body = <p>Loading courses…</p>;
  else if (isError)
    body = (
      <div role="alert">
        <p>Could not load courses.</p>
        <button type="button" onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  else if (data.data.length === 0) body = <p>No courses available.</p>;
  else
    body = (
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
    );

  return (
    <>
      {body}
      <p role="status">{status}</p>
    </>
  );
}
