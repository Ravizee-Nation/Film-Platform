import type { OpportunityDetail } from './opportunities';

/**
 * An application being prepared. Pure rules shared by web and mobile, and later by
 * the API when applications can be submitted (the server re-validates; these rules
 * are for guidance, never for security).
 */
export const APPLICATION_NOTE_MAX = 600;

export interface ApplicationDraft {
  opportunityId: string;
  /** Material key → the applicant has this ready to attach. */
  materialsReady: Record<string, boolean>;
  /** Question key → answer. Yes/no answers are "yes" or "no". */
  answers: Record<string, string>;
  /** Optional note to the reviewer. */
  note: string;
  /** The applicant has read how their work will be used and confirms it is theirs to submit. */
  rightsConfirmed: boolean;
}

export function emptyDraft(opportunityId: string): ApplicationDraft {
  return { opportunityId, materialsReady: {}, answers: {}, note: '', rightsConfirmed: false };
}

/** True once the applicant has entered anything. */
export function draftHasContent(draft: ApplicationDraft): boolean {
  return (
    draft.note.trim() !== '' ||
    draft.rightsConfirmed ||
    Object.values(draft.materialsReady).some(Boolean) ||
    Object.values(draft.answers).some((answer) => answer.trim() !== '')
  );
}

/** Applications that include the applicant's own creative work need the rights confirmation. */
export function needsRightsConfirmation(
  opportunity: Pick<OpportunityDetail, 'materials'>,
): boolean {
  return opportunity.materials.some((material) => material.originalWork);
}

export const RIGHTS_FIELD = 'rights';
export const NOTE_FIELD = 'note';
export const materialField = (key: string) => `material:${key}`;
export const questionField = (key: string) => `question:${key}`;

export interface DraftCheck {
  complete: boolean;
  /** Field id → message. Field ids come from the helpers above. */
  errors: Record<string, string>;
  /** Required items done, out of required items in total. */
  done: number;
  total: number;
}

type Checkable = Pick<OpportunityDetail, 'materials' | 'questions'>;

export function checkDraft(opportunity: Checkable, draft: ApplicationDraft): DraftCheck {
  const errors: Record<string, string> = {};
  let total = 0;
  let done = 0;

  for (const material of opportunity.materials) {
    if (!material.required) continue;
    total += 1;
    if (draft.materialsReady[material.key]) done += 1;
    else errors[materialField(material.key)] = `${material.label} is required.`;
  }

  for (const question of opportunity.questions) {
    const answer = (draft.answers[question.key] ?? '').trim();
    if (question.required) total += 1;
    if (answer === '') {
      if (question.required) {
        errors[questionField(question.key)] =
          question.type === 'yes_no' ? 'Choose yes or no.' : 'Answer this question.';
      }
      continue;
    }
    if (question.type === 'yes_no' && answer !== 'yes' && answer !== 'no') {
      errors[questionField(question.key)] = 'Choose yes or no.';
    } else if (answer.length > question.maxLength) {
      errors[questionField(question.key)] =
        `Shorten this answer to ${question.maxLength} characters (it has ${answer.length}).`;
    } else if (question.required) {
      done += 1;
    }
  }

  if (draft.note.trim().length > APPLICATION_NOTE_MAX) {
    errors[NOTE_FIELD] = `Shorten your note to ${APPLICATION_NOTE_MAX} characters.`;
  }

  if (needsRightsConfirmation(opportunity)) {
    total += 1;
    if (draft.rightsConfirmed) done += 1;
    else errors[RIGHTS_FIELD] = 'Confirm that this work is yours to submit.';
  }

  return { complete: Object.keys(errors).length === 0, errors, done, total };
}

/**
 * Reads a stored draft defensively: storage can hold anything (an older shape, a
 * hand-edited value). Unknown keys are dropped; a draft for another listing is ignored.
 */
export function parseStoredDraft(value: unknown, opportunity: Checkable & { id: string }) {
  const draft = emptyDraft(opportunity.id);
  if (typeof value !== 'object' || value === null) return draft;
  const stored = value as Record<string, unknown>;
  if (stored.opportunityId !== opportunity.id) return draft;
  const record = (input: unknown): Record<string, unknown> =>
    typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const ready = record(stored.materialsReady);
  for (const material of opportunity.materials) {
    if (ready[material.key] === true) draft.materialsReady[material.key] = true;
  }
  const answers = record(stored.answers);
  for (const question of opportunity.questions) {
    const answer = answers[question.key];
    if (typeof answer === 'string') draft.answers[question.key] = answer.slice(0, 4000);
  }
  if (typeof stored.note === 'string') draft.note = stored.note.slice(0, 4000);
  draft.rightsConfirmed = stored.rightsConfirmed === true;
  return draft;
}
