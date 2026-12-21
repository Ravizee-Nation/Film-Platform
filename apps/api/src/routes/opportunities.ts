import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  buildError,
  disciplineGroupOf,
  disciplineLabel,
  opportunityCategoryOf,
  opportunityDetailSchema,
  opportunityKindLabel,
  opportunityListSchema,
  opportunityQuerySchema,
  type OpportunityDetail,
  type OpportunityQuery,
  type OpportunitySummary,
} from '@film/domain';
import { z } from 'zod';
import { demoOpportunities } from '../demo/opportunities';
import { withErrorResponses } from '../schemas';

export interface OpportunityRouteOptions {
  demoContent: 'on' | 'off';
  now?: () => Date;
}

const encodeCursor = (offset: number) => Buffer.from(`o:${offset}`).toString('base64url');
function decodeCursor(cursor: string | undefined): number | null {
  if (cursor === undefined) return 0;
  const match = /^o:(\d{1,6})$/.exec(Buffer.from(cursor, 'base64url').toString('utf8'));
  return match ? Number(match[1]) : null;
}

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
function matches(haystack: string[], q: string | undefined): boolean {
  if (!q) return true;
  const text = fold(haystack.join(' '));
  return fold(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

/** Cards never carry the application form or the long description. */
export function toOpportunitySummary(listing: OpportunityDetail): OpportunitySummary {
  const {
    description: _description,
    sections: _sections,
    eligibility: _eligibility,
    dates: _dates,
    applyMode: _applyMode,
    materials: _materials,
    questions: _questions,
    reviewedBy: _reviewedBy,
    rightsNotice: _rightsNotice,
    ...summary
  } = listing;
  return summary;
}

/** Open listings first, soonest deadline first; no closing date after those; closed last. */
function byUrgency(a: OpportunityDetail, b: OpportunityDetail): number {
  const rank = (listing: OpportunityDetail) =>
    listing.status === 'closed' ? 2 : listing.deadline ? 0 : 1;
  return (
    rank(a) - rank(b) ||
    (a.deadline ?? '').localeCompare(b.deadline ?? '') ||
    a.id.localeCompare(b.id)
  );
}

function search(all: OpportunityDetail[], query: OpportunityQuery): OpportunityDetail[] {
  return all
    .filter(
      (listing) =>
        (query.category === 'all' || opportunityCategoryOf(listing.kind) === query.category) &&
        (!query.location || fold(listing.location) === fold(query.location)) &&
        (query.paid !== 'true' || listing.compensation === 'paid') &&
        (!query.group ||
          listing.disciplines.some((key) => disciplineGroupOf(key) === query.group)) &&
        matches(
          [
            listing.title,
            listing.organization.name,
            listing.summary,
            listing.location,
            opportunityKindLabel(listing.kind),
            ...listing.disciplines.map(disciplineLabel),
          ],
          query.q,
        ),
    )
    .sort(byUrgency);
}

/**
 * Opportunities: browse and read listings. Public while they serve only synthetic
 * content. Applying is not an API operation yet: it needs member accounts (D7), so
 * clients keep an application as a local draft and never claim it was sent
 * (docs/status/implementation-matrix.md).
 */
export const opportunityRoutes: FastifyPluginAsyncZod<OpportunityRouteOptions> = async (
  app,
  options,
) => {
  const now = options.now ?? (() => new Date());

  app.get(
    '/v1/opportunities',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'listOpportunities',
        tags: ['opportunities'],
        summary:
          'Browse opportunities, soonest deadline first. Synthetic while DEMO_CONTENT is on.',
        querystring: opportunityQuerySchema,
        response: withErrorResponses({ 200: opportunityListSchema }),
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
      const all = demoOpportunities(now());
      const found = search(all, request.query);
      const { limit } = request.query;
      const next = offset + limit < found.length ? encodeCursor(offset + limit) : undefined;
      return {
        items: found.slice(offset, offset + limit).map(toOpportunitySummary),
        total: found.length,
        locations: [...new Set(all.map((listing) => listing.location))].sort(),
        demo: true,
        ...(next ? { nextCursor: next } : {}),
      };
    },
  );

  app.get(
    '/v1/opportunities/:id',
    {
      config: { access: 'public' },
      schema: {
        operationId: 'getOpportunity',
        tags: ['opportunities'],
        summary:
          'One listing with its requirements and application form. Closed listings stay readable.',
        params: z.object({ id: z.string().min(1).max(64) }),
        response: withErrorResponses({ 200: opportunityDetailSchema }),
      },
    },
    async (request, reply) => {
      const listing =
        options.demoContent === 'on'
          ? demoOpportunities(now()).find((candidate) => candidate.id === request.params.id)
          : undefined;
      if (!listing) {
        return reply
          .code(404)
          .send(
            buildError(
              'NOT_FOUND',
              'This opportunity does not exist or has been removed.',
              request.id,
            ),
          );
      }
      return listing;
    },
  );
};
