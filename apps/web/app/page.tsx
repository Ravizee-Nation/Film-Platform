import { fetchFeedPage } from '@film/contracts';
import { sectionByKey } from '@film/ui';
import Link from 'next/link';
import { HomeFeed } from '../components/HomeFeed';
import { serverApiClient } from '../lib/api';

// The feed is read on every request, never baked in at build time.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { label, summary } = sectionByKey('home');
  const result = await fetchFeedPage(serverApiClient(), { limit: 6 }, AbortSignal.timeout(3000));
  return (
    <>
      <header className="page-header">
        <h1>{label}</h1>
        <p className="muted">{summary}</p>
        <p>
          <Link className="button button--secondary" href="/posts/new">
            Write a post
          </Link>
        </p>
      </header>
      <HomeFeed initial={result.ok ? result.page : null} />
    </>
  );
}
