import { feedKindLabels, isArticle } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FeedCard } from '../../../components/FeedCard';
import { Comments } from '../../../components/feed/Comments';
import { StateMessage } from '../../../components/StateViews';
import { loadFeedItem } from '../../../lib/feed-item';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadFeedItem((await params).id);
  if (!result.ok) return { title: 'Post' };
  const { item } = result.detail;
  return { title: item.title ?? `${feedKindLabels[item.kind]} from ${item.author.name}` };
}

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const result = await loadFeedItem(id);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this post"
        body="Check your connection and reload the page."
        action={
          <Link className="button button--secondary" href={`/posts/${id}`}>
            Try again
          </Link>
        }
      />
    );
  }
  const { item } = result.detail;
  const now = new Date();
  return (
    <div className="stack profile">
      <p>
        <Link href="/">‹ Back to Home</Link>
      </p>
      <h1 className="visually-hidden">
        {item.title ?? `${feedKindLabels[item.kind]} from ${item.author.name}`}
      </h1>
      {item.synthetic ? (
        <p className="banner" role="note">
          Demonstration {isArticle(item.kind) ? 'article' : 'post'}. The people, organizations and
          comments here are fictional.
        </p>
      ) : null}
      <FeedCard item={item} now={now} full />
      <Comments detail={result.detail} now={now} />
    </div>
  );
}
