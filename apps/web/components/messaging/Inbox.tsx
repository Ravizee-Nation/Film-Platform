import type { InboxResponse } from '@film/contracts';
import {
  conversationKindLabels,
  filterInbox,
  formatRelativeTime,
  inboxCounts,
  inboxFilters,
  type InboxFilterKey,
} from '@film/domain';
import Link from 'next/link';
import { StateMessage } from '../StateViews';
import { FilterNav } from './FilterNav';

const emptyText: Record<InboxFilterKey, { title: string; body: string }> = {
  all: {
    title: 'No conversations yet',
    body: 'Conversations with people and organizations you are connected to will appear here.',
  },
  unread: { title: 'Nothing unread', body: 'You have read every conversation in your inbox.' },
  requests: {
    title: 'No message requests',
    body: 'Messages from people you are not connected to wait here until you decide.',
  },
};

/** What every demonstration messaging screen says first. */
export function DemoInboxNotice({ viewerName }: { viewerName: string }) {
  return (
    <p className="banner" role="note">
      Demonstration inbox. {viewerName} and everyone writing to them are fictional. Messaging is not
      switched on: nothing can be sent, accepted or changed here.
    </p>
  );
}

/** The inbox: conversations, unread ones, or message requests. */
export function Inbox({
  inbox,
  filter,
  now,
}: {
  inbox: InboxResponse;
  filter: InboxFilterKey;
  now: Date;
}) {
  const counts = inboxCounts(inbox.conversations);
  const shown = filterInbox(inbox.conversations, filter);
  return (
    <div className="stack">
      <DemoInboxNotice viewerName={inbox.viewer.name} />
      <FilterNav
        label="Message filters"
        basePath="/messages"
        current={filter}
        filters={inboxFilters.map((item) => ({
          ...item,
          count: item.key === 'all' ? undefined : counts[item.key],
        }))}
      />
      {filter === 'requests' && shown.length > 0 ? (
        <p className="muted small">
          These people are not connected to you. They can send one message and cannot see whether
          you have read it. Nothing more arrives unless you accept.
        </p>
      ) : null}
      {shown.length === 0 ? (
        <StateMessage title={emptyText[filter].title} body={emptyText[filter].body} />
      ) : (
        <ul className="rows" aria-label={inboxFilters.find((item) => item.key === filter)!.label}>
          {shown.map((conversation) => (
            <li key={conversation.id} className="card row" data-unread={conversation.unread > 0}>
              <div className="row__head">
                <Link className="row__title" href={`/messages/${conversation.id}`}>
                  {conversation.with.name}
                </Link>
                <span className="muted small">
                  {formatRelativeTime(conversation.lastMessageAt, now)}
                </span>
              </div>
              <ul className="facts" aria-label="About this conversation">
                <li className="pill">{conversationKindLabels[conversation.kind]}</li>
                <li className={conversation.with.verified ? 'pill pill--open' : 'pill'}>
                  {conversation.with.verified ? 'Verified' : 'Not verified'}
                </li>
                {conversation.unread > 0 ? (
                  <li className="pill pill--primary">{conversation.unread} unread</li>
                ) : null}
              </ul>
              {conversation.context ? (
                <p className="small">Re: {conversation.context.label}</p>
              ) : null}
              <p className="muted">{conversation.preview}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
