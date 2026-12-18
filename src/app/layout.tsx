import type { Metadata } from 'next';
import Link from 'next/link';
import NavLinks from '@/components/NavLinks';
import Providers from './providers';
import './globals.css';

const appName = process.env.NEXT_PUBLIC_APP_NAME ?? 'CRS Web';

export const metadata: Metadata = {
  title: { default: appName, template: `%s · ${appName}` },
  description: 'Course Registration System: browse open courses and register for them.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="site-header__inner">
            <Link href="/" className="brand">
              <span className="brand__mark" aria-hidden="true">CRS</span>
              {appName}
            </Link>
            <NavLinks />
          </div>
        </header>
        <main>
          <Providers>{children}</Providers>
        </main>
        <footer className="site-footer">CSC337 Advanced Web Technologies · Course Registration System</footer>
      </body>
    </html>
  );
}
