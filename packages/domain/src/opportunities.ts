import { z } from 'zod';
import { disciplineGroupKeySchema, disciplineGroups, disciplineKeySchema } from './directory';

/**
 * Opportunities contract: casting calls, auditions, gigs, production jobs,
 * collaborations, calls for original work, programmes and events. Shared by the
 * API, web and mobile so kinds, filters, deadline rules and the application form
 * exist once.
 */

export const opportunityCategories = [
  { key: 'all', label: 'All' },
  { key: 'casting', label: 'Casting' },
  { key: 'jobs', label: 'Jobs and gigs' },
  { key: 'collaborations', label: 'Collaborations' },
  { key: 'submissions', label: 'Calls for work' },
  { key: 'programmes', label: 'Programmes' },
  { key: 'events', label: 'Events' },
] as const;
export type OpportunityCategoryKey = (typeof opportunityCategories)[number]['key'];
export const opportunityCategoryKeySchema = z.enum(
  opportunityCategories.map((category) => category.key) as [
    OpportunityCategoryKey,
    ...OpportunityCategoryKey[],
  ],
);

export const opportunityKinds = [
  { key: 'casting_call', label: 'Casting call', category: 'casting' },
  { key: 'audition', label: 'Open audition', category: 'casting' },
  { key: 'gig', label: 'Gig', category: 'jobs' },
  { key: 'crew_job', label: 'Production job', category: 'jobs' },
  { key: 'collaboration', label: 'Collaboration', category: 'collaborations' },
  { key: 'studio_request', label: 'Studio request', category: 'submissions' },
  { key: 'competition', label: 'Competition', category: 'submissions' },
  { key: 'programme', label: 'Programme', category: 'programmes' },
  { key: 'event', label: 'Event', category: 'events' },
] as const satisfies readonly {
  key: string;
  label: string;
  category: Exclude<OpportunityCategoryKey, 'all'>;
}[];
export type OpportunityKind = (typeof opportunityKinds)[number]['key'];
export const opportunityKindSchema = z.enum(
  opportunityKinds.map((kind) => kind.key) as [OpportunityKind, ...OpportunityKind[]],
);
const kindByKey = new Map<string, (typeof opportunityKinds)[number]>(
  opportunityKinds.map((kind) => [kind.key, kind]),
);
export function opportunityKindLabel(key: string): string {
  return kindByKey.get(key)?.label ?? key;
}
export function opportunityCategoryOf(key: string): OpportunityCategoryKey | undefined {
  return kindByKey.get(key)?.category;
}

export const compensationSchema = z.enum(['paid', 'expenses', 'unpaid', 'prize', 'free']);
export type Compensation = z.infer<typeof compensationSchema>;
export const compensationLabels: Record<Compensation, string> = {
  paid: 'Paid',
  expenses: 'Expenses only',
  unpaid: 'Unpaid',
  prize: 'Prize',
  free: 'Free to take part',
};

export const workModeSchema = z.enum(['on_site', 'remote', 'hybrid']);
export type WorkMode = z.infer<typeof workModeSchema>;
export const workModeLabels: Record<WorkMode, string> = {
  on_site: 'In person',
  remote: 'Remote',
  hybrid: 'Hybrid',
};

/** open: accepting applications. closing_soon: seven days or fewer left. closed: deadline passed. */
export const opportunityStatusSchema = z.enum(['open', 'closing_soon', 'closed']);
export type OpportunityStatus = z.infer<typeof opportunityStatusSchema>;
export const CLOSING_SOON_DAYS = 7;

const DAY_MS = 86_400_000;
const dayNumber = (isoDate: string) => Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / DAY_MS);

/** Whole days until the deadline; 0 on the last day, negative once it has passed. */
export function daysUntil(deadline: string, now: Date): number {
  return dayNumber(deadline) - Math.floor(now.getTime() / DAY_MS);
}

/** A listing stays open through the whole of its deadline day (UTC). */
export function opportunityStatus(deadline: string | undefined, now: Date): OpportunityStatus {
  if (!deadline) return 'open';
  const days = daysUntil(deadline, now);
  if (days < 0) return 'closed';
  return days <= CLOSING_SOON_DAYS ? 'closing_soon' : 'open';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "18 Jan 2027" from "2027-01-18". Locale-independent so web and mobile always agree. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${day} ${MONTHS[(month ?? 1) - 1]} ${year}`;
}

/** The deadline line shown on cards and detail screens. */
export function formatDeadline(deadline: string | undefined, now: Date): string {
  if (!deadline) return 'No closing date';
  const days = daysUntil(deadline, now);
  if (days < 0) return `Closed ${formatDate(deadline)}`;
  const left = days === 0 ? 'last day' : days === 1 ? '1 day left' : `${days} days left`;
  return `Closes ${formatDate(deadline)} · ${left}`;
}

const opportunityOrganizationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  verified: z.boolean(),
});

const summaryFields = {
  id: z.string().min(1),
  kind: opportunityKindSchema,
  title: z.string().min(1),
  organization: opportunityOrganizationSchema,
  /** One or two sentences for cards. */
  summary: z.string(),
  /** City level, or "Online". */
  location: z.string(),
  workMode: workModeSchema,
  compensation: compensationSchema,
  /** Detail the publisher adds, such as "Day rate" or "Union scale". */
  compensationNote: z.string().optional(),
  /** Disciplines the listing is for. Empty means open to everyone. */
  disciplines: z.array(disciplineKeySchema),
  /** Last day to apply (UTC date). Absent for listings with no closing date. */
  deadline: z.iso.date().optional(),
  status: opportunityStatusSchema,
  postedAt: z.iso.date(),
  synthetic: z.boolean(),
};

export const opportunitySummarySchema = z.object(summaryFields).meta({ id: 'OpportunitySummary' });
export type OpportunitySummary = z.infer<typeof opportunitySummarySchema>;

export const materialKinds = [
  'headshot',
  'showreel',
  'self_tape',
  'audio',
  'resume',
  'script',
  'pitch_deck',
  'portfolio',
] as const;
export const materialKindSchema = z.enum(materialKinds);
export type MaterialKind = z.infer<typeof materialKindSchema>;

/** Something the applicant sends with an application. */
export const applicationMaterialSchema = z.object({
  key: z.string().min(1),
  kind: materialKindSchema,
  label: z.string().min(1),
  required: z.boolean(),
  /** Format or length guidance from the publisher. */
  note: z.string().optional(),
  /** True when the material is the applicant's own original creative work. */
  originalWork: z.boolean(),
});
export type ApplicationMaterial = z.infer<typeof applicationMaterialSchema>;

export const applicationQuestionSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(['text', 'long_text', 'yes_no']),
  required: z.boolean(),
  maxLength: z.number().int().positive().max(2000),
  help: z.string().optional(),
});
export type ApplicationQuestion = z.infer<typeof applicationQuestionSchema>;

export const opportunityDetailSchema = z
  .object({
    ...summaryFields,
    description: z.string(),
    /** Titled lists, such as "The role" or "What you get". */
    sections: z.array(z.object({ heading: z.string().min(1), items: z.array(z.string()).min(1) })),
    eligibility: z.array(z.string()),
    /** When the work or event happens, in the publisher's words. */
    dates: z.string(),
    /** application: materials and questions. rsvp: questions only, for events. */
    applyMode: z.enum(['application', 'rsvp']),
    materials: z.array(applicationMaterialSchema),
    questions: z.array(applicationQuestionSchema),
    /** Who reads applications. The platform never claims to review on a partner's behalf. */
    reviewedBy: z.string(),
    /** What the recipient may do with submitted work. Shown before anything is sent. */
    rightsNotice: z.string(),
  })
  .meta({ id: 'OpportunityDetail' });
export type OpportunityDetail = z.infer<typeof opportunityDetailSchema>;

export const OPPORTUNITY_PAGE_SIZE_MAX = 50;

export const opportunityQuerySchema = z.object({
  category: opportunityCategoryKeySchema.default('all'),
  /** Free text: titles, organizations, summaries, locations and disciplines. */
  q: z.string().trim().max(80).optional(),
  /** Discipline group the listing is for. */
  group: disciplineGroupKeySchema.optional(),
  location: z.string().trim().max(60).optional(),
  /** "true" keeps paid listings only. */
  paid: z.enum(['true', 'false']).optional(),
  cursor: z.string().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(OPPORTUNITY_PAGE_SIZE_MAX).default(12),
});
export type OpportunityQuery = z.infer<typeof opportunityQuerySchema>;

export const opportunityListSchema = z
  .object({
    items: z.array(opportunitySummarySchema),
    total: z.number().int().nonnegative(),
    nextCursor: z.string().optional(),
    locations: z.array(z.string()),
    demo: z.boolean(),
  })
  .meta({ id: 'OpportunityList' });
export type OpportunityList = z.infer<typeof opportunityListSchema>;

/** A short, human summary of the active filters, for headings and screen readers. */
export function describeOpportunityQuery(
  query: Pick<OpportunityQuery, 'category' | 'q' | 'group' | 'location' | 'paid'>,
): string {
  const noun =
    query.category === 'all'
      ? 'Opportunities'
      : opportunityCategories.find((category) => category.key === query.category)!.label;
  const parts: string[] = [];
  if (query.group) {
    parts.push(`for ${disciplineGroups.find((group) => group.key === query.group)!.label}`);
  }
  if (query.location) parts.push(`in ${query.location}`);
  if (query.paid === 'true') parts.push('paid only');
  if (query.q) parts.push(`matching "${query.q}"`);
  if (parts.length === 0) return query.category === 'all' ? 'All opportunities' : noun;
  return `${noun}: ${parts.join(', ')}`;
}
