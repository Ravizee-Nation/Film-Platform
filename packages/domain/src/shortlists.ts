import { z } from 'zod';
import { seatCan, seatPermissionSchema, aSeat, seatRoleSchema, type SeatRole } from './workspace';

/**
 * Shortlists: people an organization is keeping in mind, either from the
 * applicants to one listing or found in talent search. Shared by the API, web
 * and mobile. A shortlist belongs to one organization and is never shown to the
 * people on it or to anyone outside the organization.
 */
export const shortlistSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** "listing": the people shortlisted for one listing. "pool": gathered from talent search. */
  kind: z.enum(['listing', 'pool']),
  listing: z.object({ id: z.string(), title: z.string() }).nullable(),
  entries: z.number().int().min(0),
  /** Public profiles on this list, so search results can say who is already saved. */
  profileIds: z.array(z.string()),
  createdBy: z.string(),
  updatedAt: z.iso.datetime(),
});
export type ShortlistSummary = z.infer<typeof shortlistSummarySchema>;

export const shortlistEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  headline: z.string(),
  /** City level only. */
  location: z.string(),
  /** Set when the person has a public profile that can be opened. */
  profileId: z.string().nullable(),
  /** Set when the person is on the list because of an application. */
  application: z.object({ listingId: z.string(), applicantId: z.string() }).nullable(),
  addedBy: z.string(),
  addedAt: z.iso.datetime(),
  /** How many notes the team has left. */
  notes: z.number().int().min(0),
});
export type ShortlistEntry = z.infer<typeof shortlistEntrySchema>;

const shortlistContext = {
  viewer: z.object({ name: z.string() }),
  organization: z.object({ id: z.string(), name: z.string(), verified: z.boolean() }),
  /** The seat the viewer really holds. */
  seat: seatRoleSchema,
  /** The seat this response was prepared for (a demonstration viewpoint). */
  viewingAs: seatRoleSchema,
  permissions: z.array(seatPermissionSchema),
  synthetic: z.literal(true),
};

export const shortlistsResponseSchema = z
  .object({ ...shortlistContext, shortlists: z.array(shortlistSummarySchema) })
  .meta({ id: 'Shortlists' });
export type Shortlists = z.infer<typeof shortlistsResponseSchema>;

export const shortlistDetailSchema = z
  .object({
    ...shortlistContext,
    shortlist: shortlistSummarySchema,
    entries: z.array(shortlistEntrySchema),
  })
  .meta({ id: 'Shortlist' });
export type ShortlistDetail = z.infer<typeof shortlistDetailSchema>;

/** For each public profile, the names of the shortlists it is on. */
export function shortlistsByProfile(
  shortlists: readonly Pick<ShortlistSummary, 'name' | 'profileIds'>[],
): Map<string, string[]> {
  const byProfile = new Map<string, string[]>();
  for (const shortlist of shortlists) {
    for (const profileId of shortlist.profileIds) {
      byProfile.set(profileId, [...(byProfile.get(profileId) ?? []), shortlist.name]);
    }
  }
  return byProfile;
}

export interface TalentRuling {
  canSearch: boolean;
  /** What this seat may do in talent search, in words. */
  note: string;
}

/**
 * Talent search looks only at what members have made public: the same profiles
 * anyone can find in Discover. A seat adds the ability to save people to the
 * organization's shortlists and to contact them.
 */
export function talentRuling(role: SeatRole): TalentRuling {
  return seatCan(role, 'talent.search')
    ? {
        canSearch: true,
        note: `${aSeat(role)} may search public profiles, save people to shortlists and message them.`,
      }
    : {
        canSearch: false,
        note: `${aSeat(role)} does not include talent search. A Recruiter, Admin or Owner searches and saves people.`,
      };
}
