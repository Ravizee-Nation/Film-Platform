import type { MyApplicationDetail, MyApplications } from '@film/contracts';
import {
  canWithdrawApplication,
  filterMyApplications,
  formatDate,
  isOpenApplication,
  myApplicationCounts,
  myApplicationFilters,
  myApplicationStatusLabels,
  myApplicationStatusMeaning,
  opportunityKindLabel,
  type MyApplicationFilterKey,
  type MyApplicationStatus,
} from '@film/domain';
import Link from 'next/link';
import { FilterNav } from '../messaging/FilterNav';
import { StateMessage } from '../StateViews';

/** The day of a timestamp, as "8 Dec 2026". */
const day = (iso: string) => formatDate(iso.slice(0, 10));

const tone: Record<MyApplicationStatus, string> = {
  sent: 'pill',
  in_review: 'pill pill--primary',
  shortlisted: 'pill pill--open',
  not_selected: 'pill pill--closed',
  withdrawn: 'pill pill--closed',
};

export function StatusPill({ status }: { status: MyApplicationStatus }) {
  return <span className={tone[status]}>{myApplicationStatusLabels[status]}</span>;
}

/** What every demonstration applications screen says first. */
export function DemoApplicationsNotice({ viewerName }: { viewerName: string }) {
  return (
    <p className="banner" role="note">
      Demonstration applications. {viewerName} and these applications are fictional. Applying is not
      switched on: nothing has been sent, and nothing can be withdrawn here.
    </p>
  );
}

const emptyText: Record<MyApplicationFilterKey, { title: string; body: string }> = {
  all: {
    title: 'No applications yet',
    body: 'When you apply to an opportunity, it appears here with its status.',
  },
  open: { title: 'Nothing in progress', body: 'You have no applications waiting on a decision.' },
  closed: { title: 'Nothing finished', body: 'Applications that have ended will appear here.' },
};

/** The member's applications, most recently updated first. */
export function Tracker({
  applications,
  filter,
}: {
  applications: MyApplications;
  filter: MyApplicationFilterKey;
}) {
  const counts = myApplicationCounts(applications.items);
  const shown = filterMyApplications(applications.items, filter);
  return (
    <div className="stack">
      <DemoApplicationsNotice viewerName={applications.viewer.name} />
      <FilterNav
        label="Application filters"
        basePath="/applications"
        current={filter}
        filters={myApplicationFilters.map((item) => ({ ...item, count: counts[item.key] }))}
      />
      {shown.length === 0 ? (
        <StateMessage title={emptyText[filter].title} body={emptyText[filter].body} />
      ) : (
        <ul
          className="rows"
          aria-label={myApplicationFilters.find((item) => item.key === filter)!.label}
        >
          {shown.map((item) => (
            <li key={item.id} className="card row" data-unread={isOpenApplication(item.status)}>
              <div className="row__head">
                <Link className="row__title" href={`/applications/${item.id}`}>
                  {item.listing.title}
                </Link>
                <StatusPill status={item.status} />
              </div>
              <p className="small">
                {opportunityKindLabel(item.listing.kind)} · {item.listing.organizationName}
                {item.listing.organizationVerified ? ' · Verified partner' : ''}
              </p>
              <p className="muted small">
                Sent {day(item.sentAt)} · last update {day(item.updatedAt)} · receipt{' '}
                {item.reference}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One application: the receipt, where it stands, what was sent and what happened. */
export function ApplicationDetail({ detail }: { detail: MyApplicationDetail }) {
  const { application } = detail;
  return (
    <article className="stack profile" aria-labelledby="application-title">
      <p>
        <Link href="/applications">‹ Back to My applications</Link>
      </p>
      <DemoApplicationsNotice viewerName={detail.viewer.name} />

      <header className="card stack stack--tight">
        <div>
          <StatusPill status={application.status} />
        </div>
        <h1 id="application-title">{application.listing.title}</h1>
        <p className="muted">
          {opportunityKindLabel(application.listing.kind)} · {application.listing.organizationName}
          {application.listing.organizationVerified ? (
            <span className="verified"> ✓ Verified partner</span>
          ) : (
            ' · Not yet verified'
          )}
        </p>
        <p>{myApplicationStatusMeaning[application.status]}</p>
        <p>
          <Link href={`/opportunities/${application.listing.id}`}>View the listing</Link>
        </p>
      </header>

      <section className="card stack stack--tight" aria-labelledby="receipt-h">
        <h2 id="receipt-h">Your receipt</h2>
        <dl className="defs">
          <dt>Receipt number</dt>
          <dd>{application.reference}</dd>
          <dt>Sent</dt>
          <dd>{day(application.sentAt)}</dd>
          <dt>Sent to</dt>
          <dd>{application.listing.organizationName}</dd>
        </dl>
        <p className="muted small">Quote the receipt number if you contact support.</p>
      </section>

      <section className="card stack stack--tight" aria-labelledby="sent-h">
        <h2 id="sent-h">What you sent</h2>
        {detail.materials.length > 0 ? (
          <ul>
            {detail.materials.map((material) => (
              <li key={material.label}>
                {material.label}
                {material.originalWork ? ' · your original work' : ''}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No materials were asked for.</p>
        )}
        {detail.answers.length > 0 ? (
          <dl className="answers">
            {detail.answers.map((answer) => (
              <div key={answer.question}>
                <dt>{answer.question}</dt>
                <dd>{answer.answer}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {detail.note ? (
          <>
            <h3>Your note</h3>
            <p>{detail.note}</p>
          </>
        ) : null}
        <h3>How your work is treated</h3>
        <p>{detail.rightsNotice}</p>
        <p className="muted small">
          Sending your work gives the organization permission to review it for this listing. You
          keep the copyright and ownership.
        </p>
      </section>

      <section className="card stack stack--tight" aria-labelledby="timeline-h">
        <h2 id="timeline-h">What has happened</h2>
        <ol className="timeline">
          {detail.timeline.map((event) => (
            <li key={event.at}>
              <p className="timeline__title">{event.title}</p>
              <p className="muted small">
                <time dateTime={event.at}>{day(event.at)}</time>
              </p>
              <p>{event.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="banner" role="note">
        {canWithdrawApplication(application.status)
          ? 'You will be able to withdraw an application at any time before a decision. Withdrawing ends the organization’s access to what you sent. It is not available yet.'
          : 'This application has ended. Nothing more can change on it.'}
      </p>
    </article>
  );
}
