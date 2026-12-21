import { z } from 'zod';
import type { NotificationKey } from './onboarding';
import { formatDate } from './opportunities';

/**
 * Messages and notifications: the contract shared by the API, web and mobile, and
 * the pure rules for filtering and grouping them.
 *
 * Until members have accounts there is no inbox of their own. The API serves one
 * fictional member's inbox so the screens can be reviewed. Real conversations will
 * be readable only by their participants, enforced by the API on every read.
 */

export const conversationKinds = [
  'direct',
  'opportunity',
  'collaboration',
  'organization',
] as const;
export const conversationKindSchema = z.enum(conversationKinds);
export type ConversationKind = z.infer<typeof conversationKindSchema>;
export const conversationKindLabels: Record<ConversationKind, string> = {
  direct: 'Direct message',
  opportunity: 'About an opportunity',
  collaboration: 'Collaboration invitation',
  organization: 'From an organization',
};

/** A message someone can write: plain text only, so nothing arrives as a link or a file. */
export const MESSAGE_BODY_MAX = 2000;

export const participantSchema = z.object({
  id: z.string(),
  name: z.string(),
  headline: z.string(),
  type: z.enum(['person', 'organization']),
  /** Verified by the agency. Never set by the participant. */
  verified: z.boolean(),
  /** The public profile to open, when there is one. */
  profileId: z.string().nullable(),
});
export type Participant = z.infer<typeof participantSchema>;

export const messageSchema = z.object({
  id: z.string(),
  from: z.enum(['me', 'them']),
  senderName: z.string(),
  sentAt: z.iso.datetime(),
  body: z.string().max(MESSAGE_BODY_MAX),
});
export type Message = z.infer<typeof messageSchema>;

const conversationFields = {
  id: z.string(),
  kind: conversationKindSchema,
  /**
   * "request": from someone the member is not connected to. It waits apart from
   * the inbox until the member accepts it.
   */
  status: z.enum(['active', 'request']),
  with: participantSchema,
  /** What the conversation is about, when it has a subject. */
  context: z.object({ label: z.string(), opportunityId: z.string().optional() }).optional(),
  preview: z.string(),
  lastMessageAt: z.iso.datetime(),
  unread: z.number().int().min(0),
  synthetic: z.literal(true),
};
export const conversationSummarySchema = z
  .object(conversationFields)
  .meta({ id: 'ConversationSummary' });
export type ConversationSummary = z.infer<typeof conversationSummarySchema>;

export const conversationSchema = z
  .object({ ...conversationFields, messages: z.array(messageSchema).min(1) })
  .meta({ id: 'Conversation' });
export type Conversation = z.infer<typeof conversationSchema>;

const viewerSchema = z.object({ name: z.string(), profileId: z.string() });

export const inboxResponseSchema = z
  .object({
    /** The fictional member whose inbox this is. */
    viewer: viewerSchema,
    conversations: z.array(conversationSummarySchema),
  })
  .meta({ id: 'InboxResponse' });
export type InboxResponse = z.infer<typeof inboxResponseSchema>;

export const inboxFilters = [
  { key: 'all', label: 'Inbox' },
  { key: 'unread', label: 'Unread' },
  { key: 'requests', label: 'Requests' },
] as const;
export type InboxFilterKey = (typeof inboxFilters)[number]['key'];
export function isInboxFilter(value: string | undefined): value is InboxFilterKey {
  return inboxFilters.some((filter) => filter.key === value);
}

/** Requests never appear in the inbox or among unread; they have their own list. */
export function filterInbox<T extends Pick<ConversationSummary, 'status' | 'unread'>>(
  conversations: readonly T[],
  filter: InboxFilterKey,
): T[] {
  if (filter === 'requests') return conversations.filter((c) => c.status === 'request');
  const active = conversations.filter((c) => c.status === 'active');
  return filter === 'unread' ? active.filter((c) => c.unread > 0) : active;
}

/** Unread counts conversations, not messages, and never includes requests. */
export function inboxCounts(
  conversations: readonly Pick<ConversationSummary, 'status' | 'unread'>[],
): Record<InboxFilterKey, number> {
  return {
    all: filterInbox(conversations, 'all').length,
    unread: filterInbox(conversations, 'unread').length,
    requests: filterInbox(conversations, 'requests').length,
  };
}

/** One line for the inbox: whitespace collapsed, cut at a word where possible. */
export function messagePreview(body: string, max = 90): string {
  const text = body.replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

const dayOf = (iso: string) => iso.slice(0, 10);
const DAY_MS = 86_400_000;
function daysAgo(iso: string, now: Date): number {
  return Math.round((Date.parse(dayOf(now.toISOString())) - Date.parse(dayOf(iso))) / DAY_MS);
}

/** "Today", "Yesterday", then the date. Days are UTC so web and mobile agree. */
export function dayLabel(iso: string, now: Date): string {
  const days = daysAgo(iso, now);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return formatDate(dayOf(iso));
}

/** "14:05", UTC. */
export function timeLabel(iso: string): string {
  return iso.slice(11, 16);
}

/** A conversation's messages, oldest first, split by day. */
export function groupMessagesByDay(
  messages: readonly Message[],
  now: Date,
): { day: string; label: string; messages: Message[] }[] {
  const groups: { day: string; label: string; messages: Message[] }[] = [];
  const ordered = [...messages].sort((a, b) => a.sentAt.localeCompare(b.sentAt));
  for (const message of ordered) {
    const day = dayOf(message.sentAt);
    const last = groups.at(-1);
    if (last && last.day === day) last.messages.push(message);
    else groups.push({ day, label: dayLabel(message.sentAt, now), messages: [message] });
  }
  return groups;
}

export const notificationKinds = [
  'opportunity_match',
  'deadline',
  'application_update',
  'message',
  'connection_request',
  'announcement',
  'account',
] as const;
export const notificationKindSchema = z.enum(notificationKinds);
export type NotificationKind = z.infer<typeof notificationKindSchema>;
export const notificationKindLabels: Record<NotificationKind, string> = {
  opportunity_match: 'New opportunity',
  deadline: 'Closing soon',
  application_update: 'Application update',
  message: 'Message',
  connection_request: 'Message request',
  announcement: 'Announcement',
  account: 'Account and security',
};

/**
 * Which setting switches each kind of notification off. Account and security
 * notices have none: they are always delivered.
 */
export const notificationSetting: Record<NotificationKind, NotificationKey | null> = {
  opportunity_match: 'opportunities',
  deadline: 'opportunities',
  application_update: 'applications',
  message: 'messages',
  connection_request: 'messages',
  announcement: 'news',
  account: null,
};

/** Where a notification leads. "none" is informational only. */
export const notificationTargetSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('opportunity'), id: z.string() }),
  z.object({ kind: z.literal('conversation'), id: z.string() }),
  z.object({ kind: z.literal('person'), id: z.string() }),
  z.object({ kind: z.literal('none') }),
]);
export type NotificationTarget = z.infer<typeof notificationTargetSchema>;

export const notificationSchema = z
  .object({
    id: z.string(),
    kind: notificationKindSchema,
    title: z.string(),
    body: z.string(),
    at: z.iso.datetime(),
    read: z.boolean(),
    target: notificationTargetSchema,
    synthetic: z.literal(true),
  })
  .meta({ id: 'Notification' });
export type Notification = z.infer<typeof notificationSchema>;

export const notificationsResponseSchema = z
  .object({ viewer: viewerSchema, notifications: z.array(notificationSchema) })
  .meta({ id: 'NotificationsResponse' });
export type NotificationsResponse = z.infer<typeof notificationsResponseSchema>;

export const notificationFilters = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
] as const;
export type NotificationFilterKey = (typeof notificationFilters)[number]['key'];
export function isNotificationFilter(value: string | undefined): value is NotificationFilterKey {
  return notificationFilters.some((filter) => filter.key === value);
}

/** Newest first, under "Today", "This week" and "Earlier". Empty groups are left out. */
export function groupNotifications(
  notifications: readonly Notification[],
  filter: NotificationFilterKey,
  now: Date,
): { key: 'today' | 'week' | 'earlier'; label: string; notifications: Notification[] }[] {
  const shown = notifications
    .filter((notification) => filter === 'all' || !notification.read)
    .sort((a, b) => b.at.localeCompare(a.at));
  const groups = [
    { key: 'today' as const, label: 'Today', notifications: [] as Notification[] },
    { key: 'week' as const, label: 'This week', notifications: [] as Notification[] },
    { key: 'earlier' as const, label: 'Earlier', notifications: [] as Notification[] },
  ];
  for (const notification of shown) {
    const days = daysAgo(notification.at, now);
    groups[days <= 0 ? 0 : days < 7 ? 1 : 2]!.notifications.push(notification);
  }
  return groups.filter((group) => group.notifications.length > 0);
}

export function unreadNotificationCount(notifications: readonly Pick<Notification, 'read'>[]) {
  return notifications.filter((notification) => !notification.read).length;
}
