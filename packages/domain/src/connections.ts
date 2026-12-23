import { z } from 'zod';
import { disciplineKeySchema } from './directory';

/**
 * Connections and followers. A connection is mutual and needs the other person to
 * accept. Following is one-way and needs no acceptance; it shows the member that
 * person's public posts and nothing private.
 */
const personRefSchema = z.object({
  id: z.string(),
  name: z.string(),
  headline: z.string(),
  primaryDiscipline: disciplineKeySchema,
  location: z.string(),
});

export const connectionsOverviewSchema = z
  .object({
    viewer: z.object({ name: z.string(), profileId: z.string() }),
    connections: z.array(personRefSchema.extend({ connectedAt: z.iso.datetime() })),
    /** People who asked to connect and are waiting for an answer. */
    incoming: z.array(
      personRefSchema.extend({
        requestedAt: z.iso.datetime(),
        note: z.string().max(300).optional(),
        mutualConnections: z.number().int().nonnegative(),
      }),
    ),
    /** Requests the member sent that have not been answered. */
    outgoing: z.array(personRefSchema.extend({ requestedAt: z.iso.datetime() })),
    following: z.array(
      z.object({
        kind: z.enum(['person', 'organization']),
        id: z.string(),
        name: z.string(),
        detail: z.string(),
      }),
    ),
    /** A count only: members do not see a list of who follows them. */
    followerCount: z.number().int().nonnegative(),
    demo: z.literal(true),
  })
  .meta({ id: 'ConnectionsOverview' });
export type ConnectionsOverview = z.infer<typeof connectionsOverviewSchema>;

/** How connecting works. Shown on the page; enforced by the server when it is built. */
export const connectionRules = [
  'A connection needs the other person to accept. They can decline without you being told.',
  'Connecting lets you message each other directly. It shows nothing that is not already public.',
  'Following is one-way: you see that person’s or organization’s public posts on Home.',
  'You can remove a connection, stop following, or block someone at any time. They are not told.',
] as const;

export function connectionsSummary(overview: {
  connections: readonly unknown[];
  incoming: readonly unknown[];
  following: readonly unknown[];
  followerCount: number;
}): string {
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const parts = [
    count(overview.connections.length, 'connection', 'connections'),
    count(overview.followerCount, 'follower', 'followers'),
    `following ${overview.following.length}`,
  ];
  if (overview.incoming.length > 0) {
    parts.push(count(overview.incoming.length, 'request waiting', 'requests waiting'));
  }
  return parts.join(' · ');
}

/** Requests waiting longest first, so nobody is left unanswered at the bottom. */
export function oldestRequestsFirst<T extends { requestedAt: string }>(
  requests: readonly T[],
): T[] {
  return [...requests].sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
}
