import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  buildError,
  disciplineGroupOf,
  disciplineLabel,
  discoverQuerySchema,
  discoverResponseSchema,
  opportunityKindLabel,
  organizationDetailSchema,
  projectDetailSchema,
  personProfileSchema,
  type DiscoverItem,
  type DiscoverQuery,
  type OrganizationSummary,
  type PersonProfile,
  type PersonSummary,
} from '@film/domain';
import { z } from 'zod';
import {
  DEMO_ORGANIZATIONS,
  DEMO_PEOPLE,
  DEMO_PROJECTS,
  DEMO_PROJECT_EXTRAS,
} from '../demo/directory';
import { demoOpportunities, openOpportunityCount } from '../demo/opportunities';
import { withErrorResponses } from '../schemas';

/**
 * The agency publishes listings too, so it needs a page. It is the real operator,
 * not an invented organization, and it is not listed in Discover.
 */
const PLATFORM_OPERATOR: OrganizationSummary = {
  type: 'organization',
  id: 'org-ravizee',
  name: 'Ravizee Nation Agency',
  kind: 'Platform operator',
  location: '',
  about: 'Ravizee Nation Agency owns and operates this platform.',
  verified: true,
  openOpportunities: 0,
  synthetic: false,
};

export interface DiscoverRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

const encodeCursor = (offset: number) => Buffer.from(`o:${offset}`).toString('base64url');
function decodeCursor(cursor: string | undefined): number | null {
  if (cursor === undefined) return 0;
  const match = /^o:(\d{1,6})$/.exec(Buffer.from(cursor, 'base64url').toString('utf8'));
  return match ? Number(match[1]) : null;
}

/** Case- and accent-insensitive "contains every word". */
const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function matches(haystack: string[], q: string | undefined): boolean {
  if (!q) return true;
  const text = fold(haystack.join(' '));
  return fold(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

export function toSummary(person: PersonProfile): PersonSummary {
  const {
    about: _about,
    languages: _languages,
    credits: _credits,
    portfolio: _portfolio,
    restrictedPortfolioCount: _restricted,
    ...summary
  } = person;
  return { type: 'person', ...summary };
}

function search(query: DiscoverQuery): { items: DiscoverItem[]; locations: string[] } {
  const sameLocation = (location: string) =>
    !query.location || fold(location) === fold(query.location);
  if (query.type === 'people') {
    const items = DEMO_PEOPLE.filter(
      (person) =>
        sameLocation(person.location) &&
        (!query.group ||
          person.disciplines.some((key) => disciplineGroupOf(key) === query.group)) &&
        (query.available !== 'true' || person.availability === 'available') &&
        matches(
          [
            person.name,
            person.headline,
            person.location,
            ...person.skills,
            ...person.disciplines.map(disciplineLabel),
          ],
          query.q,
        ),
    ).map(toSummary);
    return { items, locations: [...new Set(DEMO_PEOPLE.map((person) => person.location))].sort() };
  }
  if (query.type === 'projects') {
    const items = DEMO_PROJECTS.filter(
      (project) =>
        sameLocation(project.location) &&
        matches(
          [
            project.title,
            project.format,
            project.stage,
            project.logline,
            project.ownerName,
            ...project.seeking.map(disciplineLabel),
          ],
          query.q,
        ),
    );
    return {
      items,
      locations: [...new Set(DEMO_PROJECTS.map((project) => project.location))].sort(),
    };
  }
  const items = DEMO_ORGANIZATIONS.filter(
    (organization) =>
      sameLocation(organization.location) &&
      matches([organization.name, organization.kind, organization.about], query.q),
  ).map((organization) => ({
    ...organization,
    // Counted from the listings themselves, so the two screens cannot disagree.
    openOpportunities: openOpportunityCount(organization.id),
  }));
  return {
    items,
    locations: [...new Set(DEMO_ORGANIZATIONS.map((organization) => organization.location))].sort(),
  };
}

/**
 * Discover and public profiles. Public while they serve only synthetic content.
 * When real, people search moves behind 'authenticated', profiles return only what
 * each viewer may see, and members-only fields never reach visitors
 * (docs/status/implementation-matrix.md).
 */
export const discoverRoutes: FastifyPluginAsyncZod<DiscoverRouteOptions> = async (app, options) => {
  app.get(
    '/v1/discover',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'discover',
        tags: ['discover'],
        summary: 'Search people, projects or organizations. Synthetic while DEMO_CONTENT is on.',
        querystring: discoverQuerySchema,
        response: withErrorResponses({ 200: discoverResponseSchema }),
      },
    },
    async (request, reply) => {
      const offset = decodeCursor(request.query.cursor);
      if (offset === null) {
        return reply
          .code(400)
          .send(buildError('VALIDATION_FAILED', 'The cursor is not valid.', request.id));
      }
      if (options.demoContent === 'off') return { items: [], total: 0, locations: [], demo: false };
      const { items, locations } = search(request.query);
      const { limit } = request.query;
      const next = offset + limit < items.length ? encodeCursor(offset + limit) : undefined;
      return {
        items: items.slice(offset, offset + limit),
        total: items.length,
        locations,
        demo: true,
        ...(next ? { nextCursor: next } : {}),
      };
    },
  );

  app.get(
    '/v1/people/:id',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getPersonProfile',
        tags: ['discover'],
        summary: 'A public profile: public portfolio items only, plus a count of restricted ones.',
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: personProfileSchema }),
      },
    },
    async (request, reply) => {
      const person =
        options.demoContent === 'on'
          ? DEMO_PEOPLE.find((candidate) => candidate.id === request.params.id)
          : undefined;
      if (!person) {
        return reply
          .code(404)
          .send(
            buildError('NOT_FOUND', 'This profile does not exist or is not public.', request.id),
          );
      }
      return person;
    },
  );

  const now = options.now ?? (() => new Date());

  app.get(
    '/v1/projects/:id',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getProject',
        tags: ['discover'],
        summary:
          'A public project page: the public description, team and open listings. Materials are named, never included.',
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: projectDetailSchema }),
      },
    },
    async (request, reply) => {
      const project =
        options.demoContent === 'on'
          ? DEMO_PROJECTS.find((candidate) => candidate.id === request.params.id)
          : undefined;
      const extra = project ? DEMO_PROJECT_EXTRAS[project.id] : undefined;
      if (!project || !extra) {
        return reply
          .code(404)
          .send(
            buildError('NOT_FOUND', 'This project does not exist or is not public.', request.id),
          );
      }
      const open = demoOpportunities(now()).filter(
        (listing) => listing.status !== 'closed' && extra.listingIds.includes(listing.id),
      );
      return {
        ...project,
        owner: extra.owner,
        synopsis: extra.synopsis,
        team: extra.team,
        materials: extra.materials,
        listings: open.map(({ id, title }) => ({ id, title })),
      };
    },
  );

  app.get(
    '/v1/organizations/:id',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getOrganization',
        tags: ['discover'],
        summary: 'A public organization page with its open listings and projects.',
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: organizationDetailSchema }),
      },
    },
    async (request, reply) => {
      const organization =
        options.demoContent === 'on'
          ? [...DEMO_ORGANIZATIONS, PLATFORM_OPERATOR].find(
              (candidate) => candidate.id === request.params.id,
            )
          : undefined;
      if (!organization) {
        return reply
          .code(404)
          .send(buildError('NOT_FOUND', 'This organization does not exist.', request.id));
      }
      const listings = demoOpportunities(now())
        .filter(
          (listing) => listing.organization.id === organization.id && listing.status !== 'closed',
        )
        .sort((a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999'));
      return {
        ...organization,
        openOpportunities: listings.length,
        listings: listings.map(({ id, title, kind, deadline }) => ({
          id,
          title,
          kind: opportunityKindLabel(kind),
          ...(deadline ? { deadline } : {}),
        })),
        projects: DEMO_PROJECTS.filter(
          (project) => DEMO_PROJECT_EXTRAS[project.id]?.owner.id === organization.id,
        ).map(({ id, title, format }) => ({ id, title, format })),
      };
    },
  );
};
