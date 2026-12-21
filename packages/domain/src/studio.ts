import { z } from 'zod';
import {
  availabilitySchema,
  disciplineKeySchema,
  experienceSchema,
  type DisciplineKey,
  type PersonProfile,
} from './directory';

/**
 * Creator Studio: a member's own professional workspace. Pure rules shared by web
 * and mobile, and later by the API when members have accounts (the server
 * re-validates and enforces visibility; these rules are for guidance, never for
 * security).
 */

export const visibilityLevels = [
  { key: 'private', label: 'Only me', description: 'Nobody else can see this.' },
  {
    key: 'on_request',
    label: 'On request',
    description: 'Others see that it exists and can ask to view it. You decide each request.',
  },
  { key: 'members', label: 'Members', description: 'Signed-in members can see this.' },
  { key: 'public', label: 'Public', description: 'Anyone who opens your profile can see this.' },
] as const;
export type Visibility = (typeof visibilityLevels)[number]['key'];
export const visibilitySchema = z.enum(['private', 'on_request', 'members', 'public']);
/** Everything a member adds starts private until they choose otherwise. */
export const DEFAULT_VISIBILITY: Visibility = 'private';
export function visibilityLabel(key: Visibility): string {
  return visibilityLevels.find((level) => level.key === key)!.label;
}

/** Original written and creative works can never be made fully public from here. */
export const workVisibilityLevels = visibilityLevels.filter((level) => level.key !== 'public');
export const workVisibilitySchema = z.enum(['private', 'on_request', 'members']);
export type WorkVisibility = z.infer<typeof workVisibilitySchema>;

export const portfolioKinds = [
  { key: 'image', label: 'Headshot or image' },
  { key: 'video', label: 'Reel or video' },
  { key: 'audio', label: 'Music or audio' },
  { key: 'document', label: 'Document' },
] as const;
export type PortfolioKind = (typeof portfolioKinds)[number]['key'];
export const portfolioKindSchema = z.enum(['image', 'video', 'audio', 'document']);
export function portfolioKindLabel(key: PortfolioKind): string {
  return portfolioKinds.find((kind) => kind.key === key)!.label;
}

export const workKinds = [
  { key: 'screenplay', label: 'Screenplay' },
  { key: 'script', label: 'Script' },
  { key: 'treatment', label: 'Treatment' },
  { key: 'pitch_deck', label: 'Pitch deck' },
  { key: 'music', label: 'Music' },
  { key: 'artwork', label: 'Artwork' },
  { key: 'other', label: 'Other work' },
] as const;
export type WorkKind = (typeof workKinds)[number]['key'];
export const workKindSchema = z.enum([
  'screenplay',
  'script',
  'treatment',
  'pitch_deck',
  'music',
  'artwork',
  'other',
]);
export function workKindLabel(key: WorkKind): string {
  return workKinds.find((kind) => kind.key === key)!.label;
}

export const STUDIO_LIMITS = {
  name: 80,
  headline: 80,
  location: 60,
  about: 600,
  disciplines: 6,
  skills: 8,
  skill: 40,
  languages: 8,
  language: 30,
  credits: 30,
  creditTitle: 100,
  creditRole: 60,
  creditFormat: 40,
  portfolio: 24,
  works: 20,
  itemTitle: 80,
  itemDescription: 200,
  logline: 300,
  yearMin: 1900,
} as const;

export const studioCreditSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(STUDIO_LIMITS.creditTitle),
  role: z.string().min(1).max(STUDIO_LIMITS.creditRole),
  year: z.number().int().min(STUDIO_LIMITS.yearMin).max(2100),
  format: z.string().max(STUDIO_LIMITS.creditFormat),
});
export type StudioCredit = z.infer<typeof studioCreditSchema>;

export const studioPortfolioItemSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(STUDIO_LIMITS.itemTitle),
  kind: portfolioKindSchema,
  /** What the item shows, in words. Read out by screen readers. */
  description: z.string().min(1).max(STUDIO_LIMITS.itemDescription),
  visibility: visibilitySchema,
});
export type StudioPortfolioItem = z.infer<typeof studioPortfolioItemSchema>;

export const studioWorkSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(STUDIO_LIMITS.itemTitle),
  kind: workKindSchema,
  logline: z.string().max(STUDIO_LIMITS.logline),
  visibility: workVisibilitySchema,
});
export type StudioWork = z.infer<typeof studioWorkSchema>;

export const studioDraftSchema = z
  .object({
    version: z.literal(1),
    name: z.string().max(STUDIO_LIMITS.name),
    headline: z.string().max(STUDIO_LIMITS.headline),
    /** City level only; never a precise address. */
    location: z.string().max(STUDIO_LIMITS.location),
    about: z.string().max(STUDIO_LIMITS.about),
    availability: availabilitySchema,
    experience: experienceSchema,
    /** Every discipline the member works in. One of them is primary. */
    disciplines: z.array(disciplineKeySchema).max(STUDIO_LIMITS.disciplines),
    primaryDiscipline: disciplineKeySchema.nullable(),
    skills: z.array(z.string().min(1).max(STUDIO_LIMITS.skill)).max(STUDIO_LIMITS.skills),
    languages: z.array(z.string().min(1).max(STUDIO_LIMITS.language)).max(STUDIO_LIMITS.languages),
    credits: z.array(studioCreditSchema).max(STUDIO_LIMITS.credits),
    portfolio: z.array(studioPortfolioItemSchema).max(STUDIO_LIMITS.portfolio),
    works: z.array(studioWorkSchema).max(STUDIO_LIMITS.works),
    /** True when this is the fictional sample, so screens can say so. */
    sample: z.boolean(),
  })
  .meta({ id: 'StudioDraft' });
export type StudioDraft = z.infer<typeof studioDraftSchema>;

export function emptyStudio(): StudioDraft {
  return {
    version: 1,
    name: '',
    headline: '',
    location: '',
    about: '',
    availability: 'available',
    experience: 'emerging',
    disciplines: [],
    primaryDiscipline: null,
    skills: [],
    languages: [],
    credits: [],
    portfolio: [],
    works: [],
    sample: false,
  };
}

/** True once the member has entered anything. */
export function studioHasContent(draft: StudioDraft): boolean {
  return (
    [draft.name, draft.headline, draft.location, draft.about].some((text) => text.trim() !== '') ||
    draft.disciplines.length > 0 ||
    draft.skills.length > 0 ||
    draft.languages.length > 0 ||
    draft.credits.length > 0 ||
    draft.portfolio.length > 0 ||
    draft.works.length > 0
  );
}

/**
 * Adds or removes a discipline. The first one chosen becomes primary; removing the
 * primary promotes the next. Adding beyond the limit changes nothing.
 */
export function toggleDiscipline(draft: StudioDraft, key: DisciplineKey): StudioDraft {
  if (draft.disciplines.includes(key)) {
    const disciplines = draft.disciplines.filter((existing) => existing !== key);
    const primaryDiscipline =
      draft.primaryDiscipline === key ? (disciplines[0] ?? null) : draft.primaryDiscipline;
    return { ...draft, disciplines, primaryDiscipline };
  }
  if (draft.disciplines.length >= STUDIO_LIMITS.disciplines) return draft;
  return {
    ...draft,
    disciplines: [...draft.disciplines, key],
    primaryDiscipline: draft.primaryDiscipline ?? key,
  };
}

export function setPrimaryDiscipline(draft: StudioDraft, key: DisciplineKey): StudioDraft {
  return draft.disciplines.includes(key) ? { ...draft, primaryDiscipline: key } : draft;
}

export type ListResult = { ok: true; list: string[] } | { ok: false; error: string };

/** Adds a skill or language: trimmed, no duplicates (ignoring case), within limits. */
export function addToList(
  list: string[],
  value: string,
  limits: { max: number; maxLength: number; noun: string },
): ListResult {
  const entry = value.trim().replace(/\s+/g, ' ');
  if (entry === '') return { ok: false, error: `Type a ${limits.noun} first.` };
  if (entry.length > limits.maxLength) {
    return { ok: false, error: `Keep each ${limits.noun} to ${limits.maxLength} characters.` };
  }
  if (list.some((existing) => existing.toLowerCase() === entry.toLowerCase())) {
    return { ok: false, error: `"${entry}" is already on your list.` };
  }
  if (list.length >= limits.max) {
    return { ok: false, error: `You can list up to ${limits.max}. Remove one to add another.` };
  }
  return { ok: true, list: [...list, entry] };
}
export const skillLimits = {
  max: STUDIO_LIMITS.skills,
  maxLength: STUDIO_LIMITS.skill,
  noun: 'skill',
};
export const languageLimits = {
  max: STUDIO_LIMITS.languages,
  maxLength: STUDIO_LIMITS.language,
  noun: 'language',
};

/** The next id for a new entry in a list, e.g. "credit-3". Stable and collision-free. */
export function nextEntryId(entries: { id: string }[], prefix: string): string {
  const highest = entries.reduce((max, entry) => {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(entry.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix}-${highest + 1}`;
}

export type EntryResult<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> };

const clean = (text: string) => text.trim().replace(/\s+/g, ' ');
function requiredText(
  errors: Record<string, string>,
  field: string,
  value: string,
  max: number,
  missing: string,
): string {
  const text = clean(value);
  if (text === '') errors[field] = missing;
  else if (text.length > max) errors[field] = `Keep this to ${max} characters.`;
  return text;
}

export interface CreditInput {
  title: string;
  role: string;
  year: string;
  format: string;
}
/** Credits can be up to two years ahead, for work that is announced but not yet released. */
export function checkCredit(
  input: CreditInput,
  currentYear: number,
): EntryResult<Omit<StudioCredit, 'id'>> {
  const errors: Record<string, string> = {};
  const title = requiredText(
    errors,
    'title',
    input.title,
    STUDIO_LIMITS.creditTitle,
    'Add the title of the production.',
  );
  const role = requiredText(
    errors,
    'role',
    input.role,
    STUDIO_LIMITS.creditRole,
    'Add your role on it.',
  );
  const format = clean(input.format);
  if (format.length > STUDIO_LIMITS.creditFormat) {
    errors.format = `Keep this to ${STUDIO_LIMITS.creditFormat} characters.`;
  }
  const year = input.year.trim();
  const latest = currentYear + 2;
  if (!/^\d{4}$/.test(year)) errors.year = 'Enter a four-digit year, like 2026.';
  else if (Number(year) < STUDIO_LIMITS.yearMin || Number(year) > latest) {
    errors.year = `Enter a year between ${STUDIO_LIMITS.yearMin} and ${latest}.`;
  }
  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value: { title, role, year: Number(year), format } };
}

export interface PortfolioInput {
  title: string;
  kind: PortfolioKind;
  description: string;
  visibility: Visibility;
  /** The member confirms the item is theirs to show. */
  rightsConfirmed: boolean;
}
export function checkPortfolioItem(input: PortfolioInput): EntryResult<PortfolioInput> {
  const errors: Record<string, string> = {};
  const title = requiredText(
    errors,
    'title',
    input.title,
    STUDIO_LIMITS.itemTitle,
    'Give this item a title.',
  );
  const description = requiredText(
    errors,
    'description',
    input.description,
    STUDIO_LIMITS.itemDescription,
    'Describe what it shows. Screen readers read this out.',
  );
  if (!input.rightsConfirmed) errors.rights = 'Confirm that this is yours to show.';
  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value: { ...input, title, description } };
}

export interface WorkInput {
  title: string;
  kind: WorkKind;
  logline: string;
  visibility: WorkVisibility;
  /** The member confirms they wrote or made the work, or hold the right to share it. */
  rightsConfirmed: boolean;
}
export function checkWork(input: WorkInput): EntryResult<WorkInput> {
  const errors: Record<string, string> = {};
  const title = requiredText(
    errors,
    'title',
    input.title,
    STUDIO_LIMITS.itemTitle,
    'Give this work a title.',
  );
  const logline = clean(input.logline);
  if (logline.length > STUDIO_LIMITS.logline) {
    errors.logline = `Keep this to ${STUDIO_LIMITS.logline} characters.`;
  }
  if (!input.rightsConfirmed) errors.rights = 'Confirm that this work is yours to share.';
  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value: { ...input, title, logline } };
}

export const studioSections = ['profile', 'credits', 'portfolio', 'works'] as const;
export type StudioSectionKey = (typeof studioSections)[number];

export interface StudioStep {
  key: string;
  /** The editor this step is completed in. */
  section: StudioSectionKey;
  label: string;
  done: boolean;
  /** Needed before the profile can be shown to anyone. */
  required: boolean;
}

export interface StudioCheck {
  steps: StudioStep[];
  done: number;
  total: number;
  /** Whole-number percentage of steps done. */
  percent: number;
  /** The required steps are done, so a public profile can be shown. */
  ready: boolean;
  /** Field id → message, for the profile editor. */
  errors: Record<string, string>;
}

export const ABOUT_MIN = 40;
export const SKILLS_MIN = 3;

export function checkStudio(draft: StudioDraft): StudioCheck {
  const errors: Record<string, string> = {};
  if (draft.name.trim() === '') errors.name = 'Add the name you work under.';
  if (draft.disciplines.length === 0) errors.disciplines = 'Choose at least one discipline.';
  const steps: StudioStep[] = [
    {
      key: 'name',
      section: 'profile',
      label: 'Add the name you work under',
      done: draft.name.trim() !== '',
      required: true,
    },
    {
      key: 'disciplines',
      section: 'profile',
      label: 'Choose your disciplines',
      done: draft.disciplines.length > 0 && draft.primaryDiscipline !== null,
      required: true,
    },
    {
      key: 'headline',
      section: 'profile',
      label: 'Add a headline and your city',
      done: draft.headline.trim() !== '' && draft.location.trim() !== '',
      required: false,
    },
    {
      key: 'about',
      section: 'profile',
      label: `Write an About section (${ABOUT_MIN} characters or more)`,
      done: draft.about.trim().length >= ABOUT_MIN,
      required: false,
    },
    {
      key: 'skills',
      section: 'profile',
      label: `List at least ${SKILLS_MIN} skills`,
      done: draft.skills.length >= SKILLS_MIN,
      required: false,
    },
    {
      key: 'credits',
      section: 'credits',
      label: 'Add a credit',
      done: draft.credits.length > 0,
      required: false,
    },
    {
      key: 'portfolio',
      section: 'portfolio',
      label: 'Add a portfolio item',
      done: draft.portfolio.length > 0,
      required: false,
    },
  ];
  const done = steps.filter((step) => step.done).length;
  return {
    steps,
    done,
    total: steps.length,
    percent: Math.round((done / steps.length) * 100),
    ready: steps.every((step) => !step.required || step.done),
    errors,
  };
}

/** How many portfolio items and works sit at each visibility level. */
export function visibilityCounts(draft: StudioDraft): Record<Visibility, number> {
  const counts: Record<Visibility, number> = { private: 0, on_request: 0, members: 0, public: 0 };
  for (const item of draft.portfolio) counts[item.visibility] += 1;
  for (const work of draft.works) counts[work.visibility] += 1;
  return counts;
}

/**
 * The profile exactly as a visitor would receive it. Only public portfolio items are
 * included; members-only and on-request items are counted, private ones are not
 * mentioned at all, and written works never appear. Returns null until the required
 * steps are done.
 */
export function publicProfileOf(draft: StudioDraft, id = 'me'): PersonProfile | null {
  if (!checkStudio(draft).ready || draft.primaryDiscipline === null) return null;
  const visible = draft.portfolio.filter((item) => item.visibility === 'public');
  const restricted = draft.portfolio.filter(
    (item) => item.visibility === 'members' || item.visibility === 'on_request',
  ).length;
  return {
    id,
    name: draft.name.trim(),
    headline: draft.headline.trim(),
    primaryDiscipline: draft.primaryDiscipline,
    disciplines: [
      draft.primaryDiscipline,
      ...draft.disciplines.filter((key) => key !== draft.primaryDiscipline),
    ],
    location: draft.location.trim(),
    availability: draft.availability,
    experience: draft.experience,
    verified: false,
    skills: draft.skills,
    creditsCount: draft.credits.length,
    portfolioCount: visible.length + restricted,
    synthetic: draft.sample,
    about: draft.about.trim(),
    languages: draft.languages,
    credits: [...draft.credits]
      .sort((a, b) => b.year - a.year)
      .map(({ title, role, year, format }) => ({ title, role, year, format })),
    portfolio: visible.map((item) => ({
      id: item.id,
      title: item.title,
      kind: item.kind,
      alt: item.description,
    })),
    restrictedPortfolioCount: restricted,
  };
}

/**
 * Reads a stored draft defensively: storage can hold anything (an older shape, a
 * hand-edited value). Anything that does not match exactly is discarded, and the
 * discipline rules are re-applied.
 */
export function parseStoredStudio(value: unknown): StudioDraft {
  const parsed = studioDraftSchema.safeParse(value);
  if (!parsed.success) return emptyStudio();
  const draft = parsed.data;
  const disciplines = [...new Set(draft.disciplines)];
  const primaryDiscipline =
    draft.primaryDiscipline !== null && disciplines.includes(draft.primaryDiscipline)
      ? draft.primaryDiscipline
      : (disciplines[0] ?? null);
  return { ...draft, disciplines, primaryDiscipline };
}
