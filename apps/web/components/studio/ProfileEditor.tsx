'use client';

import {
  addToList,
  availabilityLabels,
  availabilitySchema,
  checkStudio,
  disciplineGroups,
  disciplineLabel,
  disciplines,
  experienceLabels,
  experienceSchema,
  languageLimits,
  setPrimaryDiscipline,
  skillLimits,
  STUDIO_LIMITS,
  toggleDiscipline,
  type StudioDraft,
} from '@film/domain';
import { useState } from 'react';
import type { StudioStorage } from '../../lib/studio-storage';
import { LoadingState } from '../StateViews';
import { Field } from './Field';
import { useStudio } from './useStudio';

/** A short list the member builds one entry at a time: skills, languages. */
function ListField({
  id,
  label,
  help,
  values,
  limits,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  values: string[];
  limits: { max: number; maxLength: number; noun: string };
  onChange: (values: string[], notice: string) => void;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const add = () => {
    const result = addToList(values, text, limits);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange(result.list, `${result.list.at(-1)} added.`);
    setText('');
    setError('');
  };
  return (
    <div className="stack stack--tight">
      <Field
        id={id}
        label={label}
        help={`${help} ${values.length} of ${limits.max} used.`}
        error={error || undefined}
        announceError
      >
        {(control) => (
          <div className="search">
            <input
              {...control}
              className="input"
              value={text}
              maxLength={limits.maxLength}
              onChange={(event) => {
                setText(event.target.value);
                setError('');
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  add();
                }
              }}
            />
            <button type="button" className="button button--secondary" onClick={add}>
              Add {limits.noun}
            </button>
          </div>
        )}
      </Field>
      {values.length > 0 ? (
        <ul className="tags" aria-label={`Your ${limits.noun}s`}>
          {values.map((value) => (
            <li key={value}>
              <span>{value}</span>
              <button
                type="button"
                className="tag-remove"
                aria-label={`Remove ${value}`}
                onClick={() =>
                  onChange(
                    values.filter((existing) => existing !== value),
                    `${value} removed.`,
                  )
                }
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ProfileEditor({ storage }: { storage?: StudioStorage }) {
  const { draft, loaded, change } = useStudio(storage);
  const [notice, setNotice] = useState('');

  if (!loaded) return <LoadingState label="Opening your studio" count={2} />;

  const set = (patch: Partial<StudioDraft>) => {
    change((current) => ({ ...current, ...patch }));
    setNotice('');
  };
  const check = checkStudio(draft);
  const needed = Object.values(check.errors);
  const atLimit = draft.disciplines.length >= STUDIO_LIMITS.disciplines;

  return (
    <form
      className="stack"
      noValidate
      onSubmit={(event) => event.preventDefault()}
      aria-label="Your profile"
    >
      <p role="status" className="muted small">
        {notice || 'Changes are saved on this device as you type.'}
      </p>

      {needed.length > 0 ? (
        <div
          className="card stack stack--tight"
          role="note"
          aria-label="Needed before your profile can be shown"
        >
          <h2>Needed before your profile can be shown</h2>
          <ul>
            {needed.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="card stack" aria-labelledby="basics-h">
        <h2 id="basics-h">The basics</h2>
        <Field id="profile-name-input" label="Name you work under">
          {(control) => (
            <input
              {...control}
              className="input"
              value={draft.name}
              maxLength={STUDIO_LIMITS.name}
              autoComplete="name"
              onChange={(event) => set({ name: event.target.value })}
            />
          )}
        </Field>
        <Field
          id="profile-headline"
          label="Headline (optional)"
          help={'A few words under your name, like "Actor and voice artist".'}
        >
          {(control) => (
            <input
              {...control}
              className="input"
              value={draft.headline}
              maxLength={STUDIO_LIMITS.headline}
              onChange={(event) => set({ headline: event.target.value })}
            />
          )}
        </Field>
        <Field
          id="profile-location"
          label="City (optional)"
          help="City or region only. Never a street address."
        >
          {(control) => (
            <input
              {...control}
              className="input"
              value={draft.location}
              maxLength={STUDIO_LIMITS.location}
              autoComplete="address-level2"
              onChange={(event) => set({ location: event.target.value })}
            />
          )}
        </Field>
        <Field
          id="profile-about"
          label="About (optional)"
          help={`${draft.about.length} of ${STUDIO_LIMITS.about} characters`}
        >
          {(control) => (
            <textarea
              {...control}
              className="input"
              rows={5}
              value={draft.about}
              maxLength={STUDIO_LIMITS.about}
              onChange={(event) => set({ about: event.target.value })}
            />
          )}
        </Field>
        <div className="filters">
          <label className="field">
            Availability
            <select
              className="input"
              value={draft.availability}
              onChange={(event) =>
                set({ availability: availabilitySchema.parse(event.target.value) })
              }
            >
              {availabilitySchema.options.map((option) => (
                <option key={option} value={option}>
                  {availabilityLabels[option]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Experience
            <select
              className="input"
              value={draft.experience}
              onChange={(event) => set({ experience: experienceSchema.parse(event.target.value) })}
            >
              {experienceSchema.options.map((option) => (
                <option key={option} value={option}>
                  {experienceLabels[option]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="card stack" aria-labelledby="disciplines-h">
        <h2 id="disciplines-h">Disciplines</h2>
        <p className="muted small" id="disciplines-help">
          Choose every discipline you work in, up to {STUDIO_LIMITS.disciplines}.{' '}
          {draft.disciplines.length} of {STUDIO_LIMITS.disciplines} chosen.
          {atLimit ? ' Remove one to choose another.' : ''}
        </p>
        {disciplineGroups.map((group) => (
          <fieldset key={group.key} className="choice" aria-describedby="disciplines-help">
            <legend>{group.label}</legend>
            <div className="check-grid">
              {disciplines
                .filter((discipline) => discipline.group === group.key)
                .map((discipline) => {
                  const chosen = draft.disciplines.includes(discipline.key);
                  return (
                    <label key={discipline.key} className="check">
                      <input
                        type="checkbox"
                        checked={chosen}
                        disabled={!chosen && atLimit}
                        onChange={() => {
                          change((current) => toggleDiscipline(current, discipline.key));
                          setNotice('');
                        }}
                      />
                      <span>{discipline.label}</span>
                    </label>
                  );
                })}
            </div>
          </fieldset>
        ))}
        {draft.disciplines.length > 1 ? (
          <fieldset className="choice">
            <legend>Primary discipline</legend>
            <p className="muted small">Shown first on your profile and in search results.</p>
            <div className="check-grid">
              {draft.disciplines.map((key) => (
                <label key={key} className="check">
                  <input
                    type="radio"
                    name="primary-discipline"
                    checked={draft.primaryDiscipline === key}
                    onChange={() => {
                      change((current) => setPrimaryDiscipline(current, key));
                      setNotice(`${disciplineLabel(key)} is now your primary discipline.`);
                    }}
                  />
                  <span>{disciplineLabel(key)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
      </section>

      <section className="card stack" aria-labelledby="skills-h">
        <h2 id="skills-h">Skills and languages</h2>
        <ListField
          id="skill"
          label="Skills"
          help='Specific things you can do, like "Stage combat".'
          values={draft.skills}
          limits={skillLimits}
          onChange={(skills, message) => {
            change((current) => ({ ...current, skills }));
            setNotice(message);
          }}
        />
        <ListField
          id="language"
          label="Languages"
          help="Languages you can work in."
          values={draft.languages}
          limits={languageLimits}
          onChange={(languages, message) => {
            change((current) => ({ ...current, languages }));
            setNotice(message);
          }}
        />
      </section>
    </form>
  );
}
