import type { Metadata } from 'next';
import Link from 'next/link';
import Providers from './providers';
import './globals.css';

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? 'CRS Web';

export const metadata: Metadata = {
  title: appName,
  description: 'Course Registration System: browse open courses and register for them.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header>
          <strong>{appName}</strong>
          <nav aria-label="Main" style={{ display: 'flex', gap: '1rem' }}>
            <Link href="/">Home</Link>
            <Link href="/courses">Courses</Link>
            <Link href="/dashboard">Dashboard</Link>
          </nav>
        </header>
        <main>
          <Providers>{children}</Providers>
        </main>
      </body>
    </html>
  );
}
