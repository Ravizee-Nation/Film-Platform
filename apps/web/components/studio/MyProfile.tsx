'use client';

import { checkStudio, publicProfileOf, studioHasContent } from '@film/domain';
import Link from 'next/link';
import type { StudioStorage } from '../../lib/studio-storage';
import { ProfileView } from '../ProfileView';
import { LoadingState } from '../StateViews';
import { useStudio } from './useStudio';

/**
 * The member's own profile, shown exactly as a visitor would receive it: the same
 * rules decide what is included, and the same component draws it.
 */
export function MyProfile({ storage }: { storage?: StudioStorage }) {
  const { draft, loaded } = useStudio(storage);
  if (!loaded) return <LoadingState label="Opening your profile" count={2} />;

  if (!studioHasContent(draft)) {
    return (
      <section className="card empty-state" aria-labelledby="no-profile-h">
        <h2 id="no-profile-h">You have not started your profile</h2>
        <p className="muted">
          A few short steps start it. Then build it out in Creator Studio: your disciplines,
          credits, portfolio and written works, with control over who sees each one.
        </p>
        <div className="actions">
          <Link className="button" href="/onboarding/intent">
            Set up your profile
          </Link>
          <Link className="button button--secondary" href="/studio">
            Open Creator Studio
          </Link>
        </div>
      </section>
    );
  }

  const profile = publicProfileOf(draft);
  if (!profile) {
    return (
      <section className="card stack stack--tight" aria-labelledby="not-ready-h">
        <h2 id="not-ready-h">Your profile is not ready to show yet</h2>
        <ul>
          {Object.values(checkStudio(draft).errors).map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
        <div className="actions">
          <Link className="button" href="/studio/profile">
            Finish your profile
          </Link>
        </div>
      </section>
    );
  }

  const hidden = draft.portfolio.filter((item) => item.visibility === 'private').length;
  return (
    <article className="stack profile" aria-labelledby="profile-name">
      <p className="banner" role="note">
        Preview: this is what a visitor would see.{' '}
        {draft.sample ? `${draft.name} is fictional. ` : ''}It is a draft on this device and is not
        published.
      </p>
      <ProfileView person={profile} nameAs="h2" />
      <p className="muted small">
        {hidden > 0
          ? `${hidden} portfolio ${hidden === 1 ? 'item is' : 'items are'} set to Only me and not mentioned to visitors. `
          : ''}
        Written works never appear on your profile.
      </p>
      <div className="actions">
        <Link className="button" href="/studio">
          Edit in Creator Studio
        </Link>
      </div>
    </article>
  );
}
