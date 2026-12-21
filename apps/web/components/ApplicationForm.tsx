'use client';

import type { OpportunityDetail } from '@film/contracts';
import {
  APPLICATION_NOTE_MAX,
  checkDraft,
  draftHasContent,
  emptyDraft,
  materialField,
  needsRightsConfirmation,
  NOTE_FIELD,
  parseStoredDraft,
  questionField,
  RIGHTS_FIELD,
  type ApplicationDraft,
} from '@film/domain';
import { useEffect, useRef, useState, type FormEvent } from 'react';

/** Where a draft is kept. Injectable so tests need no browser storage. */
export interface DraftStorage {
  read(id: string): unknown;
  write(id: string, draft: ApplicationDraft): void;
  clear(id: string): void;
}

const storageKey = (id: string) => `application-draft:${id}`;

/**
 * This browser only. Storage can be unavailable (private windows, blocked site data),
 * so every call is guarded and the form works without it.
 */
export const browserDraftStorage: DraftStorage = {
  read(id) {
    try {
      const raw = window.localStorage.getItem(storageKey(id));
      return raw ? (JSON.parse(raw) as unknown) : null;
    } catch {
      return null;
    }
  },
  write(id, draft) {
    try {
      window.localStorage.setItem(storageKey(id), JSON.stringify(draft));
    } catch {
      // The draft stays in memory for this visit.
    }
  },
  clear(id) {
    try {
      window.localStorage.removeItem(storageKey(id));
    } catch {
      // Nothing to clear.
    }
  },
};

const fieldId = (field: string) => `f-${field.replace(/[^A-Za-z0-9_-]/g, '-')}`;

/**
 * Prepares an application as a draft on this device. It never sends anything:
 * sending needs member accounts, so the form says so and offers no send button.
 */
export function ApplicationForm({
  opportunity,
  storage = browserDraftStorage,
}: {
  opportunity: OpportunityDetail;
  storage?: DraftStorage;
}) {
  const rsvp = opportunity.applyMode === 'rsvp';
  const noun = rsvp ? 'request' : 'application';
  const [draft, setDraft] = useState<ApplicationDraft>(() => emptyDraft(opportunity.id));
  const [loaded, setLoaded] = useState(false);
  const [restored, setRestored] = useState(false);
  const [checked, setChecked] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState('');
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Restore after the first render so server and browser markup match.
  useEffect(() => {
    const stored = parseStoredDraft(storage.read(opportunity.id), opportunity);
    if (draftHasContent(stored)) {
      setDraft(stored);
      setRestored(true);
    }
    setLoaded(true);
  }, [opportunity, storage]);

  useEffect(() => {
    if (!loaded) return;
    if (draftHasContent(draft)) storage.write(opportunity.id, draft);
    else storage.clear(opportunity.id);
  }, [draft, loaded, opportunity.id, storage]);

  const check = checkDraft(opportunity, draft);
  const errors = checked ? check.errors : {};
  const errorFields = Object.keys(errors);
  const update = (change: Partial<ApplicationDraft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setNotice('');
  };
  const answer = (key: string, value: string) =>
    update({ answers: { ...draft.answers, [key]: value } });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    setNotice('');
    // Move focus to the outcome so it is announced and visible.
    requestAnimationFrame(() => (check.complete ? resultRef : summaryRef).current?.focus());
  };

  const clear = () => {
    storage.clear(opportunity.id);
    setDraft(emptyDraft(opportunity.id));
    setChecked(false);
    setRestored(false);
    setConfirmClear(false);
    setNotice('Draft cleared.');
  };

  const describe = (field: string, extra?: string) =>
    [extra, errors[field] ? `${fieldId(field)}-error` : undefined].filter(Boolean).join(' ') ||
    undefined;
  const FieldError = ({ field }: { field: string }) =>
    errors[field] ? (
      <p className="field-error" id={`${fieldId(field)}-error`}>
        {errors[field]}
      </p>
    ) : null;
  const labelFor = (field: string): string => {
    if (field === RIGHTS_FIELD) return 'Rights confirmation';
    if (field === NOTE_FIELD) return 'Note to the reviewer';
    const material = opportunity.materials.find((m) => materialField(m.key) === field);
    if (material) return material.label;
    return opportunity.questions.find((q) => questionField(q.key) === field)?.label ?? field;
  };

  return (
    <form className="stack" noValidate onSubmit={submit} aria-label={`Your ${noun}`}>
      <p className="banner" role="note">
        This is a draft on this device. Nothing is sent to {opportunity.organization.name} or to the
        platform. Sending opens with member accounts.
      </p>

      {restored ? (
        <p className="muted small" role="status">
          We restored the draft you started in this browser.
        </p>
      ) : null}

      {checked && errorFields.length > 0 ? (
        <div className="card error-summary" role="alert" tabIndex={-1} ref={summaryRef}>
          <h2>
            {errorFields.length === 1
              ? 'One thing needs attention'
              : `${errorFields.length} things need attention`}
          </h2>
          <ul>
            {errorFields.map((field) => (
              <li key={field}>
                <a href={`#${fieldId(field)}`}>
                  {errors[field]!.startsWith(labelFor(field))
                    ? errors[field]
                    : `${labelFor(field)}: ${errors[field]}`}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {opportunity.materials.length > 0 ? (
        <fieldset className="card stack stack--tight">
          <legend>What to prepare</legend>
          <p className="muted small">
            Files are attached from your Creator Studio once accounts are live. For now, tick what
            you have ready.
          </p>
          {opportunity.materials.map((material) => {
            const field = materialField(material.key);
            return (
              <div key={material.key}>
                <label className="check">
                  <input
                    id={fieldId(field)}
                    type="checkbox"
                    checked={draft.materialsReady[material.key] === true}
                    aria-invalid={errors[field] ? true : undefined}
                    aria-describedby={describe(
                      field,
                      material.note ? `${fieldId(field)}-note` : undefined,
                    )}
                    onChange={(event) =>
                      update({
                        materialsReady: {
                          ...draft.materialsReady,
                          [material.key]: event.target.checked,
                        },
                      })
                    }
                  />
                  <span>
                    {material.label}{' '}
                    <span className="muted">({material.required ? 'required' : 'optional'})</span>
                  </span>
                </label>
                {material.note ? (
                  <p className="muted small" id={`${fieldId(field)}-note`}>
                    {material.note}
                  </p>
                ) : null}
                <FieldError field={field} />
              </div>
            );
          })}
        </fieldset>
      ) : null}

      {opportunity.questions.length > 0 ? (
        <div className="card stack">
          <h2>Questions from {opportunity.organization.name}</h2>
          {opportunity.questions.map((question) => {
            const field = questionField(question.key);
            const value = draft.answers[question.key] ?? '';
            const help = question.help ? `${fieldId(field)}-help` : undefined;
            const suffix = question.required ? '' : ' (optional)';
            if (question.type === 'yes_no') {
              return (
                <fieldset
                  key={question.key}
                  className="choice"
                  id={fieldId(field)}
                  tabIndex={-1}
                  aria-describedby={describe(field, help)}
                >
                  <legend>
                    {question.label}
                    {suffix}
                  </legend>
                  {question.help ? (
                    <p className="muted small" id={help}>
                      {question.help}
                    </p>
                  ) : null}
                  <div className="choice__options">
                    {(['yes', 'no'] as const).map((option) => (
                      <label key={option} className="check">
                        <input
                          type="radio"
                          name={`q-${question.key}`}
                          value={option}
                          checked={value === option}
                          onChange={() => answer(question.key, option)}
                        />
                        <span>{option === 'yes' ? 'Yes' : 'No'}</span>
                      </label>
                    ))}
                  </div>
                  <FieldError field={field} />
                </fieldset>
              );
            }
            const counter = `${fieldId(field)}-count`;
            const shared = {
              id: fieldId(field),
              className: 'input',
              value,
              'aria-invalid': errors[field] ? (true as const) : undefined,
              'aria-describedby': describe(field, [help, counter].filter(Boolean).join(' ')),
            };
            return (
              <div key={question.key} className="field">
                <label htmlFor={fieldId(field)}>
                  {question.label}
                  {suffix}
                </label>
                {question.help ? (
                  <p className="muted small" id={help}>
                    {question.help}
                  </p>
                ) : null}
                {question.type === 'long_text' ? (
                  <textarea
                    {...shared}
                    rows={5}
                    onChange={(event) => answer(question.key, event.target.value)}
                  />
                ) : (
                  <input
                    {...shared}
                    type="text"
                    onChange={(event) => answer(question.key, event.target.value)}
                  />
                )}
                <p className="muted small counter" id={counter}>
                  {value.trim().length} of {question.maxLength} characters
                </p>
                <FieldError field={field} />
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="card field">
        <label htmlFor={fieldId(NOTE_FIELD)}>Note to the reviewer (optional)</label>
        <textarea
          id={fieldId(NOTE_FIELD)}
          className="input"
          rows={4}
          value={draft.note}
          aria-invalid={errors[NOTE_FIELD] ? true : undefined}
          aria-describedby={describe(NOTE_FIELD, `${fieldId(NOTE_FIELD)}-count`)}
          onChange={(event) => update({ note: event.target.value })}
        />
        <p className="muted small counter" id={`${fieldId(NOTE_FIELD)}-count`}>
          {draft.note.trim().length} of {APPLICATION_NOTE_MAX} characters
        </p>
        <FieldError field={NOTE_FIELD} />
      </div>

      <section className="card stack stack--tight" aria-labelledby="rights-h">
        <h2 id="rights-h">How your work is treated</h2>
        <p>{opportunity.rightsNotice}</p>
        <p className="muted small">{opportunity.reviewedBy}</p>
        {needsRightsConfirmation(opportunity) ? (
          <>
            <label className="check">
              <input
                id={fieldId(RIGHTS_FIELD)}
                type="checkbox"
                checked={draft.rightsConfirmed}
                aria-invalid={errors[RIGHTS_FIELD] ? true : undefined}
                aria-describedby={describe(RIGHTS_FIELD)}
                onChange={(event) => update({ rightsConfirmed: event.target.checked })}
              />
              <span>
                This is my own work, or I have the right to submit it, and I have read how it will
                be used.
              </span>
            </label>
            <FieldError field={RIGHTS_FIELD} />
          </>
        ) : null}
      </section>

      <p className="small" role="status" aria-live="polite">
        {check.total === 0
          ? 'Nothing is required for this request.'
          : `${check.done} of ${check.total} required items done.`}{' '}
        {loaded && draftHasContent(draft) ? 'Draft saved on this device.' : ''}
        {notice}
      </p>

      {checked && check.complete ? (
        <div className="card state-message state-message--success" tabIndex={-1} ref={resultRef}>
          <h2>Your draft is complete</h2>
          <p>
            Nothing has been sent. When member accounts open you will be able to attach your files
            and send this {noun} to {opportunity.organization.name}.
          </p>
        </div>
      ) : null}

      <div className="actions">
        <button type="submit" className="button">
          Check my {noun}
        </button>
        {confirmClear ? (
          <span className="actions" role="group" aria-label="Clear this draft?">
            <span>Clear everything you entered?</span>
            <button type="button" className="button button--secondary" onClick={clear}>
              Yes, clear it
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setConfirmClear(false)}
            >
              Keep my draft
            </button>
          </span>
        ) : draftHasContent(draft) ? (
          <button
            type="button"
            className="button button--secondary"
            onClick={() => setConfirmClear(true)}
          >
            Clear draft
          </button>
        ) : null}
      </div>
    </form>
  );
}
