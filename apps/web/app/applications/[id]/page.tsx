import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ApplicationDetail } from '../../../components/applications/Tracker';
import { StateMessage } from '../../../components/StateViews';
import { loadApplication } from '../../../lib/applications';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadApplication((await params).id);
  return {
    title: result.ok ? `Application: ${result.detail.application.listing.title}` : 'Application',
  };
}

export default async function ApplicationPage({ params }: Props) {
  const { id } = await params;
  const result = await loadApplication(id);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this application"
        body="Check your connection and reload the page."
        action={
          <Link className="button button--secondary" href={`/applications/${id}`}>
            Try again
          </Link>
        }
      />
    );
  }
  return <ApplicationDetail detail={result.detail} />;
}
