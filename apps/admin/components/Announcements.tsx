'use client';

import type { Announcement } from '@film/contracts';
import {
  ANNOUNCEMENT_LIMITS,
  REASON_MIN_LENGTH,
  announcementAudienceLabel,
  announcementAudiences,
  announcementNext,
  announcementStatusLabels,
} from '@film/domain';
import { useActionState } from 'react';
import type { DecisionState } from '../lib/actions';
import type { DecideAction } from './CaseCard';

const tones = { draft: 'warn', published: 'ok', withdrawn: 'bad' } as const;

function Outcome({ state }: { state: DecisionState }) {
  if (state.status === 'error') {
    return (
      <p role="alert" className="form-error">
        {state.message}
      </p>
    );
  }
  return state.status === 'done' ? (
    <p role="status" className="form-ok">
      {state.message}
    </p>
  ) : null;
}

/** Write a new announcement. It is saved as a draft; publishing is a separate step. */
export function AnnouncementComposer({ save }: { save: DecideAction }) {
  const [state, action, pending] = useActionState(save, { status: 'idle' });
  return (
    <section className="panel" aria-labelledby="compose-heading">
      <h2 id="compose-heading">Write an announcement</h2>
      <form
        action={action}
        className="stack"
        key={state.status === 'done' ? state.message : 'form'}
      >
        <div className="field">
          <label htmlFor="announcement-title">Title</label>
          <input
            id="announcement-title"
            name="title"
            type="text"
            required
            minLength={ANNOUNCEMENT_LIMITS.titleMin}
            maxLength={ANNOUNCEMENT_LIMITS.titleMax}
          />
        </div>
        <div className="field">
          <label htmlFor="announcement-body">Message</label>
          <textarea
            id="announcement-body"
            name="body"
            rows={4}
            required
            minLength={ANNOUNCEMENT_LIMITS.bodyMin}
            maxLength={ANNOUNCEMENT_LIMITS.bodyMax}
            aria-describedby="announcement-body-hint"
          />
          <p id="announcement-body-hint" className="muted small">
            Plain text, {ANNOUNCEMENT_LIMITS.bodyMin} to {ANNOUNCEMENT_LIMITS.bodyMax} characters.
          </p>
        </div>
        <div className="field">
          <label htmlFor="announcement-audience">Who sees it</label>
          <select id="announcement-audience" name="audience" defaultValue="everyone">
            {announcementAudiences.map((audience) => (
              <option key={audience.key} value={audience.key}>
                {audience.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <button type="submit" className="button" disabled={pending}>
            {pending ? 'Saving…' : 'Save as draft'}
          </button>
        </div>
      </form>
      <Outcome state={state} />
    </section>
  );
}

/** One announcement, with the single next step its status allows. */
export function AnnouncementCard({
  item,
  publish,
  withdraw,
}: {
  item: Announcement;
  publish: DecideAction;
  withdraw: DecideAction;
}) {
  const next = announcementNext(item.status);
  const [state, action, pending] = useActionState(next === 'withdraw' ? withdraw : publish, {
    status: 'idle',
  });
  const headingId = `announcement-${item.id}`;
  const reasonId = `withdraw-${item.id}`;
  return (
    <article className="panel case" aria-labelledby={headingId}>
      <header className="case__head">
        <div>
          <h2 id={headingId}>{item.title}</h2>
          <p className="muted">
            For {announcementAudienceLabel(item.audience).toLowerCase()} · written by {item.author}
            {item.publishedAt
              ? ` · published ${item.publishedAt.slice(0, 10)} by ${item.publishedBy}`
              : ''}
            {item.withdrawnBy ? ` · withdrawn by ${item.withdrawnBy}` : ''}
          </p>
        </div>
        <span className={`pill pill--${tones[item.status]}`}>
          {announcementStatusLabels[item.status]}
        </span>
      </header>
      <p className="announcement__body">{item.body}</p>
      {next === 'publish' ? (
        <form action={action} className="inline-form">
          <input type="hidden" name="caseId" value={item.id} />
          <div>
            <button type="submit" className="button" disabled={pending}>
              {pending ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </form>
      ) : null}
      {next === 'withdraw' ? (
        <form action={action} className="inline-form">
          <input type="hidden" name="caseId" value={item.id} />
          <div className="field">
            <label htmlFor={reasonId}>
              Reason for withdrawing (required, recorded in the audit log)
            </label>
            <textarea
              id={reasonId}
              name="reason"
              rows={2}
              required
              minLength={REASON_MIN_LENGTH}
              maxLength={500}
            />
          </div>
          <div>
            <button type="submit" className="button button--small" disabled={pending}>
              {pending ? 'Withdrawing…' : 'Withdraw'}
            </button>
          </div>
        </form>
      ) : null}
      <Outcome state={state} />
    </article>
  );
}
