'use client';

import {
  checkOrgRegistration,
  emptyOrgRegistration,
  ORG_REGISTRATION_LIMITS,
  organizationKinds,
  orgRegistrationSteps,
  parseStoredOrgRegistration,
  type OrgRegistration,
  type OrgRegistrationField,
} from '@film/domain';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  browserOrgRegistrationStorage,
  type OrgRegistrationStorage,
} from '../../lib/org-registration-storage';
import { LoadingState } from '../StateViews';
import { Field } from '../studio/Field';

const ids: Record<OrgRegistrationField, string> = {
  name: 'org-name',
  location: 'org-location',
  website: 'org-website',
  about: 'org-about',
  yourRole: 'org-your-role',
  authorized: 'org-authorized',
};

/**
 * A draft registration for an organization. It can be checked but not sent: there is
 * no account to own the organization and no agency queue to receive it.
 */
export function RegisterOrganization({
  storage = browserOrgRegistrationStorage,
}: {
  storage?: OrgRegistrationStorage;
}) {
  const [draft, setDraft] = useState<OrgRegistration>(emptyOrgRegistration);
  const [loaded, setLoaded] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<OrgRegistrationField, string>>>({});
  const [checked, setChecked] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(parseStoredOrgRegistration(storage.read()));
    setLoaded(true);
  }, [storage]);

  if (!loaded) return <LoadingState label="Opening your draft" count={2} />;

  const set = <K extends keyof OrgRegistration>(key: K, value: OrgRegistration[K]) => {
    const next = { ...draft, [key]: value };
    setDraft(next);
    setChecked(false);
    storage.write(next);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = checkOrgRegistration(draft);
    if (!result.ok) {
      setErrors(result.errors);
      setChecked(false);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setErrors({});
    setChecked(true);
    requestAnimationFrame(() => resultRef.current?.focus());
  };
  const discard = () => {
    storage.clear();
    setDraft(emptyOrgRegistration());
    setErrors({});
    setChecked(false);
  };
  const errorKeys = Object.keys(errors) as OrgRegistrationField[];

  return (
    <div className="stack">
      <form className="card stack" noValidate onSubmit={submit} aria-labelledby="org-form-h">
        <h2 id="org-form-h">About the organization</h2>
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
                  <a href={`#${ids[key]}`}>{errors[key]}</a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <Field id={ids.name} label="Organization name" error={errors.name}>
          {(control) => (
            <input
              {...control}
              className="input"
              autoComplete="organization"
              value={draft.name}
              maxLength={ORG_REGISTRATION_LIMITS.name}
              onChange={(event) => set('name', event.target.value)}
            />
          )}
        </Field>
        <Field id="org-kind" label="Kind of organization">
          {(control) => (
            <select
              {...control}
              className="input"
              value={draft.kind}
              onChange={(event) => set('kind', event.target.value as OrgRegistration['kind'])}
            >
              {organizationKinds.map((kind) => (
                <option key={kind}>{kind}</option>
              ))}
            </select>
          )}
        </Field>
        <Field id={ids.location} label="City" error={errors.location}>
          {(control) => (
            <input
              {...control}
              className="input"
              value={draft.location}
              maxLength={ORG_REGISTRATION_LIMITS.location}
              onChange={(event) => set('location', event.target.value)}
            />
          )}
        </Field>
        <Field
          id={ids.website}
          label="Website (optional)"
          help="A full address starting with https://"
          error={errors.website}
        >
          {(control) => (
            <input
              {...control}
              className="input"
              type="url"
              inputMode="url"
              autoComplete="url"
              value={draft.website}
              maxLength={ORG_REGISTRATION_LIMITS.website}
              onChange={(event) => set('website', event.target.value)}
            />
          )}
        </Field>
        <Field
          id={ids.about}
          label="What the organization does"
          help="Shown on its public page. At least 20 characters."
          error={errors.about}
        >
          {(control) => (
            <textarea
              {...control}
              className="input"
              rows={4}
              value={draft.about}
              maxLength={ORG_REGISTRATION_LIMITS.about}
              onChange={(event) => set('about', event.target.value)}
            />
          )}
        </Field>
        <Field
          id={ids.yourRole}
          label="Your role there"
          help="For example Producer or Casting director."
          error={errors.yourRole}
        >
          {(control) => (
            <input
              {...control}
              className="input"
              autoComplete="organization-title"
              value={draft.yourRole}
              maxLength={ORG_REGISTRATION_LIMITS.yourRole}
              onChange={(event) => set('yourRole', event.target.value)}
            />
          )}
        </Field>
        <div>
          <label className="check">
            <input
              id={ids.authorized}
              type="checkbox"
              checked={draft.authorized}
              aria-invalid={errors.authorized ? true : undefined}
              aria-describedby={errors.authorized ? `${ids.authorized}-error` : undefined}
              onChange={(event) => set('authorized', event.target.checked)}
            />
            <span>I am authorized to act for this organization.</span>
          </label>
          {errors.authorized ? (
            <p className="field-error" id={`${ids.authorized}-error`}>
              {errors.authorized}
            </p>
          ) : null}
        </div>
        <p className="muted small">
          Do not enter bank details, tax numbers or identity documents here. Evidence is asked for
          later, by the agency, through a private upload.
        </p>
        <div className="actions">
          <button type="submit" className="button">
            Check my draft
          </button>
          <button type="button" className="button button--secondary" onClick={discard}>
            Discard draft
          </button>
        </div>
      </form>

      {checked ? (
        <div className="card stack stack--tight" role="status" tabIndex={-1} ref={resultRef}>
          <h2>Your draft is complete</h2>
          <p>
            <strong>Nothing was sent.</strong> Registering an organization opens with member
            accounts. Your draft is kept in this browser.
          </p>
        </div>
      ) : null}

      <section className="card stack stack--tight" aria-labelledby="after-h">
        <h2 id="after-h">What happens after you register</h2>
        <ol className="timeline">
          {orgRegistrationSteps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}.</strong> {step.body}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
