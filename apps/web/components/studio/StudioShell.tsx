import Link from 'next/link';
import type { ReactNode } from 'react';

export const studioPages = [
  { key: 'overview', label: 'Overview', path: '/studio' },
  { key: 'profile', label: 'Profile', path: '/studio/profile' },
  { key: 'credits', label: 'Credits', path: '/studio/credits' },
  { key: 'portfolio', label: 'Portfolio', path: '/studio/portfolio' },
  { key: 'works', label: 'Written works', path: '/studio/works' },
  { key: 'projects', label: 'Projects', path: '/studio/projects' },
  { key: 'sharing', label: 'Sharing', path: '/studio/sharing' },
] as const;
export type StudioPageKey = (typeof studioPages)[number]['key'];

/** The frame every Creator Studio page shares: title, the device-draft notice and its own menu. */
export function StudioShell({
  current,
  notice,
  children,
}: {
  current: StudioPageKey;
  /** Replaces the device-draft notice on pages that do not show the draft. */
  notice?: string;
  children: ReactNode;
}) {
  const page = studioPages.find((candidate) => candidate.key === current)!;
  return (
    <div className="stack">
      <header className="page-header">
        <h1>{current === 'overview' ? 'Creator Studio' : `Creator Studio: ${page.label}`}</h1>
        <p className="muted">
          Your professional workspace: who you are, what you have made, and who may see it.
        </p>
      </header>
      <p className="banner" role="note">
        {notice ??
          'This is a draft on this device. Nothing is published, uploaded or sent to the platform. Saving to your account opens with member accounts.'}
      </p>
      <nav aria-label="Creator Studio" className="studio-nav">
        <ul>
          {studioPages.map((item) => (
            <li key={item.key}>
              <Link
                className="chip"
                href={item.path}
                aria-current={item.key === current ? 'page' : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </div>
  );
}
