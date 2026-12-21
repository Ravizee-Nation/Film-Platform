import type { ReactNode } from 'react';

/** Skeleton cards in the shape of feed items. Announced once, politely. */
export function LoadingState({
  label,
  count = 3,
  announce = true,
}: {
  label: string;
  count?: number;
  /**
   * Pass false when the page already has a live region that says the same
   * thing (a results summary reading "Searching…"). Two live regions would be
   * read out twice, so the skeleton is then purely decorative.
   */
  announce?: boolean;
}) {
  if (!announce) {
    return (
      <div className="stack" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="card skeleton-card">
            <div className="skeleton" style={{ width: '40%' }} />
            <div className="skeleton" style={{ width: '90%' }} />
            <div className="skeleton" style={{ width: '70%' }} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div role="status" aria-live="polite" aria-label={label} className="stack">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card skeleton-card" aria-hidden="true">
          <div className="skeleton" style={{ width: '40%' }} />
          <div className="skeleton" style={{ width: '90%' }} />
          <div className="skeleton" style={{ width: '70%' }} />
        </div>
      ))}
    </div>
  );
}

/** A message with an optional action: used for empty and error states. */
export function StateMessage({
  tone = 'neutral',
  title,
  body,
  action,
}: {
  tone?: 'neutral' | 'error';
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div
      className={`card state-message state-message--${tone}`}
      role={tone === 'error' ? 'alert' : undefined}
    >
      <h2>{title}</h2>
      <p className="muted">{body}</p>
      {action}
    </div>
  );
}
