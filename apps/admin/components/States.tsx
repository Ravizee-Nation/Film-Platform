import type { AdminFailure } from '@film/contracts';
import type { ReactNode } from 'react';

export function Message({
  tone = 'neutral',
  title,
  children,
}: {
  tone?: 'neutral' | 'error' | 'restricted';
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={`panel message message--${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

/** The state shown when an admin API call does not return data. */
export function FailureState({ reason, what }: { reason: AdminFailure; what: string }) {
  if (reason === 'unauthenticated') {
    return (
      <Message tone="restricted" title="Staff sign-in required">
        <p>You are not signed in as agency staff, so {what} cannot be shown.</p>
        <p>
          <a href="/staff-sign-in">How staff sign-in will work</a>
        </p>
      </Message>
    );
  }
  if (reason === 'forbidden') {
    return (
      <Message tone="restricted" title="Restricted access">
        <p>
          Your staff role does not include {what}. Ask an agency owner if you need it. This attempt
          was recorded.
        </p>
      </Message>
    );
  }
  if (reason === 'not_found') {
    return (
      <Message title="Not found">
        <p>This item no longer exists.</p>
      </Message>
    );
  }
  return (
    <Message tone="error" title={`We couldn't load ${what}`}>
      <p>The API did not respond. Nothing has changed. Reload the page to try again.</p>
    </Message>
  );
}
