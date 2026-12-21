import { fetchPersonProfile } from '@film/contracts';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ProfileView } from '../../../components/ProfileView';
import { StateMessage } from '../../../components/StateViews';
import { serverApiClient } from '../../../lib/api';

export const dynamic = 'force-dynamic';

const loadProfile = cache((id: string) =>
  fetchPersonProfile(serverApiClient(), id, AbortSignal.timeout(3000)),
);

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadProfile((await params).id);
  return { title: result.ok ? result.profile.name : 'Profile' };
}

export default async function PersonPage({ params }: Props) {
  const { id } = await params;
  const result = await loadProfile(id);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this profile"
        body="Check your connection and reload the page."
        action={
          <Link className="button button--secondary" href={`/people/${id}`}>
            Try again
          </Link>
        }
      />
    );
  }
  const person = result.profile;
  return (
    <article className="stack profile" aria-labelledby="profile-name">
      <p>
        <Link href="/discover">‹ Back to Discover</Link>
      </p>
      {person.synthetic ? (
        <p className="banner" role="note">
          Demonstration profile. This person is fictional.
        </p>
      ) : null}
      <ProfileView person={person} />
      <p className="muted small">Connecting and messaging arrive with member accounts.</p>
    </article>
  );
}
