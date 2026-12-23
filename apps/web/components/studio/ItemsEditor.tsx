'use client';

import {
  checkPortfolioItem,
  checkWork,
  DEFAULT_VISIBILITY,
  nextEntryId,
  portfolioKindLabel,
  portfolioKinds,
  STUDIO_LIMITS,
  visibilityLabel,
  visibilityLevels,
  workKindLabel,
  workKinds,
  workVisibilityLevels,
  type PortfolioKind,
  type StudioDraft,
  type Visibility,
  type WorkKind,
  type WorkVisibility,
} from '@film/domain';
import { useRef, useState, type FormEvent } from 'react';
import type { StudioStorage } from '../../lib/studio-storage';
import { LoadingState } from '../StateViews';
import { Field } from './Field';
import { useStudio } from './useStudio';

/**
 * Portfolio items and written works share one editor: a list where each entry can be
 * edited, re-scoped or removed, and a form that adds an entry or saves an edit. They differ in their
 * kinds, their wording, and the visibility levels on offer (works are never public).
 */
const config = {
  portfolio: {
    noun: 'item',
    listTitle: 'Your portfolio',
    addTitle: 'Add a portfolio item',
    empty:
      'No portfolio items yet. List the headshots, reels, music, artwork and performance samples you want to show.',
    intro:
      'Files cannot be uploaded yet. For now, list what you plan to show and choose who may see each item.',
    kinds: portfolioKinds,
    kindLabel: (key: string) => portfolioKindLabel(key as PortfolioKind),
    levels: visibilityLevels,
    textLabel: 'What it shows',
    textHelp: 'One sentence. Screen readers read this out in place of the image or recording.',
    textMax: STUDIO_LIMITS.itemDescription,
    rights: 'I made this, or I have the right to show it.',
    limit: STUDIO_LIMITS.portfolio,
    prefix: 'item',
  },
  works: {
    noun: 'work',
    listTitle: 'Your written works',
    addTitle: 'Add a work',
    empty:
      'No works yet. List the screenplays, scripts, treatments, pitch decks, music and artwork you may want to submit.',
    intro:
      'Files cannot be uploaded yet. For now, list your works and choose who may see each one. Works can be private, shared with members, or shown on request. They are never public.',
    kinds: workKinds,
    kindLabel: (key: string) => workKindLabel(key as WorkKind),
    levels: workVisibilityLevels,
    textLabel: 'Logline (optional)',
    textHelp: 'One or two sentences about the work.',
    textMax: STUDIO_LIMITS.logline,
    rights: 'I wrote or made this work, or I hold the right to share it.',
    limit: STUDIO_LIMITS.works,
    prefix: 'work',
  },
} as const;

interface Row {
  id: string;
  title: string;
  kind: string;
  text: string;
  visibility: Visibility;
}
function rowsOf(draft: StudioDraft, mode: 'portfolio' | 'works'): Row[] {
  return mode === 'portfolio'
    ? draft.portfolio.map((item) => ({ ...item, text: item.description }))
    : draft.works.map((work) => ({ ...work, text: work.logline }));
}

export function ItemsEditor({
  mode,
  storage,
}: {
  mode: 'portfolio' | 'works';
  storage?: StudioStorage;
}) {
  const c = config[mode];
  const { draft, loaded, change } = useStudio(storage);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<string>(c.kinds[0].key);
  const [text, setText] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(DEFAULT_VISIBILITY);
  const [rights, setRights] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  /** The entry being edited in the form, if any. */
  const [editId, setEditId] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  if (!loaded) return <LoadingState label="Opening your studio" count={2} />;

  const rows = rowsOf(draft, mode);
  const textField = mode === 'portfolio' ? 'description' : 'logline';
  const fieldIds: Record<string, string> = {
    title: `${mode}-title`,
    [textField]: `${mode}-text`,
    rights: `${mode}-rights`,
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const fail = (found: Record<string, string>) => {
      setErrors(found);
      setNotice('');
      requestAnimationFrame(() => summaryRef.current?.focus());
    };
    let added: string;
    if (mode === 'portfolio') {
      const result = checkPortfolioItem({
        title,
        kind: kind as PortfolioKind,
        description: text,
        visibility,
        rightsConfirmed: rights,
      });
      if (!result.ok) return fail(result.errors);
      const { rightsConfirmed: _confirmed, ...item } = result.value;
      added = item.title;
      change((current) => ({
        ...current,
        portfolio: editId
          ? current.portfolio.map((existing) =>
              existing.id === editId ? { id: editId, ...item } : existing,
            )
          : [...current.portfolio, { id: nextEntryId(current.portfolio, c.prefix), ...item }],
      }));
    } else {
      const result = checkWork({
        title,
        kind: kind as WorkKind,
        logline: text,
        visibility: visibility as WorkVisibility,
        rightsConfirmed: rights,
      });
      if (!result.ok) return fail(result.errors);
      const { rightsConfirmed: _confirmed, ...work } = result.value;
      added = work.title;
      change((current) => ({
        ...current,
        works: editId
          ? current.works.map((existing) =>
              existing.id === editId ? { id: editId, ...work } : existing,
            )
          : [...current.works, { id: nextEntryId(current.works, c.prefix), ...work }],
      }));
    }
    resetForm();
    setNotice(editId ? `${added} updated.` : `${added} added as ${visibilityLabel(visibility)}.`);
    titleRef.current?.focus();
  };
  const resetForm = () => {
    setTitle('');
    setText('');
    setKind(c.kinds[0].key);
    setVisibility(DEFAULT_VISIBILITY);
    setRights(false);
    setErrors({});
    setEditId(null);
  };
  /** Loads an entry into the form. The rights confirmation is asked again on every save. */
  const startEdit = (row: Row) => {
    setTitle(row.title);
    setKind(row.kind);
    setText(row.text);
    setVisibility(row.visibility);
    setRights(false);
    setErrors({});
    setNotice('');
    setEditId(row.id);
    requestAnimationFrame(() => titleRef.current?.focus());
  };

  const setRowVisibility = (row: Row, next: Visibility) => {
    change((current) =>
      mode === 'portfolio'
        ? {
            ...current,
            portfolio: current.portfolio.map((item) =>
              item.id === row.id ? { ...item, visibility: next } : item,
            ),
          }
        : {
            ...current,
            works: current.works.map((work) =>
              work.id === row.id ? { ...work, visibility: next as WorkVisibility } : work,
            ),
          },
    );
    setNotice(`${row.title} is now ${visibilityLabel(next)}.`);
  };
  const remove = (row: Row) => {
    change((current) =>
      mode === 'portfolio'
        ? { ...current, portfolio: current.portfolio.filter((item) => item.id !== row.id) }
        : { ...current, works: current.works.filter((work) => work.id !== row.id) },
    );
    if (editId === row.id) resetForm();
    setNotice(`${row.title} removed.`);
  };
  const errorKeys = Object.keys(errors);
  const editingRow = rows.find((row) => row.id === editId);
  const chosenLevel = visibilityLevels.find((level) => level.key === visibility)!;

  return (
    <>
      <p className="muted">{c.intro}</p>
      {mode === 'works' ? (
        <p className="banner" role="note">
          Your work stays yours. Listing it here does not transfer copyright or any other right to
          the platform or to anyone you later share it with.
        </p>
      ) : null}
      <p role="status" className="muted small">
        {notice}
      </p>

      <section className="card stack stack--tight" aria-labelledby={`${mode}-list-h`}>
        <h2 id={`${mode}-list-h`}>{c.listTitle}</h2>
        {rows.length === 0 ? (
          <p className="muted">{c.empty}</p>
        ) : (
          <ul className="entries">
            {rows.map((row) => (
              <li key={row.id}>
                <div>
                  <strong>{row.title}</strong>
                  <p className="muted small">
                    {c.kindLabel(row.kind)}
                    {row.text ? ` · ${row.text}` : ''}
                  </p>
                </div>
                <div className="actions">
                  <label className="field">
                    <span className="visually-hidden">Who can see {row.title}</span>
                    <select
                      className="input"
                      value={row.visibility}
                      onChange={(event) => setRowVisibility(row, event.target.value as Visibility)}
                    >
                      {c.levels.map((level) => (
                        <option key={level.key} value={level.key}>
                          {level.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="button button--secondary"
                    aria-label={`Edit ${row.title}`}
                    aria-pressed={editId === row.id}
                    onClick={() => startEdit(row)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="button button--secondary"
                    aria-label={`Remove ${row.title}`}
                    onClick={() => remove(row)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {rows.length >= c.limit && !editingRow ? (
        <p className="card muted">
          You have reached the limit of {c.limit}. Remove one to add another.
        </p>
      ) : (
        <form className="card stack" noValidate onSubmit={submit} aria-labelledby={`${mode}-add-h`}>
          <h2 id={`${mode}-add-h`}>{editingRow ? `Edit ${editingRow.title}` : c.addTitle}</h2>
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
                    <a href={`#${fieldIds[key]}`}>{errors[key]}</a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <Field id={fieldIds.title!} label="Title" error={errors.title}>
            {(control) => (
              <input
                {...control}
                ref={titleRef}
                className="input"
                value={title}
                maxLength={STUDIO_LIMITS.itemTitle}
                onChange={(event) => setTitle(event.target.value)}
              />
            )}
          </Field>
          <Field id={`${mode}-kind`} label="Type">
            {(control) => (
              <select
                {...control}
                className="input"
                value={kind}
                onChange={(event) => setKind(event.target.value)}
              >
                {c.kinds.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field
            id={fieldIds[textField]!}
            label={c.textLabel}
            help={c.textHelp}
            error={errors[textField]}
          >
            {(control) => (
              <textarea
                {...control}
                className="input"
                rows={3}
                value={text}
                maxLength={c.textMax}
                onChange={(event) => setText(event.target.value)}
              />
            )}
          </Field>
          <Field id={`${mode}-visibility`} label="Who can see it" help={chosenLevel.description}>
            {(control) => (
              <select
                {...control}
                className="input"
                value={visibility}
                onChange={(event) => setVisibility(event.target.value as Visibility)}
              >
                {c.levels.map((level) => (
                  <option key={level.key} value={level.key}>
                    {level.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <div>
            <label className="check">
              <input
                id={fieldIds.rights}
                type="checkbox"
                checked={rights}
                aria-invalid={errors.rights ? true : undefined}
                aria-describedby={errors.rights ? `${fieldIds.rights}-error` : undefined}
                onChange={(event) => setRights(event.target.checked)}
              />
              <span>{c.rights}</span>
            </label>
            {errors.rights ? (
              <p className="field-error" id={`${fieldIds.rights}-error`}>
                {errors.rights}
              </p>
            ) : null}
          </div>
          <div className="actions">
            <button type="submit" className="button">
              {editingRow ? 'Save changes' : `Add ${c.noun}`}
            </button>
            {editingRow ? (
              <button type="button" className="button button--secondary" onClick={resetForm}>
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      )}
    </>
  );
}
