import {
  compensationSchema,
  materialKinds,
  opportunityKindSchema,
  workModeSchema,
  type Compensation,
  type MaterialKind,
  type OpportunityKind,
  type WorkMode,
} from './opportunities';
import { UNVERIFIED_PUBLISHABLE_KINDS } from './workspace';

/**
 * A listing being written by an organization. Pure rules shared by the editor
 * and, later, by the API (which re-validates; these rules guide, they do not
 * secure). Nothing here publishes: the agency approves every listing.
 */
export const LISTING_LIMITS = {
  title: 100,
  summary: 240,
  description: 3000,
  location: 60,
  dates: 160,
  compensationNote: 120,
} as const;

export const materialKindLabels: Record<MaterialKind, string> = {
  headshot: 'Headshot',
  showreel: 'Showreel',
  self_tape: 'Self-tape',
  audio: 'Audio sample',
  resume: 'CV or résumé',
  script: 'Script or screenplay',
  pitch_deck: 'Pitch deck',
  portfolio: 'Portfolio',
};

/** Materials that are the applicant's own original creative work. */
export const ORIGINAL_WORK_KINDS: readonly MaterialKind[] = [
  'showreel',
  'self_tape',
  'audio',
  'script',
  'pitch_deck',
  'portfolio',
];

/**
 * The terms every listing carries for work people send. They are fixed, not
 * written by the organization. Placeholder wording pending legal review.
 */
export const SUBMISSION_TERMS = [
  'You will use what applicants send only to assess them for this listing.',
  'Sending work gives you no ownership of it and no licence to use, adapt or share it.',
  'Only people holding a seat in your organization may see it.',
  'If an applicant withdraws, you lose access to what they sent.',
] as const;

export interface ListingDraft {
  organizationId: string;
  title: string;
  kind: OpportunityKind | '';
  summary: string;
  description: string;
  location: string;
  workMode: WorkMode | '';
  compensation: Compensation | '';
  compensationNote: string;
  /** When the work or event happens, in the organization's words. */
  dates: string;
  /** Last day to apply (YYYY-MM-DD), or empty for no closing date. */
  deadline: string;
  /** What applicants are asked to send. */
  materials: MaterialKind[];
  /** The organization accepts the submission terms. */
  termsAccepted: boolean;
}

export function emptyListingDraft(organizationId: string): ListingDraft {
  return {
    organizationId,
    title: '',
    kind: '',
    summary: '',
    description: '',
    location: '',
    workMode: '',
    compensation: '',
    compensationNote: '',
    dates: '',
    deadline: '',
    materials: [],
    termsAccepted: false,
  };
}

export function listingDraftHasContent(draft: ListingDraft): boolean {
  const { organizationId: _organizationId, materials, termsAccepted, ...text } = draft;
  return termsAccepted || materials.length > 0 || Object.values(text).some((v) => v.trim() !== '');
}

export type ListingField = Exclude<keyof ListingDraft, 'organizationId'>;
export const listingFieldLabels: Record<ListingField, string> = {
  title: 'Title',
  kind: 'Type of listing',
  summary: 'Summary',
  description: 'Description',
  location: 'Location',
  workMode: 'How the work is done',
  compensation: 'Pay',
  compensationNote: 'Pay details',
  dates: 'Dates',
  deadline: 'Closing date',
  materials: 'What applicants send',
  termsAccepted: 'Submission terms',
};

export interface ListingCheck {
  complete: boolean;
  errors: Partial<Record<ListingField, string>>;
  /**
   * Whether a complete draft could go to the agency, and why not. Separate from
   * the errors: an unverified organization can still write the draft.
   */
  approval: { allowed: boolean; note: string };
}

const isDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`));

export function checkListingDraft(
  draft: ListingDraft,
  context: { verified: boolean; now: Date },
): ListingCheck {
  const errors: ListingCheck['errors'] = {};
  const required = (field: 'title' | 'summary' | 'description' | 'location' | 'dates') => {
    const value = draft[field].trim();
    if (value === '') errors[field] = `Enter the ${listingFieldLabels[field].toLowerCase()}.`;
    else if (value.length > LISTING_LIMITS[field]) {
      errors[field] =
        `Shorten this to ${LISTING_LIMITS[field]} characters (it has ${value.length}).`;
    }
  };
  required('title');
  if (draft.kind === '') errors.kind = 'Choose the type of listing.';
  required('summary');
  required('description');
  required('location');
  if (draft.workMode === '') errors.workMode = 'Choose how the work is done.';
  required('dates');

  if (draft.compensation === '') {
    errors.compensation = 'Say whether this is paid.';
  } else if (
    (draft.compensation === 'unpaid' || draft.compensation === 'expenses') &&
    draft.compensationNote.trim() === ''
  ) {
    // People must be able to see what they are being asked to give their time for.
    errors.compensationNote = 'Say what is offered instead of pay, and why the work is unpaid.';
  }
  if (draft.compensationNote.trim().length > LISTING_LIMITS.compensationNote) {
    errors.compensationNote = `Shorten this to ${LISTING_LIMITS.compensationNote} characters.`;
  }

  if (draft.deadline !== '') {
    const today = context.now.toISOString().slice(0, 10);
    if (!isDate(draft.deadline)) errors.deadline = 'Enter a real date.';
    else if (draft.deadline < today) errors.deadline = 'Choose a closing date that has not passed.';
  }

  if (!draft.termsAccepted) {
    errors.termsAccepted = 'Accept the terms for what applicants send.';
  }

  const kindAllowed =
    context.verified || (draft.kind !== '' && UNVERIFIED_PUBLISHABLE_KINDS.includes(draft.kind));
  return {
    complete: Object.keys(errors).length === 0,
    errors,
    approval: kindAllowed
      ? { allowed: true, note: 'The agency reviews every listing before it is published.' }
      : {
          allowed: false,
          note: 'Until the organization is verified it can only ask for collaborators. This draft can be written now and sent once verification is complete.',
        },
  };
}

/** Whether any requested material is the applicant's own creative work. */
export function asksForOriginalWork(draft: Pick<ListingDraft, 'materials'>): boolean {
  return draft.materials.some((kind) => ORIGINAL_WORK_KINDS.includes(kind));
}

/**
 * Reads a stored draft defensively: storage can hold anything. Unknown values
 * are dropped, and a draft for another organization is ignored.
 */
export function parseStoredListingDraft(value: unknown, organizationId: string): ListingDraft {
  const draft = emptyListingDraft(organizationId);
  if (typeof value !== 'object' || value === null) return draft;
  const stored = value as Record<string, unknown>;
  if (stored.organizationId !== organizationId) return draft;
  const text = (key: keyof typeof LISTING_LIMITS) =>
    typeof stored[key] === 'string' ? stored[key].slice(0, LISTING_LIMITS[key] * 2) : '';
  draft.title = text('title');
  draft.summary = text('summary');
  draft.description = text('description');
  draft.location = text('location');
  draft.dates = text('dates');
  draft.compensationNote = text('compensationNote');
  const kind = opportunityKindSchema.safeParse(stored.kind);
  if (kind.success) draft.kind = kind.data;
  const workMode = workModeSchema.safeParse(stored.workMode);
  if (workMode.success) draft.workMode = workMode.data;
  const compensation = compensationSchema.safeParse(stored.compensation);
  if (compensation.success) draft.compensation = compensation.data;
  if (typeof stored.deadline === 'string' && isDate(stored.deadline)) {
    draft.deadline = stored.deadline;
  }
  if (Array.isArray(stored.materials)) {
    draft.materials = materialKinds.filter((kind) =>
      (stored.materials as unknown[]).includes(kind),
    );
  }
  draft.termsAccepted = stored.termsAccepted === true;
  return draft;
}
