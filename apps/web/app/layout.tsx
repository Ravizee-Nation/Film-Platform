import { cssVariables, notificationsDestination } from '@film/ui';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AppNav } from '../components/AppNav';
import { BellIcon } from '../components/icons';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Film Platform', template: '%s · Film Platform' },
  description: 'Find filmmakers, crew, projects and opportunities.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Design tokens from @film/ui, the same source the mobile app uses. */}
        <style>{cssVariables()}</style>
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <Link href="/" className="brand">
            Film Platform
          </Link>
          <AppNav />
          <Link
            href={notificationsDestination.path}
            className="icon-link"
            aria-label={notificationsDestination.label}
          >
            <BellIcon />
          </Link>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-footer">
          <Link href="/welcome">About this platform</Link>
          <Link href="/policies">Policies</Link>
          <Link href="/status">System status</Link>
        </footer>
      </body>
    </html>
  );
}
