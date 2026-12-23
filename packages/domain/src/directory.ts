import { z } from 'zod';

/**
 * Discover and public-profile contract, shared by the API, web and mobile.
 * One member can work in several disciplines; exactly one is primary.
 */

export const disciplineGroups = [
  { key: 'performance', label: 'Performance' },
  { key: 'music', label: 'Music' },
  { key: 'writing', label: 'Writing' },
  { key: 'directing', label: 'Directing and producing' },
  { key: 'crew', label: 'Camera, edit and crew' },
  { key: 'business', label: 'Casting and business' },
] as const;
export type DisciplineGroupKey = (typeof disciplineGroups)[number]['key'];
export const disciplineGroupKeySchema = z.enum(
  disciplineGroups.map((group) => group.key) as [DisciplineGroupKey, ...DisciplineGroupKey[]],
);

export const disciplines = [
  { key: 'actor', label: 'Actor', group: 'performance' },
  { key: 'voice_artist', label: 'Voice artist', group: 'performance' },
  { key: 'dancer', label: 'Dancer', group: 'performance' },
  { key: 'choreographer', label: 'Choreographer', group: 'performance' },
  { key: 'stunt_performer', label: 'Stunt performer', group: 'performance' },
  { key: 'comedian', label: 'Comedian', group: 'performance' },
  { key: 'musician', label: 'Musician', group: 'music' },
  { key: 'vocalist', label: 'Vocalist', group: 'music' },
  { key: 'composer', label: 'Composer', group: 'music' },
  { key: 'music_producer', label: 'Music producer', group: 'music' },
  { key: 'sound_designer', label: 'Sound designer', group: 'music' },
  { key: 'screenwriter', label: 'Screenwriter', group: 'writing' },
  { key: 'playwright', label: 'Playwright', group: 'writing' },
  { key: 'script_editor', label: 'Script editor', group: 'writing' },
  { key: 'director', label: 'Director', group: 'directing' },
  { key: 'producer', label: 'Producer', group: 'directing' },
  { key: 'assistant_director', label: 'Assistant director', group: 'directing' },
  { key: 'cinematographer', label: 'Cinematographer', group: 'crew' },
  { key: 'editor', label: 'Editor', group: 'crew' },
  { key: 'production_designer', label: 'Production designer', group: 'crew' },
  { key: 'costume_designer', label: 'Costume designer', group: 'crew' },
  { key: 'makeup_artist', label: 'Hair and make-up artist', group: 'crew' },
  { key: 'gaffer', label: 'Gaffer', group: 'crew' },
  { key: 'sound_recordist', label: 'Sound recordist', group: 'crew' },
  { key: 'vfx_artist', label: 'VFX artist', group: 'crew' },
  { key: 'casting_director', label: 'Casting director', group: 'business' },
  { key: 'talent_agent', label: 'Talent agent', group: 'business' },
  { key: 'publicist', label: 'Publicist', group: 'business' },
] as const satisfies readonly { key: string; label: string; group: DisciplineGroupKey }[];
export type DisciplineKey = (typeof disciplines)[number]['key'];
export const disciplineKeySchema = z.enum(
  disciplines.map((discipline) => discipline.key) as [DisciplineKey, ...DisciplineKey[]],
);

const disciplineByKey = new Map<string, (typeof disciplines)[number]>(
  disciplines.map((discipline) => [discipline.key, discipline]),
);
export function disciplineLabel(key: string): string {
  return disciplineByKey.get(key)?.label ?? key;
}
export function disciplineGroupOf(key: string): DisciplineGroupKey | undefined {
  return disciplineByKey.get(key)?.group;
}

export const availabilitySchema = z.enum(['available', 'limited', 'unavailable']);
export type Availability = z.infer<typeof availabilitySchema>;
export const availabilityLabels: Record<Availability, string> = {
  available: 'Available',
  limited: 'Limited availability',
  unavailable: 'Not available',
};

export const experienceSchema = z.enum(['emerging', 'established', 'veteran']);
export const experienceLabels: Record<z.infer<typeof experienceSchema>, string> = {
  emerging: 'Emerging',
  established: 'Established',
  veteran: 'Veteran',
};

const personFields = {
  id: z.string().min(1),
  name: z.string().min(1),
  headline: z.string(),
  primaryDiscipline: disciplineKeySchema,
  /** Every discipline the person works in, the primary one included. */
  disciplines: z.array(disciplineKeySchema).min(1),
  /** City level only; never a precise address. */
  location: z.string(),
  availability: availabilitySchema,
  experience: experienceSchema,
  verified: z.boolean(),
  skills: z.array(z.string()).max(8),
  creditsCount: z.number().int().nonnegative(),
  portfolioCount: z.number().int().nonnegative(),
  synthetic: z.boolean(),
};

export const personSummarySchema = z
  .object({ type: z.literal('person'), ...personFields })
  .meta({ id: 'PersonSummary' });
export type PersonSummary = z.infer<typeof personSummarySchema>;

export const projectStageSchema = z.enum([
  'Development',
  'Pre-production',
  'Production',
  'Post-production',
  'Released',
]);

export const projectSummarySchema = z
  .object({
    type: z.literal('project'),
    id: z.string().min(1),
    title: z.string().min(1),
    format: z.string(),
    stage: projectStageSchema,
    logline: z.string(),
    ownerName: z.string(),
    location: z.string(),
    /** Disciplines the project is looking for. */
    seeking: z.array(disciplineKeySchema),
    synthetic: z.boolean(),
  })
  .meta({ id: 'ProjectSummary' });
export type ProjectSummary = z.infer<typeof projectSummarySchema>;

export const organizationSummarySchema = z
  .object({
    type: z.literal('organization'),
    id: z.string().min(1),
    name: z.string().min(1),
    kind: z.string(),
    location: z.string(),
    about: z.string(),
    verified: z.boolean(),
    openOpportunities: z.number().int().nonnegative(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'OrganizationSummary' });
export type OrganizationSummary = z.infer<typeof organizationSummarySchema>;

export const discoverTypes = [
  { key: 'people', label: 'People' },
  { key: 'projects', label: 'Projects' },
  { key: 'organizations', label: 'Organizations' },
] as const;
export type DiscoverType = (typeof discoverTypes)[number]['key'];
export const discoverTypeSchema = z.enum(['people', 'projects', 'organizations']);

export const DISCOVER_PAGE_SIZE_MAX = 50;

export const discoverQuerySchema = z.object({
  type: discoverTypeSchema.default('people'),
  /** Free text: matched against names, headlines, skills, titles and loglines. */
  q: z.string().trim().max(80).optional(),
  /** People only: discipline group. */
  group: disciplineGroupKeySchema.optional(),
  location: z.string().trim().max(60).optional(),
  /** People only: "true" keeps those marked available. */
  available: z.enum(['true', 'false']).optional(),
  cursor: z.string().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(DISCOVER_PAGE_SIZE_MAX).default(12),
});
export type DiscoverQuery = z.infer<typeof discoverQuerySchema>;

export const discoverItemSchema = z.discriminatedUnion('type', [
  personSummarySchema,
  projectSummarySchema,
  organizationSummarySchema,
]);
export type DiscoverItem = z.infer<typeof discoverItemSchema>;

export const discoverResponseSchema = z
  .object({
    items: z.array(discoverItemSchema),
    /** Total matches across all pages. */
    total: z.number().int().nonnegative(),
    nextCursor: z.string().optional(),
    /** Locations available as a filter for this type. */
    locations: z.array(z.string()),
    demo: z.boolean(),
  })
  .meta({ id: 'DiscoverResponse' });
export type DiscoverResponse = z.infer<typeof discoverResponseSchema>;

export const creditSchema = z.object({
  title: z.string(),
  role: z.string(),
  year: z.number().int(),
  format: z.string(),
});

export const portfolioPreviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  kind: z.enum(['image', 'video', 'audio', 'document']),
  /** Text description for screen readers. */
  alt: z.string().min(1),
});

/** A public profile: only items the member has made public are ever included. */
export const personProfileSchema = z
  .object({
    ...personFields,
    about: z.string(),
    languages: z.array(z.string()),
    credits: z.array(creditSchema),
    portfolio: z.array(portfolioPreviewSchema),
    /** How many more portfolio items exist but are not public (members-only, on request). */
    restrictedPortfolioCount: z.number().int().nonnegative(),
  })
  .meta({ id: 'PersonProfile' });
export type PersonProfile = z.infer<typeof personProfileSchema>;

/** A short, human summary of the active filters, for headings and screen readers. */
export function describeDiscoverQuery(
  query: Pick<DiscoverQuery, 'type' | 'q' | 'group' | 'location' | 'available'>,
): string {
  const parts: string[] = [];
  if (query.type === 'people' && query.group) {
    parts.push(disciplineGroups.find((group) => group.key === query.group)!.label);
  }
  if (query.location) parts.push(`in ${query.location}`);
  if (query.type === 'people' && query.available === 'true') parts.push('available now');
  if (query.q) parts.push(`matching "${query.q}"`);
  const noun = discoverTypes.find((type) => type.key === query.type)!.label;
  return parts.length === 0 ? `All ${noun.toLowerCase()}` : `${noun}: ${parts.join(', ')}`;
}

/** Who owns a project: a person with a public profile, or an organization. */
export const projectOwnerSchema = z.object({
  type: z.enum(['person', 'organization']),
  /** The profile or organization page to open; null when there is none. */
  id: z.string().nullable(),
  name: z.string(),
});

/** How much of a project's material a visitor can see. Documents are never public. */
export const projectMaterialAccess = ['public', 'on_request'] as const;
export const projectMaterialAccessLabels: Record<(typeof projectMaterialAccess)[number], string> = {
  public: 'Public',
  on_request: 'On request',
};

export const projectDetailSchema = z
  .object({
    ...projectSummarySchema.shape,
    owner: projectOwnerSchema,
    /** A public paragraph about the project. Never the script or the deck. */
    synopsis: z.string(),
    team: z.array(
      z.object({ name: z.string(), role: z.string(), profileId: z.string().nullable() }),
    ),
    /** Names only. The files themselves are never part of this response. */
    materials: z.array(z.object({ label: z.string(), access: z.enum(projectMaterialAccess) })),
    /** Open listings attached to this project. */
    listings: z.array(z.object({ id: z.string(), title: z.string() })),
  })
  .meta({ id: 'ProjectDetail' });
export type ProjectDetail = z.infer<typeof projectDetailSchema>;

export const organizationDetailSchema = z
  .object({
    ...organizationSummarySchema.shape,
    /** Listings that are open now, soonest closing first. */
    listings: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        kind: z.string(),
        deadline: z.iso.date().optional(),
      }),
    ),
    projects: z.array(z.object({ id: z.string(), title: z.string(), format: z.string() })),
  })
  .meta({ id: 'OrganizationDetail' });
export type OrganizationDetail = z.infer<typeof organizationDetailSchema>;

/** "2 of 3 materials are shared on request." */
export function materialsLine(materials: readonly { access: 'public' | 'on_request' }[]): string {
  if (materials.length === 0) return 'No materials have been added.';
  const restricted = materials.filter((material) => material.access === 'on_request').length;
  if (restricted === 0) return 'Everything listed here is public.';
  return `${restricted} of ${materials.length} ${materials.length === 1 ? 'material is' : 'materials are'} shared on request.`;
}
