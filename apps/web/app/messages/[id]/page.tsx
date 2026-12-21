import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ConversationView } from '../../../components/messaging/ConversationView';
import { StateMessage } from '../../../components/StateViews';
import { loadConversation, loadInbox } from '../../../lib/messaging';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadConversation((await params).id);
  return { title: result.ok ? `Messages: ${result.conversation.with.name}` : 'Messages' };
}

export default async function ConversationPage({ params }: Props) {
  const { id } = await params;
  const [result, inbox] = await Promise.all([loadConversation(id), loadInbox()]);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok || !inbox.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this conversation"
        body="Check your connection and try again."
        action={
          <Link className="button button--secondary" href={`/messages/${id}`}>
            Try again
          </Link>
        }
      />
    );
  }
  return (
    <ConversationView
      conversation={result.conversation}
      viewerName={inbox.inbox.viewer.name}
      now={new Date()}
    />
  );
}
