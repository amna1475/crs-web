'use client';

import { useId, useState } from 'react';

const FORMAT = /^FA\d{2}-[A-Z]{3}-\d{3}$/i;

type Props = { onSubmit?: (registrationNumber: string) => void };

export default function RegistrationForm({ onSubmit }: Props) {
  const id = useId();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!FORMAT.test(value.trim())) {
      setError('Format: FA23-BCS-045');
      return;
    }
    setError('');
    onSubmit?.(value.trim().toUpperCase());
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={id}>Registration number</label>
      <input
        id={id}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
      />
      {error && (
        <p id={`${id}-err`} role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit">Register</button>
    </form>
  );
}
