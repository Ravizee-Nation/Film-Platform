// Messages and notifications sample (slice 7).
import {
  conversationSchema,
  errorResponseSchema,
  filterInbox,
  inboxResponseSchema,
  messagePreview,
  notificationsResponseSchema,
  type Conversation,
  type InboxResponse,
  type NotificationsResponse,
} from '@film/domain';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_PEOPLE } from '../src/demo/directory';
import { DEMO_OPPORTUNITIES } from '../src/demo/opportunities';
import { createTestApp } from './helpers';

let app: FastifyInstance;
// Times are stamped relative to the request, so the clock is held still: a
// conversation and its line in the inbox can then be compared exactly.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-21T12:00:00.000Z'));
});
afterEach(async () => {
  vi.useRealTimers();
  await app?.close();
});

const get = (url: string, headers?: Record<string, string>) =>
  app.inject({ method: 'GET', url, headers });

async function loadAll() {
  app = await createTestApp();
  const inbox = (await get('/v1/messages/sample')).json() as InboxResponse;
  const conversations: Conversation[] = [];
  for (const summary of inbox.conversations) {
    const response = await get(`/v1/messages/sample/${summary.id}`);
    expect(response.statusCode).toBe(200);
    conversations.push(response.json() as Conversation);
  }
  return { inbox, conversations };
}

describe('GET /v1/messages/sample', () => {
  it('serves a valid inbox, newest first, with both conversations and requests', async () => {
    app = await createTestApp();
    const response = await get('/v1/messages/sample');
    expect(response.statusCode).toBe(200);
    const body = response.json() as InboxResponse;
    expect(inboxResponseSchema.parse(body)).toEqual(body);
    const times = body.conversations.map((conversation) => conversation.lastMessageAt);
    expect(times).toEqual([...times].sort().reverse());
    expect(filterInbox(body.conversations, 'all').length).toBeGreaterThan(0);
    expect(filterInbox(body.conversations, 'unread').length).toBeGreaterThan(0);
    expect(filterInbox(body.conversations, 'requests').length).toBeGreaterThan(0);
    expect(body.conversations.every((conversation) => conversation.synthetic)).toBe(true);
  });

  it('never includes message bodies in the list', async () => {
    app = await createTestApp();
    const body = (await get('/v1/messages/sample')).json() as InboxResponse;
    for (const conversation of body.conversations) {
      expect(conversation).not.toHaveProperty('messages');
    }
  });

  it('is the same for everyone and ignores any claimed identity', async () => {
    app = await createTestApp();
    const plain = (await get('/v1/messages/sample')).json() as InboxResponse;
    const claimed = (
      await get('/v1/messages/sample', {
        cookie: 'session=anything',
        'x-staff-role': 'agency_owner',
      })
    ).json() as InboxResponse;
    expect(claimed.conversations.map((c) => c.id)).toEqual(plain.conversations.map((c) => c.id));
  });
});

describe('GET /v1/messages/sample/:id', () => {
  it('each conversation agrees with its line in the inbox', async () => {
    const { inbox, conversations } = await loadAll();
    for (const conversation of conversations) {
      expect(conversationSchema.parse(conversation)).toEqual(conversation);
      const { messages, ...summary } = conversation;
      expect(inbox.conversations).toContainEqual(summary);
      const last = messages.at(-1)!;
      expect(conversation.lastMessageAt).toBe(last.sentAt);
      expect(conversation.preview).toBe(messagePreview(last.body));
      const sent = messages.map((message) => message.sentAt);
      expect(sent).toEqual([...sent].sort());
      const received = messages.filter((message) => message.from === 'them').length;
      expect(conversation.unread).toBeLessThanOrEqual(received);
    }
  });

  it('a request holds one message from the other person and nothing from the member', async () => {
    const { conversations } = await loadAll();
    const requests = conversations.filter((conversation) => conversation.status === 'request');
    expect(requests.length).toBeGreaterThan(0);
    for (const request of requests) {
      expect(request.messages).toHaveLength(1);
      expect(request.messages[0]!.from).toBe('them');
    }
    expect(requests.some((request) => !request.with.verified)).toBe(true);
  });

  it('links only to opportunities and profiles that exist', async () => {
    const { conversations } = await loadAll();
    const opportunities = new Set(DEMO_OPPORTUNITIES.map((opportunity) => opportunity.id));
    const people = new Set(DEMO_PEOPLE.map((person) => person.id));
    for (const conversation of conversations) {
      const opportunityId = conversation.context?.opportunityId;
      if (opportunityId) expect(opportunities.has(opportunityId)).toBe(true);
      if (conversation.with.profileId) expect(people.has(conversation.with.profileId)).toBe(true);
    }
  });

  it('answers 404 for an unknown conversation', async () => {
    app = await createTestApp();
    const response = await get('/v1/messages/sample/con-does-not-exist');
    expect(response.statusCode).toBe(404);
    expect(errorResponseSchema.parse(response.json()).error.code).toBe('NOT_FOUND');
  });
});

describe('GET /v1/notifications/sample', () => {
  it('serves valid notifications that lead only to things that exist', async () => {
    const { inbox } = await loadAll();
    const response = await get('/v1/notifications/sample');
    expect(response.statusCode).toBe(200);
    const body = response.json() as NotificationsResponse;
    expect(notificationsResponseSchema.parse(body)).toEqual(body);
    expect(body.viewer).toEqual(inbox.viewer);
    expect(body.notifications.some((notification) => !notification.read)).toBe(true);
    expect(body.notifications.some((notification) => notification.read)).toBe(true);

    const opportunities = new Set(DEMO_OPPORTUNITIES.map((opportunity) => opportunity.id));
    const conversations = new Set(inbox.conversations.map((conversation) => conversation.id));
    const people = new Set(DEMO_PEOPLE.map((person) => person.id));
    for (const { target } of body.notifications) {
      if (target.kind === 'opportunity') expect(opportunities.has(target.id)).toBe(true);
      if (target.kind === 'conversation') expect(conversations.has(target.id)).toBe(true);
      if (target.kind === 'person') expect(people.has(target.id)).toBe(true);
    }
  });
});

describe('when demonstration content is off', () => {
  it.each([
    '/v1/messages/sample',
    '/v1/messages/sample/con-northlight-pitch',
    '/v1/notifications/sample',
  ])('%s does not exist', async (url) => {
    app = await createTestApp({
      env: { APP_ENV: 'staging', DEMO_CONTENT: 'off', ADMIN_PREVIEW: 'off' },
    });
    const response = await get(url);
    expect(response.statusCode).toBe(404);
    expect(errorResponseSchema.parse(response.json()).error.code).toBe('NOT_FOUND');
  });
});

describe('write methods', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE'] as const)(
    'there is no %s route: nothing can be sent or changed',
    async (method) => {
      app = await createTestApp();
      for (const url of ['/v1/messages/sample', '/v1/messages/sample/con-northlight-pitch']) {
        const response = await app.inject({ method, url, payload: { body: 'hello' } });
        expect(response.statusCode).toBe(404);
      }
    },
  );
});
