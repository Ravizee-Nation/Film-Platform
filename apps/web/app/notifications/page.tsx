import { isNotificationFilter } from '@film/domain';
import { notificationsDestination } from '@film/ui';
import type { Metadata } from 'next';
import Link from 'next/link';
import { NotificationList } from '../../components/messaging/NotificationList';
import { StateMessage } from '../../components/StateViews';
import { loadNotifications } from '../../lib/messaging';

export const metadata: Metadata = { title: 'Notifications' };
export const dynamic = 'force-dynamic';

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string | string[] }>;
}) {
  const { label, summary, empty } = notificationsDestination;
  const requested = (await searchParams).filter;
  const filter =
    typeof requested === 'string' && isNotificationFilter(requested) ? requested : 'all';
  const result = await loadNotifications();
  return (
    <>
      <header className="page-header">
        <h1>{label}</h1>
        <p className="muted">{summary}</p>
      </header>
      {result.ok ? (
        <NotificationList page={result.page} filter={filter} now={new Date()} />
      ) : result.reason === 'not_found' ? (
        <>
          <StateMessage title={empty.title} body={empty.body} />
          <p>
            <Link href="/notifications/settings">Notification settings</Link>
          </p>
        </>
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load your notifications"
          body="Check your connection and try again."
          action={
            <Link className="button button--secondary" href="/notifications">
              Try again
            </Link>
          }
        />
      )}
    </>
  );
}
