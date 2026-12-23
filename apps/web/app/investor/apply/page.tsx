import { investorStatusFacts } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { InvestorShell } from '../../../components/investor/Investor';

export const metadata: Metadata = { title: 'Requesting partner status' };

export default function Page() {
  return (
    <InvestorShell
      title="Requesting partner status"
      lead="How investors, sponsors and strategic partners will ask the agency for access."
    >
      <section className="card stack stack--tight" aria-labelledby="closed-h">
        <h2 id="closed-h">Requests are not open</h2>
        <p>
          This page has no form and collects nothing. What the agency will ask for, and who may be
          approved, will be set with legal advice before this area opens.
        </p>
      </section>
      <section className="card stack stack--tight" aria-labelledby="how-h">
        <h2 id="how-h">How it will work</h2>
        <ol className="timeline">
          <li>
            <strong>You ask.</strong> You say who you are, the organization you act for and what
            kinds of project you want to hear about.
          </li>
          <li>
            <strong>The agency reviews.</strong> Agency staff decide, with a recorded reason. A
            refusal can be appealed.
          </li>
          <li>
            <strong>Owners still decide.</strong> Approval lets you ask to read a pitch. Each
            project owner says yes or no.
          </li>
        </ol>
      </section>
      <section className="card stack stack--tight" aria-labelledby="means-h">
        <h2 id="means-h">What approval means</h2>
        <ul>
          {investorStatusFacts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <div className="actions">
          <Link className="button button--secondary" href="/investor">
            See the demonstration
          </Link>
        </div>
      </section>
    </InvestorShell>
  );
}
