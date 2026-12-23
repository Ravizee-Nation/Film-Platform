import { platformPolicies } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Policies' };

export default function Page() {
  return (
    <div className="stack">
      <header className="page-header">
        <h1>Policies</h1>
        <p className="muted">The documents that will govern the platform.</p>
      </header>
      <p className="banner" role="note">
        None of these has been written or approved yet. The summaries below describe what each
        document will cover; they are not legal terms and nobody has agreed to them.
      </p>
      <ul className="rows" aria-label="Planned policies">
        {platformPolicies.map((policy) => (
          <li key={policy.key} className="row card">
            <h2>{policy.title}</h2>
            <p>{policy.covers}</p>
            <p>
              <span className="pill">Not yet written</span>
            </p>
          </li>
        ))}
      </ul>
      <section className="card stack stack--tight" aria-labelledby="before-h">
        <h2 id="before-h">Before accounts open</h2>
        <p>
          Each document will be published here in full, reviewed by a lawyer, with the date it takes
          effect. You will be asked to accept the terms when you register, and told before they
          change.
        </p>
        <div className="actions">
          <Link className="button button--secondary" href="/welcome">
            About this platform
          </Link>
        </div>
      </section>
    </div>
  );
}
