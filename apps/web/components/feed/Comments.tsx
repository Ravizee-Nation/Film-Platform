import type { FeedItemDetail } from '@film/contracts';
import { commentsLine, formatRelativeTime, initials } from '@film/domain';
import Link from 'next/link';

/** The latest comments on a post, oldest first. Read-only until member accounts exist. */
export function Comments({ detail, now }: { detail: FeedItemDetail; now: Date }) {
  const { comments, item } = detail;
  return (
    <section className="card stack" aria-labelledby="comments-heading">
      <h2 id="comments-heading">Comments</h2>
      <p className="muted small">{commentsLine(comments.length, item.stats.comments)}</p>
      {comments.length > 0 ? (
        <ol className="comments">
          {comments.map((comment) => (
            <li key={comment.id} className="comment">
              <span className="avatar avatar--member" aria-hidden="true">
                {initials(comment.author.name)}
              </span>
              <div>
                <p className="comment__author">
                  <Link href={`/people/${comment.author.id}`}>{comment.author.name}</Link>{' '}
                  <span className="muted small">
                    ·{' '}
                    <time dateTime={comment.postedAt}>
                      {formatRelativeTime(comment.postedAt, now)}
                    </time>
                  </span>
                </p>
                <p>{comment.body}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      <p className="banner" role="note">
        Commenting, applause and reporting open with member accounts. Nothing can be posted here
        yet.
      </p>
    </section>
  );
}
