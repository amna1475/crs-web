import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

/** A fresh client per test; retry:false so error tests do not wait for retries. */
export function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

/** Minimal fetch Response stand-in (jsdom does not provide the global Response). */
export function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

export const sampleCourses = {
  data: [{ code: 'CSC337', title: 'Advanced Web', enrolled: 1, capacity: 40 }],
  meta: { page: 1, totalPages: 1 },
};
