import { notificationsDestination } from '@film/ui';
import type { Metadata } from 'next';
import { StateMessage } from '../../components/StateViews';

export const metadata: Metadata = { title: 'Notifications' };

export default function NotificationsPage() {
  const { label, summary, empty } = notificationsDestination;
  return (
    <>
      <header className="page-header">
        <h1>{label}</h1>
        <p className="muted">{summary}</p>
      </header>
      <StateMessage title={empty.title} body={empty.body} />
    </>
  );
}
