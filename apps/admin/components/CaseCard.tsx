'use client';

import { REASON_MIN_LENGTH, formatWaiting } from '@film/domain';
import { useActionState, type ReactNode } from 'react';
import type { DecisionState } from '../lib/actions';

export type DecideAction = (previous: DecisionState, formData: FormData) => Promise<DecisionState>;

export type CaseCheck = { name: string; result: 'pass' | 'warn' | 'fail'; note: string };
const checkWords = { pass: 'Passed', warn: 'Needs a look', fail: 'Failed' } as const;
const checkTone = { pass: 'ok', warn: 'warn', fail: 'bad' } as const;

/**
 * One case in a staff queue: the evidence, then a decision that requires a reason.
 * The API checks the permission, the reason and the audit record; this only presents them.
 */
export function CaseCard({
  id,
  title,
  subtitle,
  waiting,
  decided,
  checks,
  options,
  hint,
  blocked,
  legend = 'Decision',
  submitLabel = 'Record decision',
  decide,
  children,
}: {
  id: string;
  title: string;
  subtitle: string;
  /** Set while the case is still open: hours waited and whether that is past target. */
  waiting?: { hours: number; overTarget: boolean };
  /** Set once decided: the outcome in words. Colour never carries it alone. */
  decided?: { label: string; tone: 'ok' | 'warn' | 'bad' };
  checks?: readonly CaseCheck[];
  options: readonly { value: string; label: string }[];
  hint: string;
  /** Why one of the usual choices is not offered for this case. */
  blocked?: string;
  legend?: string;
  submitLabel?: string;
  decide: DecideAction;
  children?: ReactNode;
}) {
  const [state, action, pending] = useActionState(decide, { status: 'idle' });
  const headingId = `case-${id}`;
  const reasonId = `reason-${id}`;
  return (
    <article className="panel case" aria-labelledby={headingId}>
      <header className="case__head">
        <div>
          <h2 id={headingId}>{title}</h2>
          <p className="muted">{subtitle}</p>
        </div>
        {decided ? (
          <span className={`pill pill--${decided.tone}`}>{decided.label}</span>
        ) : waiting ? (
          <span className={`pill ${waiting.overTarget ? 'pill--warn' : 'pill--ok'}`}>
            Waiting {formatWaiting(waiting.hours)}
            {waiting.overTarget ? ' · over target' : ''}
          </span>
        ) : null}
      </header>

      {children}

      {checks && checks.length > 0 ? (
        <ul className="checks" aria-label="Automatic checks">
          {checks.map((check) => (
            <li key={check.name}>
              <span className={`pill pill--${checkTone[check.result]}`}>
                {checkWords[check.result]}
              </span>
              <span>
                <strong>{check.name}.</strong> {check.note}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {decided ? null : (
        <form action={action} className="decision">
          <input type="hidden" name="caseId" value={id} />
          {blocked ? (
            <p className="blocked" role="note">
              {blocked}
            </p>
          ) : null}
          <fieldset>
            <legend>{legend}</legend>
            {options.map((option) => (
              <label className="radio" key={option.value}>
                <input type="radio" name="decision" value={option.value} required /> {option.label}
              </label>
            ))}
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
              At least {REASON_MIN_LENGTH} characters. {hint}
            </p>
          </div>
          <button type="submit" className="button" disabled={pending}>
            {pending ? 'Saving…' : submitLabel}
          </button>
          {state.status === 'error' ? (
            <p role="alert" className="form-error">
              {state.message}
            </p>
          ) : null}
        </form>
      )}
      {state.status === 'done' ? (
        <p role="status" className="form-ok">
          {state.message}
        </p>
      ) : null}
    </article>
  );
}

export const decidedBy = (label: string, name: string | undefined): string =>
  name ? `${label} by ${name}` : label;
