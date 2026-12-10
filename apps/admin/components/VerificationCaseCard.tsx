'use client';

import type { VerificationCase } from '@film/contracts';
import { REASON_MIN_LENGTH, formatWaiting } from '@film/domain';
import { useActionState } from 'react';
import type { DecisionState } from '../lib/actions';

const checkWords = { pass: 'Passed', warn: 'Needs a look', fail: 'Failed' } as const;

export type DecideAction = (previous: DecisionState, formData: FormData) => Promise<DecisionState>;

/** One organization awaiting verification: the evidence, then a decision that requires a reason. */
export function VerificationCaseCard({
  item,
  now,
  targetHours,
  decide,
}: {
  item: VerificationCase;
  now: number;
  targetHours: number;
  decide: DecideAction;
}) {
  const [state, action, pending] = useActionState(decide, { status: 'idle' });
  const waited = (now - Date.parse(item.submittedAt)) / 3_600_000;
  const headingId = `case-${item.id}`;
  const reasonId = `reason-${item.id}`;
  return (
    <article className="panel case" aria-labelledby={headingId}>
      <header className="case__head">
        <div>
          <h2 id={headingId}>{item.organization.name}</h2>
          <p className="muted">
            {item.organization.kind} · {item.organization.location}
          </p>
        </div>
        {item.status === 'pending' ? (
          <span className={`pill ${waited > targetHours ? 'pill--warn' : 'pill--ok'}`}>
            Waiting {formatWaiting(waited)}
            {waited > targetHours ? ' · over target' : ''}
          </span>
        ) : (
          <span className={`pill ${item.status === 'approved' ? 'pill--ok' : 'pill--bad'}`}>
            {item.status === 'approved' ? 'Approved' : 'Denied'}
            {item.decidedBy ? ` by ${item.decidedBy}` : ''}
          </span>
        )}
      </header>

      <ul className="checks" aria-label="Automatic checks">
        {item.checks.map((check) => (
          <li key={check.name}>
            <span
              className={`pill pill--${check.result === 'pass' ? 'ok' : check.result === 'warn' ? 'warn' : 'bad'}`}
            >
              {checkWords[check.result]}
            </span>
            <span>
              <strong>{check.name}.</strong> {check.note}
            </span>
          </li>
        ))}
      </ul>

      {item.status === 'pending' ? (
        <form action={action} className="decision">
          <input type="hidden" name="caseId" value={item.id} />
          <fieldset>
            <legend>Decision</legend>
            <label className="radio">
              <input type="radio" name="decision" value="approve" required /> Approve
            </label>
            <label className="radio">
              <input type="radio" name="decision" value="deny" required /> Deny
            </label>
          </fieldset>
          <div className="field">
            <label htmlFor={reasonId}>Reason (required, recorded in the audit log)</label>
            <textarea
              id={reasonId}
              name="reason"
              rows={2}
              required
              minLength={REASON_MIN_LENGTH}
              maxLength={500}
              aria-describedby={`${reasonId}-hint`}
            />
            <p id={`${reasonId}-hint`} className="muted small">
              At least {REASON_MIN_LENGTH} characters. A denial tells the organization what to fix.
            </p>
          </div>
          <button type="submit" className="button" disabled={pending}>
            {pending ? 'Saving…' : 'Record decision'}
          </button>
          {state.status === 'error' ? (
            <p role="alert" className="form-error">
              {state.message}
            </p>
          ) : null}
        </form>
      ) : null}
      {state.status === 'done' ? (
        <p role="status" className="form-ok">
          {state.message}
        </p>
      ) : null}
    </article>
  );
}
