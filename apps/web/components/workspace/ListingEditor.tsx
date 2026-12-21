'use client';

import {
  asksForOriginalWork,
  checkListingDraft,
  compensationLabels,
  compensationSchema,
  emptyListingDraft,
  LISTING_LIMITS,
  listingDraftHasContent,
  listingFieldLabels,
  materialKindLabels,
  materialKinds,
  opportunityKinds,
  opportunityKindSchema,
  parseStoredListingDraft,
  SUBMISSION_TERMS,
  workModeLabels,
  workModeSchema,
  type ListingDraft,
  type ListingField,
} from '@film/domain';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { browserListingStorage, type ListingStorage } from '../../lib/listing-storage';
import { Field } from '../studio/Field';
import { LoadingState } from '../StateViews';

const fieldId = (field: ListingField) => `listing-${field}`;

/**
 * Writes a listing as a draft on this device. It never sends anything: sending a
 * listing to the agency needs partner accounts, so there is no send button.
 */
export function ListingEditor({
  organization,
  canSend,
  storage = browserListingStorage,
  now = () => new Date(),
}: {
  organization: { id: string; name: string; verified: boolean };
  /** Whether this seat is one that sends listings to the agency. */
  canSend: boolean;
  storage?: ListingStorage;
  now?: () => Date;
}) {
  const [draft, setDraft] = useState<ListingDraft>(() => emptyListingDraft(organization.id));
  const [loaded, setLoaded] = useState(false);
  const [restored, setRestored] = useState(false);
  const [checked, setChecked] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState('');
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Restore after the first render so server and browser markup match.
  useEffect(() => {
    const stored = parseStoredListingDraft(storage.read(organization.id), organization.id);
    if (listingDraftHasContent(stored)) {
      setDraft(stored);
      setRestored(true);
    }
    setLoaded(true);
  }, [organization.id, storage]);

  useEffect(() => {
    if (!loaded) return;
    if (listingDraftHasContent(draft)) storage.write(organization.id, draft);
    else storage.clear(organization.id);
  }, [draft, loaded, organization.id, storage]);

  if (!loaded) return <LoadingState label="Opening your draft" count={2} />;

  const check = checkListingDraft(draft, { verified: organization.verified, now: now() });
  const errors = checked ? check.errors : {};
  const errorFields = Object.keys(errors) as ListingField[];
  const set = (patch: Partial<ListingDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setNotice('');
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    setNotice('');
    // Move focus to the outcome so it is announced and visible.
    requestAnimationFrame(() => (check.complete ? resultRef : summaryRef).current?.focus());
  };
  const clear = () => {
    storage.clear(organization.id);
    setDraft(emptyListingDraft(organization.id));
    setChecked(false);
    setRestored(false);
    setConfirmClear(false);
    setNotice('Draft cleared.');
  };

  const text = (
    field: 'title' | 'summary' | 'description' | 'location' | 'dates' | 'compensationNote',
    help: string,
    rows?: number,
  ) => (
    <Field
      id={fieldId(field)}
      label={listingFieldLabels[field]}
      help={`${help} ${draft[field].length} of ${LISTING_LIMITS[field]} characters.`}
      error={errors[field]}
    >
      {(control) =>
        rows ? (
          <textarea
            {...control}
            className="input"
            rows={rows}
            value={draft[field]}
            maxLength={LISTING_LIMITS[field]}
            onChange={(event) => set({ [field]: event.target.value })}
          />
        ) : (
          <input
            {...control}
            className="input"
            value={draft[field]}
            maxLength={LISTING_LIMITS[field]}
            onChange={(event) => set({ [field]: event.target.value })}
          />
        )
      }
    </Field>
  );

  return (
    <form className="stack" noValidate onSubmit={submit} aria-label="New listing">
      <p className="banner" role="note">
        This is a draft on this device. Nothing is sent to the agency or published, and your team
        cannot see it. Sending listings for approval opens with partner accounts.
      </p>
      <p role="status" className="muted small">
        {notice ||
          (restored
            ? 'We restored the draft you started in this browser.'
            : 'Changes are saved on this device as you type.')}
      </p>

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
                  {listingFieldLabels[field]}: {errors[field]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="card stack" aria-labelledby="listing-what-h">
        <h2 id="listing-what-h">What you are looking for</h2>
        {text('title', 'Say the role or the ask plainly.')}
        <Field id={fieldId('kind')} label={listingFieldLabels.kind} error={errors.kind}>
          {(control) => (
            <select
              {...control}
              className="input"
              value={draft.kind}
              onChange={(event) =>
                set({
                  kind:
                    event.target.value === ''
                      ? ''
                      : opportunityKindSchema.parse(event.target.value),
                })
              }
            >
              <option value="">Choose a type</option>
              {opportunityKinds.map((kind) => (
                <option key={kind.key} value={kind.key}>
                  {kind.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        {text('summary', 'One or two sentences shown on cards.', 2)}
        {text('description', 'The work, who it suits and what happens after applying.', 8)}
      </section>

      <section className="card stack" aria-labelledby="listing-where-h">
        <h2 id="listing-where-h">Where, when and pay</h2>
        {text('location', 'City or region, or "Online". Never a street address.')}
        <Field id={fieldId('workMode')} label={listingFieldLabels.workMode} error={errors.workMode}>
          {(control) => (
            <select
              {...control}
              className="input"
              value={draft.workMode}
              onChange={(event) =>
                set({
                  workMode:
                    event.target.value === '' ? '' : workModeSchema.parse(event.target.value),
                })
              }
            >
              <option value="">Choose one</option>
              {workModeSchema.options.map((option) => (
                <option key={option} value={option}>
                  {workModeLabels[option]}
                </option>
              ))}
            </select>
          )}
        </Field>
        {text('dates', 'When the work or event happens, in your words.')}
        <Field
          id={fieldId('compensation')}
          label={listingFieldLabels.compensation}
          help="Shown on the listing. People can filter for paid work."
          error={errors.compensation}
        >
          {(control) => (
            <select
              {...control}
              className="input"
              value={draft.compensation}
              onChange={(event) =>
                set({
                  compensation:
                    event.target.value === '' ? '' : compensationSchema.parse(event.target.value),
                })
              }
            >
              <option value="">Choose one</option>
              {compensationSchema.options.map((option) => (
                <option key={option} value={option}>
                  {compensationLabels[option]}
                </option>
              ))}
            </select>
          )}
        </Field>
        {text(
          'compensationNote',
          'The rate or what is offered. Required when the work is unpaid or expenses only.',
        )}
        <Field
          id={fieldId('deadline')}
          label={`${listingFieldLabels.deadline} (optional)`}
          help="The last day to apply. Leave empty for no closing date."
          error={errors.deadline}
        >
          {(control) => (
            <input
              {...control}
              className="input"
              type="date"
              value={draft.deadline}
              onChange={(event) => set({ deadline: event.target.value })}
            />
          )}
        </Field>
      </section>

      <fieldset className="card stack stack--tight">
        <legend>{listingFieldLabels.materials}</legend>
        <p className="muted small">
          Ask only for what you need to decide. Applicants choose what to send, and you see only
          that.
        </p>
        <div className="check-grid">
          {materialKinds.map((kind) => (
            <label key={kind} className="check">
              <input
                type="checkbox"
                checked={draft.materials.includes(kind)}
                onChange={(event) =>
                  set({
                    materials: materialKinds.filter((candidate) =>
                      candidate === kind
                        ? event.target.checked
                        : draft.materials.includes(candidate),
                    ),
                  })
                }
              />
              <span>{materialKindLabels[kind]}</span>
            </label>
          ))}
        </div>
        {asksForOriginalWork(draft) ? (
          <p className="muted small" role="note">
            This listing asks for people’s own creative work. The terms below apply to all of it.
          </p>
        ) : null}
      </fieldset>

      <section className="card stack stack--tight" aria-labelledby="listing-terms-h">
        <h2 id="listing-terms-h">How you will treat what applicants send</h2>
        <p className="muted small">
          These terms are the same for every listing and are shown to applicants before they send
          anything. Placeholder wording, pending legal review.
        </p>
        <ul>
          {SUBMISSION_TERMS.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ul>
        <label className="check">
          <input
            id={fieldId('termsAccepted')}
            type="checkbox"
            checked={draft.termsAccepted}
            aria-invalid={errors.termsAccepted ? true : undefined}
            aria-describedby={
              errors.termsAccepted ? `${fieldId('termsAccepted')}-error` : undefined
            }
            onChange={(event) => set({ termsAccepted: event.target.checked })}
          />
          <span>{organization.name} accepts these terms</span>
        </label>
        {errors.termsAccepted ? (
          <p className="field-error" id={`${fieldId('termsAccepted')}-error`}>
            {errors.termsAccepted}
          </p>
        ) : null}
      </section>

      {checked && check.complete ? (
        <div className="card stack stack--tight" role="status" tabIndex={-1} ref={resultRef}>
          <h2>This listing is complete. Nothing has been sent.</h2>
          <p>{check.approval.note}</p>
          <p className="muted">
            {!check.approval.allowed
              ? 'It stays as a draft on this device.'
              : canSend
                ? 'Sending it to the agency for approval opens with partner accounts. Until then it stays as a draft on this device.'
                : 'An Admin or Owner sends listings to the agency. Until partner accounts open it stays as a draft on this device.'}
          </p>
        </div>
      ) : null}

      <div className="actions actions--between">
        <button type="submit" className="button">
          Check this listing
        </button>
        {confirmClear ? (
          <span className="actions" role="group" aria-label="Clear this draft?">
            <button type="button" className="button button--secondary" onClick={clear}>
              Yes, clear the draft
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setConfirmClear(false)}
            >
              Keep it
            </button>
          </span>
        ) : (
          <button
            type="button"
            className="button button--secondary"
            disabled={!listingDraftHasContent(draft)}
            onClick={() => setConfirmClear(true)}
          >
            Clear draft
          </button>
        )}
      </div>
    </form>
  );
}
