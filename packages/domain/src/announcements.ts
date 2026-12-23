import { z } from 'zod';
import { reasonSchema } from './staff';

/** Agency announcements: written as a draft, published to the Home feed, withdrawn if wrong. */
export const announcementAudiences = [
  { key: 'everyone', label: 'Everyone' },
  { key: 'creators', label: 'Creators' },
  { key: 'partners', label: 'Partner organizations' },
] as const;
export type AnnouncementAudience = (typeof announcementAudiences)[number]['key'];
export const announcementAudienceLabel = (key: AnnouncementAudience): string =>
  announcementAudiences.find((item) => item.key === key)!.label;

export const announcementStatuses = ['draft', 'published', 'withdrawn'] as const;
export type AnnouncementStatus = (typeof announcementStatuses)[number];
export const announcementStatusLabels: Record<AnnouncementStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  withdrawn: 'Withdrawn',
};

export const ANNOUNCEMENT_LIMITS = { titleMin: 5, titleMax: 120, bodyMin: 20, bodyMax: 2000 };

export const announcementDraftSchema = z
  .object({
    title: z.string().trim().min(ANNOUNCEMENT_LIMITS.titleMin).max(ANNOUNCEMENT_LIMITS.titleMax),
    body: z.string().trim().min(ANNOUNCEMENT_LIMITS.bodyMin).max(ANNOUNCEMENT_LIMITS.bodyMax),
    audience: z.enum(['everyone', 'creators', 'partners']),
  })
  .meta({ id: 'AnnouncementDraft' });
export type AnnouncementDraft = z.infer<typeof announcementDraftSchema>;

export const announcementSchema = announcementDraftSchema
  .extend({
    id: z.string(),
    status: z.enum(announcementStatuses),
    author: z.string(),
    createdAt: z.iso.datetime(),
    publishedAt: z.iso.datetime().optional(),
    publishedBy: z.string().optional(),
    withdrawnBy: z.string().optional(),
    synthetic: z.boolean(),
  })
  .meta({ id: 'Announcement' });
export type Announcement = z.infer<typeof announcementSchema>;

export const announcementListSchema = z
  .object({ items: z.array(announcementSchema), demo: z.boolean() })
  .meta({ id: 'AnnouncementList' });

export const announcementWithdrawalSchema = z
  .object({ reason: reasonSchema })
  .meta({ id: 'AnnouncementWithdrawal' });

/** What can happen next: a draft can be published, a published one withdrawn, nothing else. */
export function announcementNext(status: AnnouncementStatus): 'publish' | 'withdraw' | null {
  return status === 'draft' ? 'publish' : status === 'published' ? 'withdraw' : null;
}

/** Newest first, by when it was published or else written. */
export function byNewestAnnouncement(items: readonly Announcement[]): Announcement[] {
  return [...items].sort(
    (a, b) => Date.parse(b.publishedAt ?? b.createdAt) - Date.parse(a.publishedAt ?? a.createdAt),
  );
}
