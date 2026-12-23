import { helpTopics } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { SettingsShell } from '../../../components/settings/SettingsShell';

export const metadata: Metadata = { title: 'Settings: Help' };

export default function Page() {
  return (
    <SettingsShell
      current="help"
      notice="There is no support team to contact yet, so this page has no contact form and collects nothing."
    >
      <section className="card stack stack--tight" aria-labelledby="topics-h">
        <h2 id="topics-h">Common questions</h2>
        <dl className="answers">
          {helpTopics.map((topic) => (
            <div key={topic.key}>
              <dt>{topic.title}</dt>
              <dd>{topic.body}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="card stack stack--tight" aria-labelledby="support-h">
        <h2 id="support-h">Contacting support</h2>
        <p>
          Support opens with member accounts. You will be able to write to the agency from here, and
          report a listing, post, profile or message from the item itself.
        </p>
        <p className="muted small">
          If you are in danger or a crime is in progress, contact your local emergency services. The
          platform is not an emergency service.
        </p>
        <div className="actions">
          <Link className="button button--secondary" href="/policies">
            Policies
          </Link>
          <Link className="button button--secondary" href="/status">
            System status
          </Link>
        </div>
      </section>
    </SettingsShell>
  );
}
