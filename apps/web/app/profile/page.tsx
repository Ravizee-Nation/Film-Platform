import type { Metadata } from 'next';
import Link from 'next/link';
import { MyProfile } from '../../components/studio/MyProfile';
import packageJson from '../../package.json';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <>
      <header className="page-header">
        <h1>Profile</h1>
        <p className="muted">Your profile as others see it, and your settings.</p>
      </header>
      <MyProfile />
      <section aria-labelledby="organizations-heading" className="card stack stack--tight">
        <h2 id="organizations-heading">Organizations</h2>
        <p className="muted">
          For studios, casting teams and other industry partners: listings, applicants and team
          seats.
        </p>
        <div className="actions">
          <Link className="button button--secondary" href="/workspace">
            Organization workspaces
          </Link>
          <Link className="button button--secondary" href="/profile/connections">
            Connections
          </Link>
          <Link className="button button--secondary" href="/investor">
            Project partnerships
          </Link>
        </div>
      </section>
      <section aria-labelledby="settings-heading" className="card">
        <h2 id="settings-heading">Settings</h2>
        <div className="actions">
          <Link className="button button--secondary" href="/settings">
            All settings
          </Link>
        </div>
        <ul className="settings">
          <li>
            <span>Appearance</span>
            <span className="muted">Matches your device</span>
          </li>
          <li>
            <span>App version</span>
            <span className="muted">{packageJson.version}</span>
          </li>
        </ul>
      </section>
    </>
  );
}
