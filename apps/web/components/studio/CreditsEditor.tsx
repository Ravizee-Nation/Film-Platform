'use client';

import { checkCredit, nextEntryId, STUDIO_LIMITS, type CreditInput } from '@film/domain';
import { useRef, useState, type FormEvent } from 'react';
import type { StudioStorage } from '../../lib/studio-storage';
import { LoadingState } from '../StateViews';
import { Field } from './Field';
import { useStudio } from './useStudio';

const blank: CreditInput = { title: '', role: '', year: '', format: '' };
const labels: Record<keyof CreditInput, string> = {
  title: 'Production title',
  role: 'Your role',
  year: 'Year',
  format: 'Format (optional)',
};

export function CreditsEditor({
  storage,
  currentYear = new Date().getFullYear(),
}: {
  storage?: StudioStorage;
  currentYear?: number;
}) {
  const { draft, loaded, change } = useStudio(storage);
  const [input, setInput] = useState<CreditInput>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const summaryRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  if (!loaded) return <LoadingState label="Opening your studio" count={2} />;

  const full = draft.credits.length >= STUDIO_LIMITS.credits;
  const credits = [...draft.credits].sort((a, b) => b.year - a.year);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = checkCredit(input, currentYear);
    if (!result.ok) {
      setErrors(result.errors);
      setNotice('');
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    change((current) => ({
      ...current,
      credits: [
        ...current.credits,
        { id: nextEntryId(current.credits, 'credit'), ...result.value },
      ],
    }));
    setInput(blank);
    setErrors({});
    setNotice(`${result.value.title} added.`);
    titleRef.current?.focus();
  };
  const field = (key: keyof CreditInput, extra: { maxLength: number; inputMode?: 'numeric' }) => (
    <Field id={`credit-${key}`} label={labels[key]} error={errors[key]}>
      {(control) => (
        <input
          {...control}
          ref={key === 'title' ? titleRef : undefined}
          className="input"
          value={input[key]}
          onChange={(event) => setInput({ ...input, [key]: event.target.value })}
          {...extra}
        />
      )}
    </Field>
  );
  const errorKeys = Object.keys(errors) as (keyof CreditInput)[];

  return (
    <>
      <p role="status" className="muted small">
        {notice}
      </p>
      <section className="card stack stack--tight" aria-labelledby="credits-h">
        <h2 id="credits-h">Your credits</h2>
        {credits.length === 0 ? (
          <p className="muted">
            No credits yet. Add productions you have worked on: films, series, theatre, music,
            commercials, student and community work all count.
          </p>
        ) : (
          <ul className="entries">
            {credits.map((credit) => (
              <li key={credit.id}>
                <div>
                  <strong>{credit.title}</strong>
                  <p className="muted small">
                    {credit.role} · {credit.year}
                    {credit.format ? ` · ${credit.format}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="button button--secondary"
                  aria-label={`Remove ${credit.title} (${credit.year})`}
                  onClick={() => {
                    change((current) => ({
                      ...current,
                      credits: current.credits.filter((existing) => existing.id !== credit.id),
                    }));
                    setNotice(`${credit.title} removed.`);
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {full ? (
        <p className="card muted">
          You have reached the limit of {STUDIO_LIMITS.credits} credits. Remove one to add another.
        </p>
      ) : (
        <form className="card stack" noValidate onSubmit={submit} aria-labelledby="add-credit-h">
          <h2 id="add-credit-h">Add a credit</h2>
          {errorKeys.length > 0 ? (
            <div className="error-summary card" role="alert" tabIndex={-1} ref={summaryRef}>
              <h3>
                {errorKeys.length === 1
                  ? 'One thing needs attention'
                  : `${errorKeys.length} things need attention`}
              </h3>
              <ul>
                {errorKeys.map((key) => (
                  <li key={key}>
                    <a href={`#credit-${key}`}>{errors[key]}</a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {field('title', { maxLength: STUDIO_LIMITS.creditTitle })}
          {field('role', { maxLength: STUDIO_LIMITS.creditRole })}
          <div className="filters">
            {field('year', { maxLength: 4, inputMode: 'numeric' })}
            {field('format', { maxLength: STUDIO_LIMITS.creditFormat })}
          </div>
          <div className="actions">
            <button type="submit" className="button">
              Add credit
            </button>
          </div>
        </form>
      )}
    </>
  );
}
