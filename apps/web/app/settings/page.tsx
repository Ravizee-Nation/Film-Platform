import type { Metadata } from 'next';
import Link from 'next/link';
import { SettingsShell } from '../../components/settings/SettingsShell';

export const metadata: Metadata = { title: 'Settings' };

const sections = [
  {
    href: '/settings/account',
    title: 'Account and security',
    body: 'How you sign in and where you are signed in.',
  },
  {
    href: '/settings/privacy',
    title: 'Privacy',
    body: 'Who can find you, who can message you and what your profile shows.',
  },
  {
    href: '/notifications/settings',
    title: 'Notifications',
    body: 'Which notices you want. Account and security notices are always on.',
  },
  {
    href: '/settings/data',
    title: 'Your data',
    body: 'What this browser holds, and how to clear it.',
  },
  {
    href: '/settings/help',
    title: 'Help',
    body: 'Common questions, safety and how to get support.',
  },
  {
    href: '/policies',
    title: 'Policies',
    body: 'The terms and policies the platform will publish before accounts open.',
  },
] as const;

export default function Page() {
  return (
    <SettingsShell
      current="overview"
      notice="Accounts are not open yet. Choices you make here are kept in this browser only and take effect when you have an account."
    >
      <ul className="rows" aria-label="Settings sections">
        {sections.map((section) => (
          <li key={section.href} className="row card">
            <Link href={section.href}>
              <strong>{section.title}</strong>
            </Link>
            <p className="muted small">{section.body}</p>
          </li>
        ))}
      </ul>
      <section className="card" aria-labelledby="appearance-h">
        <h2 id="appearance-h">Appearance and language</h2>
        <ul className="settings">
          <li>
            <span>Appearance</span>
            <span className="muted">Matches your device</span>
          </li>
          <li>
            <span>Language</span>
            <span className="muted">English</span>
          </li>
        </ul>
      </section>
    </SettingsShell>
  );
}
