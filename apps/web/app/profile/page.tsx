import type { Metadata } from 'next';
import { SectionPage } from '../../components/SectionPage';
import packageJson from '../../package.json';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <SectionPage section="profile">
      <section aria-labelledby="settings-heading" className="card">
        <h2 id="settings-heading">Settings</h2>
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
    </SectionPage>
  );
}
