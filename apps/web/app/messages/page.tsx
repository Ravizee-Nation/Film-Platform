import { isInboxFilter } from '@film/domain';
import { sectionByKey } from '@film/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Inbox } from '../../components/messaging/Inbox';
import { StateMessage } from '../../components/StateViews';
import { loadInbox } from '../../lib/messaging';

export const metadata: Metadata = { title: 'Messages' };
// Read on every request, never baked in at build time.
export const dynamic = 'force-dynamic';

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string | string[] }>;
}) {
  const { label, summary, empty } = sectionByKey('messages');
  const requested = (await searchParams).filter;
  const filter = typeof requested === 'string' && isInboxFilter(requested) ? requested : 'all';
  const result = await loadInbox();
  return (
    <>
      <header className="page-header">
        <h1>{label}</h1>
        <p className="muted">{summary}</p>
      </header>
      {result.ok ? (
        <Inbox inbox={result.inbox} filter={filter} now={new Date()} />
      ) : result.reason === 'not_found' ? (
        <StateMessage title={empty.title} body={empty.body} />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load your messages"
          body="Check your connection and try again."
          action={
            <Link className="button button--secondary" href="/messages">
              Try again
            </Link>
          }
        />
      )}
    </>
  );
}
