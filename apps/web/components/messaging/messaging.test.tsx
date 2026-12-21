import type { Conversation, InboxResponse, NotificationsResponse } from '@film/contracts';
import { emptyOnboarding, type OnboardingDraft } from '@film/domain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConversationView } from './ConversationView';
import { Inbox } from './Inbox';
import { NotificationList, targetHref } from './NotificationList';
import { NotificationSettings } from './NotificationSettings';

const now = new Date('2026-12-21T12:00:00.000Z');
const viewer = { name: 'Lena Park', profileId: 'mem-lena' };
const northlight = {
  id: 'org-northlight',
  name: 'Northlight Pictures',
  headline: 'Studio · Manchester',
  type: 'organization' as const,
  verified: true,
  profileId: null,
};
const dale = {
  id: 'mem-dale',
  name: 'Dale Mercer',
  headline: 'Independent producer',
  type: 'person' as const,
  verified: false,
  profileId: null,
};
const amara = {
  id: 'mem-amara',
  name: 'Amara Okafor',
  headline: 'Actor',
  type: 'person' as const,
  verified: true,
  profileId: 'mem-amara',
};

const inbox: InboxResponse = {
  viewer,
  conversations: [
    {
      id: 'con-1',
      kind: 'opportunity',
      status: 'active',
      with: northlight,
      context: { label: 'Pitch decks wanted', opportunityId: 'opp-1' },
      preview: 'We enjoyed the deck',
      lastMessageAt: '2026-12-21T10:00:00.000Z',
      unread: 1,
      synthetic: true,
    },
    {
      id: 'con-2',
      kind: 'direct',
      status: 'active',
      with: amara,
      preview: 'Send me the dates',
      lastMessageAt: '2026-12-15T10:00:00.000Z',
      unread: 0,
      synthetic: true,
    },
    {
      id: 'req-1',
      kind: 'direct',
      status: 'request',
      with: dale,
      preview: 'Email me the full script',
      lastMessageAt: '2026-12-19T10:00:00.000Z',
      unread: 1,
      synthetic: true,
    },
  ],
};

const conversation: Conversation = {
  ...inbox.conversations[0]!,
  messages: [
    {
      id: 'm1',
      from: 'me',
      senderName: 'Lena Park',
      sentAt: '2026-12-18T09:30:00.000Z',
      body: 'I have submitted the deck.',
    },
    {
      id: 'm2',
      from: 'them',
      senderName: 'Northlight Pictures',
      sentAt: '2026-12-21T10:00:00.000Z',
      body: 'We enjoyed the deck.',
    },
  ],
};
const request: Conversation = {
  ...inbox.conversations[2]!,
  messages: [
    {
      id: 'm1',
      from: 'them',
      senderName: 'Dale Mercer',
      sentAt: '2026-12-19T10:00:00.000Z',
      body: 'Email me the full script and a small reading fee.',
    },
  ],
};

describe('Inbox', () => {
  it('says it is a fictional inbox where nothing can be sent', () => {
    render(<Inbox inbox={inbox} filter="all" now={now} />);
    expect(screen.getByRole('note')).toHaveTextContent(
      'Demonstration inbox. Lena Park and everyone writing to them are fictional. Messaging is not switched on: nothing can be sent, accepted or changed here.',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('lists conversations without requests, with who, what about, and what is unread', () => {
    render(<Inbox inbox={inbox} filter="all" now={now} />);
    const rows = within(screen.getByRole('list', { name: 'Inbox' })).getAllByRole('link');
    expect(rows.map((row) => row.textContent)).toEqual(['Northlight Pictures', 'Amara Okafor']);
    expect(rows[0]).toHaveAttribute('href', '/messages/con-1');
    expect(screen.getByText('Re: Pitch decks wanted')).toBeInTheDocument();
    expect(screen.getByText('1 unread')).toBeInTheDocument();
    expect(screen.getByText('2h')).toBeInTheDocument();
  });

  it('gives each filter its own address, marks the current one, and counts unread and requests', () => {
    render(<Inbox inbox={inbox} filter="unread" now={now} />);
    const filters = screen.getByRole('navigation', { name: 'Message filters' });
    expect(within(filters).getByRole('link', { name: 'Inbox' })).toHaveAttribute(
      'href',
      '/messages',
    );
    const unread = within(filters).getByRole('link', { name: 'Unread (1)' });
    expect(unread).toHaveAttribute('href', '/messages?filter=unread');
    expect(unread).toHaveAttribute('aria-current', 'page');
    expect(within(filters).getByRole('link', { name: 'Requests (1)' })).toHaveAttribute(
      'href',
      '/messages?filter=requests',
    );
    expect(screen.getAllByRole('link', { name: /Northlight|Amara|Dale/ })).toHaveLength(1);
  });

  it('keeps requests apart, flags who is not verified, and explains what a request is', () => {
    render(<Inbox inbox={inbox} filter="requests" now={now} />);
    const list = screen.getByRole('list', { name: 'Requests' });
    expect(within(list).getByRole('link', { name: 'Dale Mercer' })).toBeInTheDocument();
    expect(within(list).getByText('Not verified')).toBeInTheDocument();
    expect(screen.getByText(/They can send one message/)).toBeInTheDocument();
  });

  it.each([
    ['all', 'No conversations yet'],
    ['unread', 'Nothing unread'],
    ['requests', 'No message requests'],
  ] as const)('has an empty state for %s', (filter, title) => {
    render(<Inbox inbox={{ viewer, conversations: [] }} filter={filter} now={now} />);
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
  });
});

describe('ConversationView', () => {
  it('shows who it is with, what it is about, and messages by day with "You" for the member', () => {
    render(<ConversationView conversation={conversation} viewerName="Lena Park" now={now} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Northlight Pictures');
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pitch decks wanted' })).toHaveAttribute(
      'href',
      '/opportunities/opp-1',
    );
    const messages = screen.getByRole('region', { name: 'Messages' });
    expect(
      within(messages)
        .getAllByRole('heading')
        .map((heading) => heading.textContent),
    ).toEqual(['18 Dec 2026', 'Today']);
    const items = within(messages).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('You 09:30 UTC');
    expect(items[1]).toHaveTextContent('Northlight Pictures 10:00 UTC');
  });

  it('has no way to write or send, and says why', () => {
    render(<ConversationView conversation={conversation} viewerName="Lena Park" now={now} />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Replying is not available yet' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/readable only by the people in the conversation/)).toBeInTheDocument();
  });

  it('links to a profile only when the other person has one', () => {
    const { unmount } = render(
      <ConversationView
        conversation={{ ...conversation, with: amara }}
        viewerName="Lena Park"
        now={now}
      />,
    );
    expect(screen.getByRole('link', { name: 'View profile' })).toHaveAttribute(
      'href',
      '/people/mem-amara',
    );
    unmount();
    render(<ConversationView conversation={conversation} viewerName="Lena Park" now={now} />);
    expect(screen.queryByRole('link', { name: 'View profile' })).not.toBeInTheDocument();
  });

  it('a request from an unverified person carries a safety warning and no accept button', () => {
    render(<ConversationView conversation={request} viewerName="Lena Park" now={now} />);
    expect(screen.getByText('Message request')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'You are not connected to Dale Mercer' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Never pay a fee to have your work read/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Accepting and declining is not available yet' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to message requests/ })).toHaveAttribute(
      'href',
      '/messages?filter=requests',
    );
  });

  it('a request from a verified person has no warning', () => {
    render(
      <ConversationView
        conversation={{ ...request, with: amara }}
        viewerName="Lena Park"
        now={now}
      />,
    );
    expect(screen.queryByText(/Never pay a fee/)).not.toBeInTheDocument();
  });
});

const page: NotificationsResponse = {
  viewer,
  notifications: [
    {
      id: 'n1',
      kind: 'message',
      title: 'Northlight Pictures replied',
      body: 'About your pitch deck.',
      at: '2026-12-21T10:00:00.000Z',
      read: false,
      target: { kind: 'conversation', id: 'con-1' },
      synthetic: true,
    },
    {
      id: 'n2',
      kind: 'deadline',
      title: 'Closing soon: Mentorship programme',
      body: 'Closes within a week.',
      at: '2026-12-17T10:00:00.000Z',
      read: true,
      target: { kind: 'opportunity', id: 'opp-2' },
      synthetic: true,
    },
    {
      id: 'n3',
      kind: 'account',
      title: 'Your email address was confirmed',
      body: 'If this was not you, contact the agency.',
      at: '2026-11-20T10:00:00.000Z',
      read: true,
      target: { kind: 'none' },
      synthetic: true,
    },
  ],
};

describe('NotificationList', () => {
  it('groups by when they arrived and links each to what it is about', () => {
    render(<NotificationList page={page} filter="all" now={now} />);
    expect(screen.getByRole('note')).toHaveTextContent('nothing is sent to you');
    expect(
      screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent),
    ).toEqual(['Today', 'This week', 'Earlier']);
    expect(screen.getByRole('link', { name: 'Northlight Pictures replied' })).toHaveAttribute(
      'href',
      '/messages/con-1',
    );
    expect(screen.getByText('Message · Unread')).toBeInTheDocument();
    // Informational notices are text, not links.
    expect(
      screen.queryByRole('link', { name: 'Your email address was confirmed' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('shows only unread when asked, with the count on the filter', () => {
    render(<NotificationList page={page} filter="unread" now={now} />);
    expect(screen.getByRole('link', { name: 'Unread (1)' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.queryByText('Closing soon: Mentorship programme')).not.toBeInTheDocument();
  });

  it('has empty states and always offers the settings', () => {
    render(<NotificationList page={{ viewer, notifications: [] }} filter="all" now={now} />);
    expect(screen.getByRole('heading', { name: 'No notifications yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Notification settings' })).toHaveAttribute(
      'href',
      '/notifications/settings',
    );
  });

  it('maps every target to a route', () => {
    expect(targetHref({ kind: 'opportunity', id: 'o' })).toBe('/opportunities/o');
    expect(targetHref({ kind: 'person', id: 'p' })).toBe('/people/p');
    expect(targetHref({ kind: 'none' })).toBeNull();
  });
});

describe('NotificationSettings', () => {
  function memory(initial?: OnboardingDraft) {
    const data: { value: unknown } = { value: initial ?? null };
    return {
      storage: {
        read: () => data.value,
        write: (draft: OnboardingDraft) => {
          data.value = JSON.parse(JSON.stringify(draft));
        },
        clear: () => {
          data.value = null;
        },
      },
      saved: () => data.value as OnboardingDraft,
    };
  }

  it('starts from the setup defaults and says nothing is sent', async () => {
    render(<NotificationSettings storage={memory().storage} />);
    expect(await screen.findByRole('checkbox', { name: /Industry news/ })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Messages and connection/ })).toBeChecked();
    expect(screen.getByRole('note')).toHaveTextContent('nothing is sent whatever you choose');
    expect(screen.getByText(/cannot be switched off/)).toBeInTheDocument();
  });

  it('keeps a change made before any setup answers exist', async () => {
    const store = memory();
    render(<NotificationSettings storage={store.storage} />);
    fireEvent.click(await screen.findByRole('checkbox', { name: /Messages and connection/ }));
    await waitFor(() => expect(store.saved()?.notifications.messages).toBe(false));
  });

  it('keeps a change on this device, alongside the setup answers', async () => {
    const store = memory({ ...emptyOnboarding(), intents: ['showcase'] });
    render(<NotificationSettings storage={store.storage} />);
    fireEvent.click(await screen.findByRole('checkbox', { name: /Industry news/ }));
    await waitFor(() => expect(store.saved().notifications.news).toBe(true));
    expect(store.saved().intents).toEqual(['showcase']);
  });
});
