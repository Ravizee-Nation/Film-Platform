'use client';

import {
  disciplineGroups,
  disciplineLabel,
  disciplines,
  setPrimaryDiscipline,
  STUDIO_LIMITS,
  toggleDiscipline,
  type StudioDraft,
} from '@film/domain';
import type { StudioState } from './useStudio';

/**
 * Choose every discipline you work in, then which one is primary. Used by the
 * studio's profile editor and by onboarding, so both follow the same rules.
 */
export function DisciplinePicker({
  draft,
  change,
  onNotice = () => {},
  invalid = false,
}: {
  draft: StudioDraft;
  change: StudioState['change'];
  onNotice?: (message: string) => void;
  /** Marks the groups as needing an answer. */
  invalid?: boolean;
}) {
  const atLimit = draft.disciplines.length >= STUDIO_LIMITS.disciplines;
  return (
    <div className="stack" id="disciplines" tabIndex={-1} data-invalid={invalid || undefined}>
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
                        onNotice('');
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
                    onNotice(`${disciplineLabel(key)} is now your primary discipline.`);
                  }}
                />
                <span>{disciplineLabel(key)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
    </div>
  );
}
