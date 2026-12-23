import Link from 'next/link';
import type { ReactNode } from 'react';

export const settingsPages = [
  { key: 'overview', label: 'Overview', path: '/settings' },
  { key: 'account', label: 'Account and security', path: '/settings/account' },
  { key: 'privacy', label: 'Privacy', path: '/settings/privacy' },
  { key: 'data', label: 'Your data', path: '/settings/data' },
  { key: 'help', label: 'Help', path: '/settings/help' },
] as const;
export type SettingsPageKey = (typeof settingsPages)[number]['key'];

/** The frame every settings page shares: title, a notice and its own menu. */
export function SettingsShell({
  current,
  notice,
  children,
}: {
  current: SettingsPageKey;
  /** Says what on this page is real and what is not. */
  notice: string;
  children: ReactNode;
}) {
  const page = settingsPages.find((candidate) => candidate.key === current)!;
  return (
    <div className="stack">
      <header className="page-header">
        <h1>{current === 'overview' ? 'Settings' : `Settings: ${page.label}`}</h1>
      </header>
      <p className="banner" role="note">
        {notice}
      </p>
      <nav aria-label="Settings" className="studio-nav">
        <ul>
          {settingsPages.map((item) => (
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
