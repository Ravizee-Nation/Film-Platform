import type { OrganizationInbox, OrganizationThread } from '@film/contracts';
import {
  dayLabel,
  filterThreads,
  formatRelativeTime,
  inboxRuling,
  threadCounts,
  threadFilters,
  threadStatusLabels,
  timeLabel,
  type SeatRole,
  type ThreadFilterKey,
  type ThreadStatus,
} from '@film/domain';
import Link from 'next/link';
import { StateMessage } from '../StateViews';
import { applicantsPath } from './Applicants';
import { withViewpoint } from './WorkspaceShell';

export const inboxPath = (organizationId: string) =>
  `/workspace/${encodeURIComponent(organizationId)}/inbox`;

const statusPill: Record<ThreadStatus, string> = {
  needs_reply: 'pill pill--primary',
  waiting: 'pill',
  request_pending: 'pill',
  closed: 'pill pill--closed',
};

const emptyText: Record<ThreadFilterKey, { title: string; body: string }> = {
  all: {
    title: 'No conversations yet',
    body: 'Conversations with applicants and with people the team contacts appear here.',
  },
  needs_reply: { title: 'Nothing needs a reply', body: 'Everyone has had an answer.' },
  waiting: { title: 'Not waiting on anyone', body: 'Nobody owes the organization a reply.' },
  request_pending: {
    title: 'No requests waiting',
    body: 'A first message to someone who has not applied waits here until they accept it.',
  },
  closed: { title: 'No closed conversations', body: 'Conversations the team closes appear here.' },
};

/** Shown to a seat that may not contact people. */
export function InboxRestricted({ viewingAs }: { viewingAs: SeatRole }) {
  return (
    <StateMessage title="Your seat does not include the inbox" body={inboxRuling(viewingAs).note} />
  );
}

/** Said on every inbox screen: whose conversations these are, and that nothing can be sent. */
function InboxNote({ viewingAs }: { viewingAs: SeatRole }) {
  return (
    <p className="muted small" role="note">
      {inboxRuling(viewingAs).note} Conversations belong to the organization, not to one seat
      holder, and go through the platform: no contact details are shared. Replying opens with
      partner accounts; nothing can be sent here.
    </p>
  );
}

/** The organization's conversations with people. Read-only. */
export function ThreadList({
  inbox,
  filter,
  now,
}: {
  inbox: OrganizationInbox;
  filter: ThreadFilterKey;
  now: Date;
}) {
  const { organization, viewingAs, seat } = inbox;
  const path = inboxPath(organization.id);
  const counts = threadCounts(inbox.threads);
  const shown = filterThreads(inbox.threads, filter);
  return (
    <div className="stack">
      <InboxNote viewingAs={viewingAs} />
      <nav aria-label="Conversation filters">
        <ul className="chips chips--links">
          {threadFilters.map((item) => (
            <li key={item.key}>
              <Link
                className="chip"
                href={withViewpoint(path, viewingAs, seat, {
                  filter: item.key === 'all' ? undefined : item.key,
                })}
                aria-current={item.key === filter ? 'page' : undefined}
              >
                {item.label} ({counts[item.key]})
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {shown.length === 0 ? (
        <StateMessage title={emptyText[filter].title} body={emptyText[filter].body} />
      ) : (
        <ul className="rows" aria-label="Conversations">
          {shown.map((thread) => (
            <li key={thread.id} className="card row" data-unread={thread.status === 'needs_reply'}>
              <div className="row__head">
                <Link
                  className="row__title"
                  href={withViewpoint(`${path}/${encodeURIComponent(thread.id)}`, viewingAs, seat)}
                >
                  {thread.person.name}
                </Link>
                <span className="muted small">{formatRelativeTime(thread.lastMessageAt, now)}</span>
              </div>
              <ul
                className="facts"
                aria-label={`About the conversation with ${thread.person.name}`}
              >
                <li className={statusPill[thread.status]}>{threadStatusLabels[thread.status]}</li>
                <li className="pill">
                  {thread.topic.kind === 'application' ? 'Application' : 'Introduction'}
                </li>
                <li className="pill">Handled by {thread.handledBy}</li>
              </ul>
              <p className="small">
                {thread.topic.kind === 'application' ? thread.topic.title : thread.person.headline}
              </p>
              <p className="muted">{thread.preview}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One conversation between the organization and a person. Read-only. */
export function ThreadView({ detail, now }: { detail: OrganizationThread; now: Date }) {
  const { organization, thread, viewingAs, seat } = detail;
  const days: { label: string; messages: OrganizationThread['messages'] }[] = [];
  for (const message of detail.messages) {
    const label = dayLabel(message.sentAt, now);
    const last = days.at(-1);
    if (last && last.label === label) last.messages.push(message);
    else days.push({ label, messages: [message] });
  }
  return (
    <div className="stack">
      <InboxNote viewingAs={viewingAs} />
      <section className="card stack stack--tight" aria-labelledby="thread-about-h">
        <h2 id="thread-about-h">About this conversation</h2>
        <ul className="facts" aria-label="Conversation details">
          <li className={statusPill[thread.status]}>{threadStatusLabels[thread.status]}</li>
          <li className="pill">Handled by {thread.handledBy}</li>
        </ul>
        <p className="muted">{thread.person.headline}</p>
        {thread.status === 'request_pending' ? (
          <p className="small">
            {thread.person.name} has not applied to a listing, so this first message is a request.
            They choose whether to accept it; until they do, the organization cannot send another.
          </p>
        ) : null}
        <ul className="facts" aria-label="Related pages">
          {thread.topic.kind === 'application' ? (
            <li>
              <Link
                href={withViewpoint(
                  `${applicantsPath(organization.id, thread.topic.listingId)}/${thread.topic.applicantId}`,
                  viewingAs,
                  seat,
                )}
              >
                Application to {thread.topic.title}
              </Link>
            </li>
          ) : null}
          {thread.person.profileId ? (
            <li>
              <Link href={`/people/${thread.person.profileId}`}>
                Public profile <span className="visually-hidden">of {thread.person.name}</span>
              </Link>
            </li>
          ) : null}
        </ul>
      </section>
      <section aria-labelledby="thread-messages-h" className="stack">
        <h2 id="thread-messages-h" className="visually-hidden">
          Messages
        </h2>
        {days.map((day) => (
          <div key={day.label} className="stack stack--tight">
            <h3 className="day-label">{day.label}</h3>
            <ol className="thread">
              {day.messages.map((message) => (
                <li
                  key={message.id}
                  className={`bubble bubble--${message.from === 'organization' ? 'me' : 'them'}`}
                >
                  <p className="small bubble__meta">
                    <strong>
                      {message.from === 'organization'
                        ? `${message.author}, for ${organization.name}`
                        : message.author}
                    </strong>{' '}
                    <time dateTime={message.sentAt}>{timeLabel(message.sentAt)} UTC</time>
                  </p>
                  <p>{message.body}</p>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
    </div>
  );
}
