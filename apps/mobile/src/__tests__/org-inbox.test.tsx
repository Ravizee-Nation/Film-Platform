// Organization inbox (slice 11).
import type {
  OrganizationInbox,
  OrganizationThread,
  SampleOrganizationInboxResult,
  SampleOrganizationThreadResult,
} from '@film/contracts';
import { seatRolePermissions, type SeatRole } from '@film/domain';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { OrgInboxScreen } from '../screens/OrgInboxScreen';
import { OrgThreadScreen } from '../screens/OrgThreadScreen';

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const context = (viewingAs: SeatRole) => ({
  viewer: { name: 'Maya Collins' },
  organization: { id: 'org-harbor-lane', name: 'Harbor Lane Casting', verified: true },
  seat: 'admin' as const,
  viewingAs,
  permissions: [...seatRolePermissions[viewingAs]],
  synthetic: true as const,
});
const application = {
  id: 'th-1',
  person: { name: 'Amara Okafor', headline: 'Actor and voice artist', profileId: 'mem-amara' },
  topic: {
    kind: 'application' as const,
    title: 'Lead role',
    listingId: 'opp-1',
    applicantId: 'apl-3',
  },
  status: 'needs_reply' as const,
  handledBy: 'Ben Foster',
  lastMessageAt: hoursAgo(3),
  preview: 'Thank you, that is great news.',
  messages: 2,
};
const request = {
  ...application,
  id: 'th-2',
  person: { name: 'Jordan Mensah', headline: 'Actor and comedian', profileId: null },
  topic: { kind: 'enquiry' as const, title: 'Introduction' },
  status: 'request_pending' as const,
  lastMessageAt: hoursAgo(1),
  preview: 'Hello Jordan.',
  messages: 1,
};
const inbox = (threads = [request, application]): OrganizationInbox => ({
  ...context('admin'),
  threads,
});
const detail = (thread: typeof application | typeof request): OrganizationThread => ({
  ...context('admin'),
  thread,
  messages: [
    {
      id: 'm1',
      from: 'organization',
      author: 'Ben Foster',
      body: 'Hello, thank you for applying.',
      sentAt: hoursAgo(30),
    },
    ...(thread.messages > 1
      ? [
          {
            id: 'm2',
            from: 'person' as const,
            author: thread.person.name,
            body: 'Thank you, that is great news.',
            sentAt: hoursAgo(3),
          },
        ]
      : []),
  ],
});

describe('OrgInboxScreen', () => {
  const handlers = { onBack: jest.fn(), onOpenThread: jest.fn() };
  beforeEach(() => Object.values(handlers).forEach((handler) => handler.mockClear()));

  it('lists conversations with what needs a reply first, filters them and opens one', async () => {
    const load = jest.fn(async (): Promise<SampleOrganizationInboxResult> => ({
      ok: true,
      inbox: inbox(),
    }));
    await render(
      <OrgInboxScreen organizationId="org-harbor-lane" as="recruiter" load={load} {...handlers} />,
    );
    expect(await screen.findByText('Harbor Lane Casting')).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith('org-harbor-lane', 'recruiter');
    expect(screen.getByText(/nothing can be sent here/)).toBeOnTheScreen();
    const rows = screen.getAllByRole('link');
    expect(rows[0]).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/^Amara Okafor\. Needs a reply/),
    );
    expect(screen.getByText('All (2)')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Requests (1)'));
    expect(screen.queryByRole('link', { name: /Amara Okafor/ })).toBeNull();
    await fireEvent.press(
      screen.getByRole('link', { name: /Jordan Mensah.*Request not answered yet/ }),
    );
    expect(handlers.onOpenThread).toHaveBeenCalledWith('th-2');
    await fireEvent.press(screen.getByText('Closed (0)'));
    expect(screen.getByText('No closed conversations')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^(Reply|Send|Close|New message)$/ })).toBeNull();
  });

  it('explains a seat without the inbox and a failed load', async () => {
    const first = await render(
      <OrgInboxScreen
        organizationId="o"
        load={async () => ({ ok: false, reason: 'not_found' })}
        {...handlers}
      />,
    );
    expect(await screen.findByText('Inbox not found')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(handlers.onBack).toHaveBeenCalled();
    await first.unmount();

    let calls = 0;
    await render(
      <OrgInboxScreen
        organizationId="o"
        load={async () =>
          ++calls === 1 ? { ok: false, reason: 'unavailable' } : { ok: true, inbox: inbox() }
        }
        {...handlers}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('All (2)')).toBeOnTheScreen();
  });
});

describe('OrgThreadScreen', () => {
  const handlers = { onBack: jest.fn(), onOpenProfile: jest.fn(), onOpenApplication: jest.fn() };
  beforeEach(() => Object.values(handlers).forEach((handler) => handler.mockClear()));
  const props = { organizationId: 'org-harbor-lane', threadId: 'th-1' };

  it('shows who wrote for the organization and leads to the application and profile', async () => {
    const load = jest.fn(async (): Promise<SampleOrganizationThreadResult> => ({
      ok: true,
      detail: detail(application),
    }));
    await render(<OrgThreadScreen {...props} load={load} {...handlers} />);
    expect(await screen.findByText('Amara Okafor')).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith('org-harbor-lane', 'th-1', undefined);
    const messages = screen.getAllByTestId('message');
    expect(messages).toHaveLength(2);
    expect(messages[0]).toHaveProp(
      'accessibilityLabel',
      expect.stringMatching(/^Ben Foster, for Harbor Lane Casting, \d\d:\d\d UTC\. Hello/),
    );
    await fireEvent.press(screen.getByRole('link', { name: 'Application to Lead role' }));
    expect(handlers.onOpenApplication).toHaveBeenCalledWith('opp-1', 'apl-3');
    await fireEvent.press(screen.getByRole('link', { name: 'Public profile' }));
    expect(handlers.onOpenProfile).toHaveBeenCalledWith('mem-amara');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('explains a request, a missing conversation and a failed load', async () => {
    const first = await render(
      <OrgThreadScreen
        {...props}
        load={async () => ({ ok: true, detail: detail(request) })}
        {...handlers}
      />,
    );
    expect(await screen.findByText(/this first message is a request/)).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /Application to/ })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Public profile' })).toBeNull();
    await first.unmount();

    const second = await render(
      <OrgThreadScreen
        {...props}
        load={async () => ({ ok: false, reason: 'not_found' })}
        {...handlers}
      />,
    );
    expect(await screen.findByText('Conversation not found')).toBeOnTheScreen();
    await second.unmount();

    await render(
      <OrgThreadScreen
        {...props}
        load={async () => ({ ok: false, reason: 'unavailable' })}
        {...handlers}
      />,
    );
    expect(await screen.findByText("We couldn't load this conversation")).toBeOnTheScreen();
  });
});
