// SYNTHETIC DEMONSTRATION CONTENT. One fictional member's inbox and notifications,
// as that member would see them. Every person, organization and message is invented.
// Served only when DEMO_CONTENT is on (never in production).
import {
  messagePreview,
  type Conversation,
  type ConversationSummary,
  type Message,
  type Notification,
  type Participant,
} from '@film/domain';
import { DEMO_ORGANIZATIONS, DEMO_PEOPLE } from './directory';
import { SAMPLE_STUDIO_PERSON_ID } from './studio';

const viewerPerson = DEMO_PEOPLE.find((person) => person.id === SAMPLE_STUDIO_PERSON_ID)!;
export const DEMO_VIEWER = { name: viewerPerson.name, profileId: viewerPerson.id };

function person(id: string): Participant {
  const found = DEMO_PEOPLE.find((candidate) => candidate.id === id)!;
  return {
    id,
    name: found.name,
    headline: found.headline,
    type: 'person',
    verified: found.verified,
    profileId: id,
  };
}
function organization(id: string): Participant {
  const found = DEMO_ORGANIZATIONS.find((candidate) => candidate.id === id)!;
  return {
    id,
    name: found.name,
    headline: `${found.kind} · ${found.location}`,
    type: 'organization',
    verified: found.verified,
    profileId: null,
  };
}

type DemoMessage = { from: 'me' | 'them'; minutesAgo: number; body: string };
type DemoConversation = Pick<Conversation, 'id' | 'kind' | 'status' | 'with' | 'context'> & {
  unread: number;
  messages: DemoMessage[];
};

const HOUR = 60;
const DAY = 24 * HOUR;

const conversations: DemoConversation[] = [
  {
    id: 'con-northlight-pitch',
    kind: 'opportunity',
    status: 'active',
    with: organization('org-northlight'),
    context: {
      label: 'Pitch decks wanted: stories set outside London',
      opportunityId: 'opp-northlight-regional-stories',
    },
    unread: 1,
    messages: [
      {
        from: 'me',
        minutesAgo: 3 * DAY + 2 * HOUR,
        body: 'Thank you for the open call. I have submitted the pitch deck for "Salt Road", a feature set on the west coast ferry routes.',
      },
      {
        from: 'them',
        minutesAgo: 2 * DAY + 5 * HOUR,
        body: 'Received, thank you. Our development team reads every deck, so please allow two weeks.',
      },
      {
        from: 'them',
        minutesAgo: 95,
        body: 'We enjoyed the deck and would like to read the first ten pages of the screenplay. It is set to "On request" in your studio, so we have asked for access there. Nothing is shared until you approve it.',
      },
    ],
  },
  {
    id: 'con-kofi-two-chairs',
    kind: 'collaboration',
    status: 'active',
    with: person('mem-kofi'),
    context: { label: 'Short film "Two Chairs"' },
    unread: 2,
    messages: [
      {
        from: 'them',
        minutesAgo: 1 * DAY + 3 * HOUR,
        body: 'I am directing a two-hander called "Two Chairs" in the spring and I am looking for a script editor for the last two drafts. Would you be open to a conversation?',
      },
      {
        from: 'them',
        minutesAgo: 1 * DAY + 3 * HOUR - 4,
        body: 'It is a paid role, four weeks, remote apart from one table read in Glasgow.',
      },
    ],
  },
  {
    id: 'con-amara-table-read',
    kind: 'direct',
    status: 'active',
    with: person('mem-amara'),
    unread: 0,
    messages: [
      {
        from: 'them',
        minutesAgo: 6 * DAY,
        body: 'Loved the table read. If you ever need Mara read again for a later draft, count me in.',
      },
      {
        from: 'me',
        minutesAgo: 5 * DAY + 20 * HOUR,
        body: 'That means a lot, thank you. The next draft is due in February and I would love you to read it.',
      },
      {
        from: 'them',
        minutesAgo: 5 * DAY + 19 * HOUR,
        body: 'Perfect. Send me the dates when you have them.',
      },
    ],
  },
  {
    id: 'con-foundry-programme',
    kind: 'organization',
    status: 'active',
    with: organization('org-story-foundry'),
    context: {
      label: 'Mentorship programme for first-time writers',
      opportunityId: 'opp-foundry-mentor',
    },
    unread: 0,
    messages: [
      {
        from: 'them',
        minutesAgo: 9 * DAY,
        body: 'Thank you for asking about mentoring. Applications for mentors open next month, and we will write to you then.',
      },
    ],
  },
  {
    id: 'req-nadia-edit',
    kind: 'direct',
    status: 'request',
    with: person('mem-nadia'),
    unread: 1,
    messages: [
      {
        from: 'them',
        minutesAgo: 7 * HOUR,
        body: 'Hello Lena. I am an editor, and I saw "Small Hours" at the Glasgow shorts night. If your next short needs a cutter, I would be glad to talk.',
      },
    ],
  },
  {
    id: 'req-unverified-offer',
    kind: 'direct',
    status: 'request',
    with: {
      id: 'mem-dale',
      name: 'Dale Mercer',
      headline: 'Independent producer',
      type: 'person',
      verified: false,
      profileId: null,
    },
    unread: 1,
    messages: [
      {
        from: 'them',
        minutesAgo: 2 * DAY,
        body: 'I can put your screenplay in front of major studios this month. Email me the full script and a small reading fee and I will get started.',
      },
    ],
  },
];

const at = (now: Date, minutesAgo: number) =>
  new Date(now.getTime() - minutesAgo * 60_000).toISOString();

function build(conversation: DemoConversation, now: Date): Conversation {
  const messages: Message[] = conversation.messages.map((message, index) => ({
    id: `${conversation.id}-m${index + 1}`,
    from: message.from,
    senderName: message.from === 'me' ? DEMO_VIEWER.name : conversation.with.name,
    sentAt: at(now, message.minutesAgo),
    body: message.body,
  }));
  const last = messages.at(-1)!;
  return {
    id: conversation.id,
    kind: conversation.kind,
    status: conversation.status,
    with: conversation.with,
    ...(conversation.context ? { context: conversation.context } : {}),
    preview: messagePreview(last.body),
    lastMessageAt: last.sentAt,
    unread: conversation.unread,
    synthetic: true,
    messages,
  };
}

/** Every conversation with its messages, most recent first. */
export function demoConversations(now: Date): Conversation[] {
  return conversations
    .map((conversation) => build(conversation, now))
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
}

export function demoInbox(now: Date): ConversationSummary[] {
  return demoConversations(now).map(({ messages: _messages, ...summary }) => summary);
}

type DemoNotification = Omit<Notification, 'at' | 'synthetic'> & { minutesAgo: number };

const notifications: DemoNotification[] = [
  {
    id: 'ntf-northlight-reply',
    kind: 'message',
    title: 'Northlight Pictures replied',
    body: 'About your pitch deck for "Salt Road".',
    minutesAgo: 95,
    read: false,
    target: { kind: 'conversation', id: 'con-northlight-pitch' },
  },
  {
    id: 'ntf-northlight-viewed',
    kind: 'application_update',
    title: 'Your submission was viewed',
    body: 'Northlight Pictures opened your pitch deck for "Pitch decks wanted: stories set outside London".',
    minutesAgo: 3 * HOUR,
    read: false,
    target: { kind: 'opportunity', id: 'opp-northlight-regional-stories' },
  },
  {
    id: 'ntf-nadia-request',
    kind: 'connection_request',
    title: 'Nadia Rahman sent a message request',
    body: 'You are not connected. Read it and decide whether to reply.',
    minutesAgo: 7 * HOUR,
    read: false,
    target: { kind: 'conversation', id: 'req-nadia-edit' },
  },
  {
    id: 'ntf-shorts-prize',
    kind: 'opportunity_match',
    title: 'New for screenwriters: Northlight short script prize 2027',
    body: 'Matches your discipline and your interest in competitions.',
    minutesAgo: 2 * DAY,
    read: false,
    target: { kind: 'opportunity', id: 'opp-northlight-shorts-prize' },
  },
  {
    id: 'ntf-mentor-deadline',
    kind: 'deadline',
    title: 'Closing soon: Mentorship programme for first-time writers',
    body: 'A listing you looked at closes within a week.',
    minutesAgo: 4 * DAY,
    read: true,
    target: { kind: 'opportunity', id: 'opp-foundry-mentor' },
  },
  {
    id: 'ntf-guidelines',
    kind: 'announcement',
    title: 'Community guidelines updated',
    body: 'The agency has clarified the rules on unpaid listings and on asking members for fees.',
    minutesAgo: 10 * DAY,
    read: true,
    target: { kind: 'none' },
  },
  {
    id: 'ntf-email-confirmed',
    kind: 'account',
    title: 'Your email address was confirmed',
    body: 'If this was not you, contact the agency straight away.',
    minutesAgo: 30 * DAY,
    read: true,
    target: { kind: 'none' },
  },
];

export function demoNotifications(now: Date): Notification[] {
  return notifications.map(({ minutesAgo, ...notification }) => ({
    ...notification,
    at: at(now, minutesAgo),
    synthetic: true,
  }));
}
