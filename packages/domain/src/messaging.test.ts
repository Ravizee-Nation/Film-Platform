import { describe, expect, it } from 'vitest';
import {
  conversationSchema,
  dayLabel,
  filterInbox,
  groupMessagesByDay,
  groupNotifications,
  inboxCounts,
  isInboxFilter,
  isNotificationFilter,
  MESSAGE_BODY_MAX,
  messagePreview,
  messageSchema,
  notificationKinds,
  notificationSetting,
  timeLabel,
  unreadNotificationCount,
  type Message,
  type Notification,
} from './messaging';
import { notificationOptions } from './onboarding';

const now = new Date('2026-12-21T12:00:00.000Z');
const list = [
  { id: 'a', status: 'active' as const, unread: 2 },
  { id: 'b', status: 'active' as const, unread: 0 },
  { id: 'c', status: 'request' as const, unread: 1 },
];
const message = (id: string, sentAt: string, from: 'me' | 'them' = 'them'): Message => ({
  id,
  from,
  senderName: from === 'me' ? 'Lena' : 'Amara',
  sentAt,
  body: 'Hello',
});
const note = (id: string, at: string, read = false): Notification => ({
  id,
  kind: 'message',
  title: 'T',
  body: 'B',
  at,
  read,
  target: { kind: 'none' },
  synthetic: true,
});

describe('inbox filters', () => {
  it('keeps requests out of the inbox and out of unread', () => {
    expect(filterInbox(list, 'all').map((c) => c.id)).toEqual(['a', 'b']);
    expect(filterInbox(list, 'unread').map((c) => c.id)).toEqual(['a']);
    expect(filterInbox(list, 'requests').map((c) => c.id)).toEqual(['c']);
  });

  it('counts conversations, not messages', () => {
    expect(inboxCounts(list)).toEqual({ all: 2, unread: 1, requests: 1 });
    expect(inboxCounts([])).toEqual({ all: 0, unread: 0, requests: 0 });
  });

  it('recognises only its own filter keys', () => {
    expect(isInboxFilter('requests')).toBe(true);
    expect(isInboxFilter('spam')).toBe(false);
    expect(isInboxFilter(undefined)).toBe(false);
    expect(isNotificationFilter('unread')).toBe(true);
    expect(isNotificationFilter('requests')).toBe(false);
  });
});

describe('messagePreview', () => {
  it('collapses whitespace and leaves short text alone', () => {
    expect(messagePreview('  Hello\n\nthere  ')).toBe('Hello there');
  });

  it('cuts long text at a word and marks the cut', () => {
    const preview = messagePreview('word '.repeat(40), 30);
    expect(preview).toBe('word word word word word word…');
    expect(preview.length).toBeLessThanOrEqual(31);
  });

  it('cuts mid-word when there is no usable space', () => {
    expect(messagePreview('a'.repeat(50), 10)).toBe(`${'a'.repeat(10)}…`);
  });
});

describe('message days and times', () => {
  it('labels today, yesterday and older days in UTC', () => {
    expect(dayLabel('2026-12-21T00:01:00.000Z', now)).toBe('Today');
    expect(dayLabel('2026-12-20T23:59:00.000Z', now)).toBe('Yesterday');
    expect(dayLabel('2026-12-14T09:00:00.000Z', now)).toBe('14 Dec 2026');
    expect(dayLabel('2026-12-22T09:00:00.000Z', now)).toBe('Today');
    expect(timeLabel('2026-12-21T14:05:00.000Z')).toBe('14:05');
  });

  it('orders messages oldest first and splits them by day', () => {
    const groups = groupMessagesByDay(
      [
        message('3', '2026-12-21T09:00:00.000Z'),
        message('1', '2026-12-19T10:00:00.000Z'),
        message('2', '2026-12-19T11:00:00.000Z', 'me'),
      ],
      now,
    );
    expect(groups.map((g) => [g.label, g.messages.map((m) => m.id)])).toEqual([
      ['19 Dec 2026', ['1', '2']],
      ['Today', ['3']],
    ]);
  });
});

describe('message contract', () => {
  it('refuses a message longer than the limit and a conversation with no messages', () => {
    expect(
      messageSchema.safeParse({
        ...message('1', now.toISOString()),
        body: 'x'.repeat(MESSAGE_BODY_MAX + 1),
      }).success,
    ).toBe(false);
    expect(conversationSchema.safeParse({ messages: [] }).success).toBe(false);
  });
});

describe('notifications', () => {
  const all = [
    note('old', '2026-12-01T09:00:00.000Z', true),
    note('today-read', '2026-12-21T08:00:00.000Z', true),
    note('today-new', '2026-12-21T10:00:00.000Z'),
    note('week', '2026-12-17T10:00:00.000Z'),
  ];

  it('groups newest first under Today, This week and Earlier', () => {
    expect(
      groupNotifications(all, 'all', now).map((g) => [g.label, g.notifications.map((n) => n.id)]),
    ).toEqual([
      ['Today', ['today-new', 'today-read']],
      ['This week', ['week']],
      ['Earlier', ['old']],
    ]);
  });

  it('leaves out empty groups when showing unread only', () => {
    expect(groupNotifications(all, 'unread', now).map((g) => g.key)).toEqual(['today', 'week']);
    expect(groupNotifications([], 'all', now)).toEqual([]);
    expect(unreadNotificationCount(all)).toBe(2);
  });

  it('ties every kind to a real setting, except account notices which cannot be switched off', () => {
    const settings = new Set<string>(notificationOptions.map((option) => option.key));
    for (const kind of notificationKinds) {
      const setting = notificationSetting[kind];
      if (kind === 'account') expect(setting).toBeNull();
      else expect(settings.has(setting!)).toBe(true);
    }
  });
});
