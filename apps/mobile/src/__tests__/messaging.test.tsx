// Messages and notifications (slice 7).
import type {
  SampleConversationResult,
  SampleInboxResult,
  SampleNotificationsResult,
} from '@film/contracts';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { targetRoute } from '../messaging';
import { createMemoryOnboardingStore } from '../onboarding';
import { ConversationScreen } from '../screens/ConversationScreen';
import { MessagesScreen } from '../screens/MessagesScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
beforeEach(() => mockPush.mockClear());

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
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
  ...dale,
  id: 'mem-amara',
  name: 'Amara Okafor',
  verified: true,
  profileId: 'mem-amara',
};

const active = {
  id: 'con-1',
  kind: 'opportunity' as const,
  status: 'active' as const,
  with: northlight,
  context: { label: 'Pitch decks wanted', opportunityId: 'opp-1' },
  preview: 'We enjoyed the deck',
  lastMessageAt: hoursAgo(2),
  unread: 1,
  synthetic: true as const,
};
const read = {
  ...active,
  id: 'con-2',
  with: amara,
  context: undefined,
  unread: 0,
  kind: 'direct' as const,
};
const requested = {
  ...read,
  id: 'req-1',
  status: 'request' as const,
  with: dale,
  preview: 'Email me the full script',
  unread: 1,
};
const inbox: SampleInboxResult = {
  ok: true,
  inbox: { viewer, conversations: [active, read, requested] },
};
const message = (id: string, from: 'me' | 'them', body: string) => ({
  id,
  from,
  senderName: from === 'me' ? 'Lena Park' : 'Other',
  sentAt: hoursAgo(1),
  body,
});

describe('MessagesScreen', () => {
  it('shows a fictional inbox without requests, and says nothing can be sent', async () => {
    await render(<MessagesScreen load={async () => inbox} />);
    expect(await screen.findByText(/Messaging is not switched on/)).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Northlight Pictures/ })).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('About an opportunity. Verified. 1 unread. Re: Pitch decks wanted'),
    );
    expect(screen.getByRole('link', { name: /^Amara Okafor/ })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /^Dale Mercer/ })).toBeNull();
    expect(screen.queryByPlaceholderText(/./)).toBeNull();
  });

  it('filters to unread and to requests, with counts on the filters', async () => {
    await render(<MessagesScreen load={async () => inbox} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Unread (1)' }));
    expect(screen.queryByRole('link', { name: /^Amara Okafor/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Requests (1)' }));
    expect(screen.getByRole('button', { name: 'Requests (1)' })).toBeSelected();
    expect(screen.getByRole('link', { name: /^Dale Mercer/ })).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('Not verified'),
    );
    expect(screen.getByText(/They can send one message/)).toBeOnTheScreen();
  });

  it('opens a conversation', async () => {
    await render(<MessagesScreen load={async () => inbox} />);
    await fireEvent.press(await screen.findByRole('link', { name: /^Northlight Pictures/ }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/messages/[id]', params: { id: 'con-1' } });
  });

  it('has an empty state per filter', async () => {
    await render(
      <MessagesScreen load={async () => ({ ok: true, inbox: { viewer, conversations: [] } })} />,
    );
    expect(await screen.findByText('No conversations yet')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Requests' }));
    expect(screen.getByText('No message requests')).toBeOnTheScreen();
  });

  it('shows the plain empty state when demonstration content is off', async () => {
    await render(<MessagesScreen load={async () => ({ ok: false, reason: 'not_found' })} />);
    expect(await screen.findByText('No conversations yet')).toBeOnTheScreen();
    expect(screen.queryByText(/Demonstration inbox/)).toBeNull();
  });

  it('offers a retry when loading fails', async () => {
    const load = jest
      .fn<Promise<SampleInboxResult>, []>()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce(inbox);
    await render(<MessagesScreen load={load} />);
    expect(await screen.findByText("We couldn't load your messages")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: /^Northlight Pictures/ })).toBeOnTheScreen();
  });
});

describe('ConversationScreen', () => {
  const handlers = { onBack: jest.fn(), onOpenProfile: jest.fn(), onOpenOpportunity: jest.fn() };
  const found = (conversation: object): SampleConversationResult =>
    ({ ok: true, conversation }) as SampleConversationResult;

  it('shows the messages, with "You" for the member, and no way to reply', async () => {
    const load = jest.fn(async () =>
      found({
        ...active,
        messages: [
          message('m1', 'me', 'I have submitted the deck.'),
          message('m2', 'them', 'Thanks.'),
        ],
      }),
    );
    await render(<ConversationScreen id="con-1" load={load} {...handlers} />);
    expect(await screen.findByRole('header', { name: 'Northlight Pictures' })).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith('con-1');
    const messages = screen.getAllByTestId('message');
    expect(messages[0]).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/^You, \d\d:\d\d UTC\. I have submitted the deck\.$/),
    );
    expect(messages[1]).toHaveProp('accessibilityLabel', expect.stringMatching(/^Other, /));
    expect(screen.getByText('Replying is not available yet')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
    await fireEvent.press(screen.getByRole('link', { name: 'Re: Pitch decks wanted' }));
    expect(handlers.onOpenOpportunity).toHaveBeenCalledWith('opp-1');
  });

  it('a request from an unverified person carries a warning and cannot be accepted', async () => {
    await render(
      <ConversationScreen
        id="req-1"
        load={async () => found({ ...requested, messages: [message('m1', 'them', 'Send a fee.')] })}
        {...handlers}
      />,
    );
    expect(await screen.findByText('You are not connected to Dale Mercer')).toBeOnTheScreen();
    expect(screen.getByText(/Never pay a fee to have your work read/)).toBeOnTheScreen();
    expect(screen.getByText('Accepting and declining is not available yet')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link', { name: 'View profile' })).toBeNull();
  });

  it('links to the profile of someone who has one', async () => {
    await render(
      <ConversationScreen
        id="con-2"
        load={async () => found({ ...read, messages: [message('m1', 'them', 'Hello')] })}
        {...handlers}
      />,
    );
    await fireEvent.press(await screen.findByRole('link', { name: 'View profile' }));
    expect(handlers.onOpenProfile).toHaveBeenCalledWith('mem-amara');
  });

  it('says so when the conversation does not exist, with a way back', async () => {
    await render(
      <ConversationScreen
        id="nope"
        load={async () => ({ ok: false, reason: 'not_found' })}
        {...handlers}
      />,
    );
    expect(await screen.findByText("This conversation isn't available")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to Messages' }));
    expect(handlers.onBack).toHaveBeenCalled();
  });
});

describe('NotificationsScreen', () => {
  const page: SampleNotificationsResult = {
    ok: true,
    page: {
      viewer,
      notifications: [
        {
          id: 'n1',
          kind: 'message',
          title: 'Northlight Pictures replied',
          body: 'About your pitch deck.',
          at: hoursAgo(0.1),
          read: false,
          target: { kind: 'conversation', id: 'con-1' },
          synthetic: true,
        },
        {
          id: 'n2',
          kind: 'account',
          title: 'Your email address was confirmed',
          body: 'If this was not you, contact the agency.',
          at: hoursAgo(24 * 30),
          read: true,
          target: { kind: 'none' },
          synthetic: true,
        },
      ],
    },
  };

  it('groups notifications and opens what each is about', async () => {
    await render(<NotificationsScreen load={async () => page} />);
    expect(await screen.findByText(/cannot be marked as read/)).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Earlier' })).toBeOnTheScreen();
    const reply = screen.getByRole('link', { name: /^Northlight Pictures replied/ });
    expect(reply).toHaveProp('accessibilityLabel', expect.stringContaining('Message. Unread'));
    await fireEvent.press(reply);
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/messages/[id]', params: { id: 'con-1' } });
    // Informational notices are not links.
    expect(screen.queryByRole('link', { name: /^Your email address/ })).toBeNull();
    expect(screen.getByLabelText(/^Your email address was confirmed/)).toBeOnTheScreen();
  });

  it('filters to unread and reaches the settings', async () => {
    await render(<NotificationsScreen load={async () => page} />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Unread (1)' }));
    expect(screen.queryByLabelText(/^Your email address was confirmed/)).toBeNull();
    await fireEvent.press(screen.getByRole('link', { name: /^Notification settings/ }));
    expect(mockPush).toHaveBeenCalledWith('/notification-settings');
  });

  it('keeps the plain empty state and the settings when demonstration content is off', async () => {
    await render(<NotificationsScreen load={async () => ({ ok: false, reason: 'not_found' })} />);
    expect(await screen.findByText('No notifications yet')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Notification settings/ })).toBeOnTheScreen();
  });

  it('maps every target to a screen', () => {
    expect(targetRoute({ kind: 'opportunity', id: 'o' })).toEqual({
      pathname: '/opportunity/[id]',
      params: { id: 'o' },
    });
    expect(targetRoute({ kind: 'person', id: 'p' })).toEqual({
      pathname: '/people/[id]',
      params: { id: 'p' },
    });
    expect(targetRoute({ kind: 'none' })).toBeNull();
  });
});

describe('NotificationSettingsScreen', () => {
  it('starts from the setup defaults, keeps a change, and says nothing is sent', async () => {
    const store = createMemoryOnboardingStore();
    await render(<NotificationSettingsScreen store={store} />);
    expect(screen.getByText(/nothing is sent whatever you choose/)).toBeOnTheScreen();
    const news = screen.getByRole('checkbox', { name: /Industry news/ });
    expect(news).not.toBeChecked();
    await fireEvent.press(news);
    expect(store.get().notifications.news).toBe(true);
    expect(screen.getByText(/cannot be switched off/)).toBeOnTheScreen();
  });
});
