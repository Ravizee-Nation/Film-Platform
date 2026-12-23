import type { FeedItem } from '@film/contracts';
import { feedKindLabels, formatDuration, formatRelativeTime, initials } from '@film/domain';
import Link from 'next/link';

/** Where a feed link leads. Listings have their own page; the rest open their section for now. */
function linkPath(link: NonNullable<FeedItem['link']>): string {
  switch (link.type) {
    case 'opportunity':
    case 'event':
      return `/opportunities/${link.id}`;
    case 'project':
      return '/discover?type=projects';
    case 'organization':
      return '/discover?type=organizations';
    case 'resource':
      return '/discover';
  }
}

const mediaLabels = {
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
  document: 'Document',
} as const;

/** `full` is the item on its own page: its title is not a link and it has no comments link. */
export function FeedCard({
  item,
  now,
  full = false,
}: {
  item: FeedItem;
  now: Date;
  full?: boolean;
}) {
  const headingId = `feed-${item.id}`;
  return (
    <article
      className={`card feed-card${item.pinned ? ' feed-card--pinned' : ''}`}
      aria-labelledby={headingId}
    >
      <header className="feed-card__head">
        <span className={`avatar avatar--${item.author.type}`} aria-hidden="true">
          {initials(item.author.name)}
        </span>
        <div>
          <p className="feed-card__author" id={headingId}>
            {item.author.type === 'member' ? (
              <Link href={`/people/${item.author.id}`}>{item.author.name}</Link>
            ) : (
              item.author.name
            )}
            {item.author.verified ? <span className="verified"> ✓ Verified</span> : null}
          </p>
          <p className="muted small">
            {item.author.headline ? `${item.author.headline} · ` : ''}
            <time dateTime={item.publishedAt}>{formatRelativeTime(item.publishedAt, now)}</time>
          </p>
        </div>
        <span className="pill">
          {item.pinned ? 'Pinned · ' : ''}
          {feedKindLabels[item.kind]}
        </span>
      </header>
      {item.title ? (
        <h2>{full ? item.title : <Link href={`/posts/${item.id}`}>{item.title}</Link>}</h2>
      ) : null}
      <p>{item.body}</p>
      {item.media ? (
        <div className={`media media--${item.media.kind}`} role="img" aria-label={item.media.alt}>
          <span className="media__badge">
            {mediaLabels[item.media.kind]}
            {item.media.length && item.media.kind !== 'document'
              ? ` · ${formatDuration(item.media.length)}`
              : ''}
          </span>
        </div>
      ) : null}
      {item.facts.length > 0 ? (
        <ul className="facts" aria-label="Details">
          {item.facts.map((fact) => (
            <li key={fact} className="pill">
              {fact}
            </li>
          ))}
        </ul>
      ) : null}
      <footer className="feed-card__foot">
        <span className="muted small">
          {item.stats.applause} applause ·{' '}
          {full ? (
            `${item.stats.comments} comments`
          ) : (
            <Link
              href={`/posts/${item.id}`}
              aria-label={`${item.stats.comments} comments on ${item.title ?? `this post from ${item.author.name}`}`}
            >
              {item.stats.comments} comments
            </Link>
          )}
        </span>
        {item.link ? (
          <Link className="button button--secondary" href={linkPath(item.link)}>
            {item.link.label}
          </Link>
        ) : null}
      </footer>
    </article>
  );
}
