import type { OrganizationInbox, OrganizationThread, WorkspaceReport } from '@film/contracts';
import { seatRolePermissions, type SeatRole } from '@film/domain';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InboxRestricted, ThreadList, ThreadView } from './OrgInbox';
import { ReportsRestricted, ReportView } from './Reports';

const now = new Date('2026-12-21T12:00:00.000Z');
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
  lastMessageAt: '2026-12-21T09:00:00.000Z',
  preview: 'Thank you, that is great news.',
  messages: 2,
};
const request = {
  ...application,
  id: 'th-2',
  person: { name: 'Jordan Mensah', headline: 'Actor and comedian', profileId: 'mem-jordan' },
  topic: { kind: 'enquiry' as const, title: 'Introduction' },
  status: 'request_pending' as const,
  lastMessageAt: '2026-12-21T11:00:00.000Z',
  preview: 'Hello Jordan, I work at Harbor Lane Casting.',
  messages: 1,
};
const inbox = (
  viewingAs: SeatRole = 'admin',
  threads = [request, application],
): OrganizationInbox => ({
  ...context(viewingAs),
  threads,
});

describe('ThreadList', () => {
  it('puts what needs a reply first and keeps the viewpoint in links', () => {
    render(<ThreadList inbox={inbox('recruiter')} filter="all" now={now} />);
    const rows = within(screen.getByRole('list', { name: 'Conversations' }));
    const links = rows.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Amara Okafor', 'Jordan Mensah']);
    expect(links[0]).toHaveAttribute('href', '/workspace/org-harbor-lane/inbox/th-1?as=recruiter');
    expect(rows.getByText('Needs a reply')).toBeInTheDocument();
    expect(rows.getByText('Request not answered yet')).toBeInTheDocument();
    expect(rows.getAllByText('Handled by Ben Foster')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'All (2)' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Requests (1)' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/inbox?filter=request_pending&as=recruiter',
    );
  });

  it('filters, explains an empty filter, and offers no way to write', () => {
    const { unmount } = render(<ThreadList inbox={inbox()} filter="request_pending" now={now} />);
    expect(
      screen.getByRole('list', { name: 'Conversations' }).querySelectorAll('li.row'),
    ).toHaveLength(1);
    unmount();
    render(<ThreadList inbox={inbox()} filter="closed" now={now} />);
    expect(screen.getByRole('heading', { name: 'No closed conversations' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      /belong to the organization.*no contact details.*nothing can be sent here/i,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

describe('ThreadView', () => {
  const detail = (thread: typeof application | typeof request): OrganizationThread => ({
    ...context('admin'),
    thread,
    messages: [
      {
        id: 'm1',
        from: 'organization',
        author: 'Ben Foster',
        body: 'Hello, thank you for applying.',
        sentAt: '2026-12-20T10:05:00.000Z',
      },
      ...(thread.messages > 1
        ? [
            {
              id: 'm2',
              from: 'person' as const,
              author: thread.person.name,
              body: 'Thank you, that is great news.',
              sentAt: '2026-12-21T09:00:00.000Z',
            },
          ]
        : []),
    ],
  });

  it('shows who wrote each message for the organization, by day, with no reply box', () => {
    render(<ThreadView detail={detail(application)} now={now} />);
    expect(screen.getByText('Ben Foster, for Harbor Lane Casting')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Yesterday' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Today' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Application to Lead role' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings/opp-1/applicants/apl-3',
    );
    expect(screen.getByRole('link', { name: 'Public profile of Amara Okafor' })).toHaveAttribute(
      'href',
      '/people/mem-amara',
    );
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('explains a request the person has not accepted', () => {
    render(<ThreadView detail={detail(request)} now={now} />);
    expect(screen.getByText(/this first message is a request/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Application to/ })).not.toBeInTheDocument();
  });
});

describe('ReportView', () => {
  const report: WorkspaceReport = {
    ...context('admin'),
    generatedAt: '2026-12-21T11:00:00.000Z',
    totals: {
      listings: 2,
      applications: 24,
      awaiting: 9,
      reviewed: 7,
      shortlisted: 4,
      declined: 4,
    },
    listings: [
      {
        listingId: 'opp-1',
        title: 'Lead role',
        state: 'published',
        applications: 24,
        awaiting: 9,
        reviewed: 7,
        shortlisted: 4,
        declined: 4,
      },
      {
        listingId: 'opp-2',
        title: 'Background artists',
        state: 'closed',
        applications: 0,
        awaiting: 0,
        reviewed: 0,
        shortlisted: 0,
        declined: 0,
      },
    ],
  };

  it('shows totals and one labelled row per listing, linked to its applicants', () => {
    render(<ReportView report={report} now={now} />);
    expect(screen.getByText('Applications received').previousSibling).toHaveTextContent('24');
    expect(screen.getByText('Looked at', { selector: 'span' }).previousSibling).toHaveTextContent(
      '63%',
    );
    const table = within(screen.getByRole('table'));
    expect(table.getAllByRole('columnheader')).toHaveLength(8);
    const lead = within(table.getByRole('row', { name: /Lead role/ }));
    expect(lead.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'Published',
      '24',
      '9',
      '7',
      '4',
      '4',
      '63%',
    ]);
    expect(lead.getByRole('link', { name: 'Lead role' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings/opp-1/applicants',
    );
    expect(
      within(table.getByRole('row', { name: /Background artists/ })).getByText('No applications'),
    ).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(/never name an applicant/);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('explains an organization with nothing published', () => {
    render(
      <ReportView
        report={{
          ...report,
          listings: [],
          totals: {
            listings: 0,
            applications: 0,
            awaiting: 0,
            reviewed: 0,
            shortlisted: 0,
            declined: 0,
          },
        }}
        now={now}
      />,
    );
    expect(screen.getByText(/No published listings yet/)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});

describe('restricted seats', () => {
  it('tells a Reviewer the inbox is not theirs, and a Recruiter the same for reports', () => {
    const { unmount } = render(<InboxRestricted viewingAs="reviewer" />);
    expect(
      screen.getByText(/A Reviewer seat does not include the organization inbox/),
    ).toBeInTheDocument();
    unmount();
    render(<ReportsRestricted viewingAs="recruiter" />);
    expect(screen.getByText(/A Recruiter seat does not include reports/)).toBeInTheDocument();
  });
});
