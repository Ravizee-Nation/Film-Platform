import type { Conversation } from '@film/contracts';
import { conversationKindLabels, groupMessagesByDay, timeLabel } from '@film/domain';
import Link from 'next/link';
import { DemoInboxNotice } from './Inbox';

/** One conversation, read-only. Requests are shown with what the member can do about them. */
export function ConversationView({
  conversation,
  viewerName,
  now,
}: {
  conversation: Conversation;
  viewerName: string;
  now: Date;
}) {
  const other = conversation.with;
  const request = conversation.status === 'request';
  return (
    <article className="stack" aria-labelledby="conversation-title">
      <p>
        <Link href={request ? '/messages?filter=requests' : '/messages'}>
          ‹ Back to {request ? 'message requests' : 'Messages'}
        </Link>
      </p>
      <DemoInboxNotice viewerName={viewerName} />

      <header className="card stack stack--tight">
        <ul className="facts" aria-label="About this conversation">
          <li className="pill pill--primary">
            {request ? 'Message request' : conversationKindLabels[conversation.kind]}
          </li>
          <li className={other.verified ? 'pill pill--open' : 'pill'}>
            {other.verified ? 'Verified' : 'Not verified'}
          </li>
        </ul>
        <h1 id="conversation-title">{other.name}</h1>
        <p className="muted">{other.headline}</p>
        {other.profileId ? (
          <p>
            <Link href={`/people/${other.profileId}`}>View profile</Link>
          </p>
        ) : null}
        {conversation.context ? (
          <p>
            Re:{' '}
            {conversation.context.opportunityId ? (
              <Link href={`/opportunities/${conversation.context.opportunityId}`}>
                {conversation.context.label}
              </Link>
            ) : (
              conversation.context.label
            )}
          </p>
        ) : null}
      </header>

      {request ? (
        <section className="card stack stack--tight" aria-labelledby="request-h">
          <h2 id="request-h">You are not connected to {other.name}</h2>
          <p>
            They can send one message, and they cannot see whether you have read it. If you accept,
            the conversation moves to your inbox. If you decline, they are not told.
          </p>
          {other.verified ? null : (
            <p role="note" className="banner">
              Take care: this person is not verified. Never pay a fee to have your work read, and do
              not send scripts or recordings outside the platform. You will be able to report and
              block from here.
            </p>
          )}
        </section>
      ) : null}

      <section className="stack" aria-label="Messages">
        {groupMessagesByDay(conversation.messages, now).map((group) => (
          <div key={group.day} className="stack stack--tight">
            <h2 className="day-label">{group.label}</h2>
            <ol className="thread">
              {group.messages.map((message) => (
                <li key={message.id} className={`bubble bubble--${message.from}`}>
                  <p className="small bubble__meta">
                    <strong>{message.from === 'me' ? 'You' : message.senderName}</strong>{' '}
                    <time dateTime={message.sentAt}>{timeLabel(message.sentAt)} UTC</time>
                  </p>
                  <p>{message.body}</p>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>

      <section className="card stack stack--tight" aria-labelledby="reply-h">
        <h2 id="reply-h">
          {request ? 'Accepting and declining' : 'Replying'} is not available yet
        </h2>
        <p className="muted">
          {request
            ? 'Accept, decline, block and report open with member accounts. Until then requests can only be read.'
            : 'Sending messages opens with member accounts. Messages will be plain text, readable only by the people in the conversation.'}
        </p>
      </section>
    </article>
  );
}
