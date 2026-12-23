import {
  disciplineLabel,
  formatDate,
  formatDeadline,
  opportunityKindLabel,
  workModeLabels,
} from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SaveListingButton } from '../../../components/applications/Saved';
import { payLine, statusLabels } from '../../../components/OpportunityCard';
import { StateMessage } from '../../../components/StateViews';
import { loadOpportunity } from '../../../lib/opportunity';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadOpportunity((await params).id);
  return { title: result.ok ? result.opportunity.title : 'Opportunity' };
}

export default async function OpportunityPage({ params }: Props) {
  const { id } = await params;
  const result = await loadOpportunity(id);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this opportunity"
        body="Check your connection and reload the page."
        action={
          <Link className="button button--secondary" href={`/opportunities/${id}`}>
            Try again
          </Link>
        }
      />
    );
  }
  const listing = result.opportunity;
  const now = new Date();
  const closed = listing.status === 'closed';
  const rsvp = listing.applyMode === 'rsvp';
  return (
    <article className="stack profile" aria-labelledby="listing-title">
      <p>
        <Link href="/opportunities">‹ Back to Opportunities</Link>
      </p>
      {listing.synthetic ? (
        <p className="banner" role="note">
          Demonstration listing. This opportunity and its organization are fictional.
        </p>
      ) : null}

      <header className="card stack stack--tight">
        <ul className="facts" aria-label="Type and status">
          <li className="pill pill--primary">{opportunityKindLabel(listing.kind)}</li>
          <li className={`pill pill--${listing.status}`}>{statusLabels[listing.status]}</li>
        </ul>
        <h1 id="listing-title">{listing.title}</h1>
        <p className="muted">
          <Link href={`/organizations/${listing.organization.id}`}>
            {listing.organization.name}
          </Link>
          {listing.organization.verified ? (
            <span className="verified"> ✓ Verified partner</span>
          ) : (
            ' · Not yet verified'
          )}
        </p>
        <dl className="defs">
          <dt>Where</dt>
          <dd>
            {listing.location} · {workModeLabels[listing.workMode]}
          </dd>
          <dt>Pay</dt>
          <dd>{payLine(listing)}</dd>
          <dt>When</dt>
          <dd>{listing.dates}</dd>
          <dt>{rsvp ? 'Reply by' : 'Apply by'}</dt>
          <dd>{formatDeadline(listing.deadline, now)}</dd>
          <dt>For</dt>
          <dd>
            {listing.disciplines.length > 0
              ? listing.disciplines.map(disciplineLabel).join(', ')
              : 'Everyone'}
          </dd>
          <dt>Posted</dt>
          <dd>{formatDate(listing.postedAt)}</dd>
        </dl>
      </header>

      <section className="card stack stack--tight" aria-labelledby="about-h">
        <h2 id="about-h">About this opportunity</h2>
        <p>{listing.description}</p>
        {listing.sections.map((section) => (
          <div key={section.heading}>
            <h3>{section.heading}</h3>
            <ul>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="card stack stack--tight" aria-labelledby="who-h">
        <h2 id="who-h">Who can apply</h2>
        <ul>
          {listing.eligibility.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>

      <section className="card stack stack--tight" aria-labelledby="need-h">
        <h2 id="need-h">{rsvp ? 'What you will be asked' : 'What you will need'}</h2>
        {listing.materials.length > 0 ? (
          <ul>
            {listing.materials.map((material) => (
              <li key={material.key}>
                <strong>{material.label}</strong> ({material.required ? 'required' : 'optional'})
                {material.note ? ` · ${material.note}` : ''}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="muted small">
          {listing.questions.length === 0
            ? 'No questions.'
            : `${listing.questions.length} short ${listing.questions.length === 1 ? 'question' : 'questions'}.`}
        </p>
        <h3>How your work is treated</h3>
        <p>{listing.rightsNotice}</p>
        <p className="muted small">{listing.reviewedBy}</p>
      </section>

      <SaveListingButton id={listing.id} title={listing.title} />

      {closed ? (
        <StateMessage
          title="This listing has closed"
          body={`It stopped taking ${rsvp ? 'requests' : 'applications'} on ${formatDate(listing.deadline!)}.`}
          action={
            <Link className="button button--secondary" href="/opportunities">
              Browse open opportunities
            </Link>
          }
        />
      ) : (
        <div className="card stack stack--tight">
          <Link className="button" href={`/opportunities/${listing.id}/apply`}>
            {rsvp ? 'Prepare a request for a place' : 'Prepare an application'}
          </Link>
          <p className="muted small">
            You can prepare a draft now. Sending it opens with member accounts.
          </p>
        </div>
      )}
    </article>
  );
}
