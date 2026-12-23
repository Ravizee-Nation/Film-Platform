import type {
  AuditEntry,
  ContentReport,
  ListingReviewCase,
  MemberAccount,
  Announcement,
  MemberAccountDetail,
  StaffCase,
  PartnerOrganizationDetail,
  RightsComplaint,
  SubmissionFlag,
  VerificationCase,
} from '@film/contracts';
import { rolePermissions } from '@film/domain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DecisionState } from '../lib/actions';
import { builtModules } from '../lib/modules';
import { AdminNav } from './AdminNav';
import { AuditTable, formatAuditTime } from './AuditTable';
import { ListingReviewCard } from './ListingReviewCard';
import { AnnouncementCard, AnnouncementComposer } from './Announcements';
import { InsightGroups, RoleTable, SettingsGroups, StaffTable, SystemChecks } from './Governance';
import { OverviewTable } from './OverviewTable';
import { StaffCaseCard } from './StaffCaseCard';
import { RightsComplaintCard } from './RightsComplaintCard';
import { SeatRemovalCard } from './SeatRemovalCard';
import { OrganizationsTable, SeatsTable } from './Seats';
import { PeopleSearch, PeopleTable, PersonSummary } from './People';
import { PersonActionCard } from './PersonActionCard';
import { ReportCard } from './ReportCard';
import { FailureState } from './States';
import { SubmissionFlagCard } from './SubmissionFlagCard';
import { VerificationCaseCard } from './VerificationCaseCard';

const pathname = vi.hoisted(() => ({ value: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

describe('AdminNav', () => {
  it('an analyst sees only Overview, Insights and System health', () => {
    render(<AdminNav permissions={rolePermissions.analyst} built={builtModules} />);
    const nav = screen.getByRole('navigation', { name: 'Admin' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Overview', 'Insights', 'System health']);
  });

  it('marks a module that has no screen yet as planned', () => {
    render(<AdminNav permissions={rolePermissions.analyst} built={['overview']} />);
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Overview',
      'InsightsPlanned',
      'System healthPlanned',
    ]);
  });

  it('only the owner sees Roles and access and Settings', () => {
    const { unmount } = render(
      <AdminNav permissions={rolePermissions.administrator} built={builtModules} />,
    );
    expect(screen.queryByRole('link', { name: /Roles and access/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /^Settings/ })).toBeNull();
    unmount();
    render(<AdminNav permissions={rolePermissions.owner} built={builtModules} />);
    expect(screen.getByRole('link', { name: /Roles and access/ })).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(18);
  });

  it('groups modules under headings and marks the current page', () => {
    pathname.value = '/verification';
    render(<AdminNav permissions={rolePermissions.verification_officer} built={builtModules} />);
    const partners = screen.getByRole('list', { name: 'Partners' });
    expect(
      within(partners)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Verification', 'Seats and subscriptions', 'Partner status', 'Listing approvals']);
    expect(screen.getByRole('link', { name: 'Verification' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current');
  });

  it('with no permissions there is nothing to navigate to', () => {
    render(<AdminNav permissions={[]} built={builtModules} />);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });
});

describe('OverviewTable', () => {
  const queues = [
    {
      module: 'verification',
      label: 'Organizations awaiting verification',
      waiting: 4,
      oldestHours: 52,
      targetHours: 48,
    },
    { module: 'reports', label: 'Reports to review', waiting: 9, oldestHours: 5, targetHours: 12 },
    { module: 'ip', label: 'Rights complaints', waiting: 0, oldestHours: 0, targetHours: 72 },
  ];

  it('states in words whether each queue is within target, over target or clear', () => {
    render(<OverviewTable queues={queues} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(within(rows[0]!).getByRole('rowheader')).toHaveTextContent(
      'Organizations awaiting verification',
    );
    expect(rows[0]).toHaveTextContent('2d 4h');
    expect(rows[0]).toHaveTextContent('Over target');
    expect(rows[1]).toHaveTextContent('Within target');
    expect(rows[2]).toHaveTextContent('Clear');
    expect(within(rows[0]!).getByRole('link')).toHaveAttribute('href', '/verification');
  });

  it('explains an empty overview', () => {
    render(<OverviewTable queues={[]} />);
    expect(screen.getByRole('heading', { name: 'No queues for your role' })).toBeInTheDocument();
  });
});

const NOW = Date.parse('2026-12-10T12:00:00.000Z');
const pendingCase: VerificationCase = {
  id: 'vc-1',
  organization: {
    id: 'org-1',
    name: 'Northlight Pictures',
    kind: 'Studio',
    location: 'Manchester',
  },
  submittedAt: '2026-12-08T08:00:00.000Z',
  status: 'pending',
  checks: [
    { name: 'Company record', result: 'pass', note: 'Active company.' },
    { name: 'Email domain', result: 'fail', note: 'Personal address used.' },
    { name: 'Credits', result: 'warn', note: 'Two of three confirmed.' },
  ],
  synthetic: true,
};

describe('VerificationCaseCard', () => {
  it('shows the organization, how long it has waited against the target, and each check in words', () => {
    render(<VerificationCaseCard item={pendingCase} now={NOW} targetHours={48} decide={vi.fn()} />);
    const card = screen.getByRole('article', { name: 'Northlight Pictures' });
    expect(card).toHaveTextContent('Waiting 2d 4h · over target');
    const checks = within(
      within(card).getByRole('list', { name: 'Automatic checks' }),
    ).getAllByRole('listitem');
    expect(checks.map((li) => li.textContent)).toEqual([
      'PassedCompany record. Active company.',
      'FailedEmail domain. Personal address used.',
      'Needs a lookCredits. Two of three confirmed.',
    ]);
  });

  it('the decision form requires a choice and a reason of at least 10 characters', () => {
    render(<VerificationCaseCard item={pendingCase} now={NOW} targetHours={48} decide={vi.fn()} />);
    expect(screen.getByRole('group', { name: 'Decision' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Approve' })).toBeRequired();
    const reason = screen.getByLabelText(/Reason \(required/);
    expect(reason).toBeRequired();
    expect(reason).toHaveAttribute('minlength', '10');
    expect(reason).toHaveAccessibleDescription(/At least 10 characters/);
  });

  it('submits the case, decision and reason, then confirms the outcome', async () => {
    const decide = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toEqual({
          caseId: 'vc-1',
          decision: 'approve',
          reason: 'Company record and domain verified.',
        });
        return {
          status: 'done',
          message: 'Northlight Pictures approved. The decision is in the audit log.',
        };
      },
    );
    render(<VerificationCaseCard item={pendingCase} now={NOW} targetHours={48} decide={decide} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Approve' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Company record and domain verified.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Northlight Pictures approved');
    expect(decide).toHaveBeenCalledTimes(1);
  });

  it("shows the server's refusal as an alert and keeps the form", async () => {
    const decide = vi.fn(async (): Promise<DecisionState> => ({
      status: 'error',
      message: 'Someone has already decided this case. Reload to see the outcome.',
    }));
    render(<VerificationCaseCard item={pendingCase} now={NOW} targetHours={48} decide={decide} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Deny' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Domain does not match.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('already decided');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Record decision' })).toBeEnabled(),
    );
  });

  it('a decided case shows who decided and offers no form', () => {
    render(
      <VerificationCaseCard
        item={{ ...pendingCase, status: 'denied', decidedBy: 'Theo Lindqvist' }}
        now={NOW}
        targetHours={48}
        decide={vi.fn()}
      />,
    );
    expect(screen.getByText('Denied by Theo Lindqvist')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Record decision' })).toBeNull();
  });
});

const pendingListing: ListingReviewCase = {
  id: 'lr-1',
  listing: {
    id: 'lst-1',
    title: 'Background artists for a market scene',
    kind: 'Casting call',
    location: 'Liverpool',
    pay: '£110 per day',
    summary: 'Forty background artists for two shoot days.',
  },
  organization: { id: 'org-1', name: 'Harbor Lane Casting', verified: true },
  submittedBy: 'Ben Foster',
  submittedAt: '2026-12-09T10:00:00.000Z',
  status: 'pending',
  checks: [{ name: 'Pay', result: 'pass', note: 'A day rate is stated.' }],
  synthetic: true,
};

describe('ListingReviewCard', () => {
  it('shows the listing as written, who sent it, its checks and how long it has waited', () => {
    render(<ListingReviewCard item={pendingListing} now={NOW} targetHours={24} decide={vi.fn()} />);
    const card = screen.getByRole('article', { name: 'Background artists for a market scene' });
    expect(card).toHaveTextContent('Casting call · Harbor Lane Casting · Liverpool');
    expect(card).toHaveTextContent('Waiting 1d 2h · over target');
    expect(card).toHaveTextContent('Forty background artists for two shoot days.');
    expect(within(card).getByText('Pay').nextElementSibling).toHaveTextContent('£110 per day');
    expect(within(card).getByText('Organization').nextElementSibling).toHaveTextContent('Verified');
    expect(within(card).getByText('Sent by').nextElementSibling).toHaveTextContent('Ben Foster');
    expect(within(card).getByRole('list', { name: 'Automatic checks' })).toHaveTextContent(
      'PassedPay. A day rate is stated.',
    );
  });

  it('offers approve, request changes and reject, each needing a reason', () => {
    render(<ListingReviewCard item={pendingListing} now={NOW} targetHours={24} decide={vi.fn()} />);
    expect(
      within(screen.getByRole('group', { name: 'Decision' }))
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('value')),
    ).toEqual(['approve', 'request_changes', 'reject']);
    expect(screen.getByLabelText(/Reason \(required/)).toBeRequired();
    expect(screen.getByLabelText(/Reason \(required/)).toHaveAccessibleDescription(
      /The organization sees this reason/,
    );
  });

  it('does not offer approval for an unverified organization, and says why', () => {
    render(
      <ListingReviewCard
        item={{
          ...pendingListing,
          organization: { id: 'org-2', name: 'Asante Films', verified: false },
        }}
        now={NOW}
        targetHours={24}
        decide={vi.fn()}
      />,
    );
    expect(screen.queryByRole('radio', { name: 'Approve' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Request changes' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('Asante Films is not verified yet');
    expect(screen.getByText('Organization').nextElementSibling).toHaveTextContent('Not verified');
  });

  it('submits the case, decision and reason, then confirms the outcome', async () => {
    const decide = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toEqual({
          caseId: 'lr-1',
          decision: 'request_changes',
          reason: 'Please state the shoot dates.',
        });
        return { status: 'done', message: 'Sent back for changes.' };
      },
    );
    render(<ListingReviewCard item={pendingListing} now={NOW} targetHours={24} decide={decide} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Request changes' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Please state the shoot dates.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Sent back for changes.');
  });

  it.each([
    ['approved', 'Approved by Priya Nair'],
    ['changes_requested', 'Changes requested by Priya Nair'],
    ['rejected', 'Rejected by Priya Nair'],
  ] as const)('a listing that is %s says so in words and offers no form', (status, text) => {
    render(
      <ListingReviewCard
        item={{ ...pendingListing, status, decidedBy: 'Priya Nair' }}
        now={NOW}
        targetHours={24}
        decide={vi.fn()}
      />,
    );
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Record decision' })).toBeNull();
  });
});

const openReport: ContentReport = {
  id: 'rp-1',
  subject: {
    type: 'message',
    id: 'msg-1',
    label: 'Message from Victor Hale',
    author: 'Victor Hale',
    excerpt: 'Come to my flat on Saturday evening.',
  },
  category: 'unsafe',
  reportCount: 1,
  reporterNote: 'Asked me to meet alone at a private address.',
  firstReportedAt: '2026-12-10T05:00:00.000Z',
  status: 'open',
  synthetic: true,
};

describe('ReportCard', () => {
  it('shows what was reported, why, and how many people reported it, never who', () => {
    render(<ReportCard item={openReport} now={NOW} targetHours={12} decide={vi.fn()} />);
    const card = screen.getByRole('article', { name: 'Message from Victor Hale' });
    expect(card).toHaveTextContent(
      'Message · Unsafe or inappropriate request · reported by 1 person',
    );
    expect(card).toHaveTextContent('Waiting 7h');
    expect(card).not.toHaveTextContent('over target');
    expect(within(card).getByRole('blockquote', { name: 'Reported content' })).toHaveTextContent(
      'Come to my flat on Saturday evening.',
    );
    expect(card).toHaveTextContent('Asked me to meet alone at a private address.');
    expect(card).toHaveTextContent('The rest of the conversation is not open to moderators.');
  });

  it('counts several reporters and leaves out the conversation note for other content', () => {
    render(
      <ReportCard
        item={{
          ...openReport,
          reportCount: 6,
          category: 'scam',
          subject: { ...openReport.subject, type: 'post', label: 'Post by Callum Reyes' },
        }}
        now={NOW}
        targetHours={12}
        decide={vi.fn()}
      />,
    );
    const card = screen.getByRole('article', { name: 'Post by Callum Reyes' });
    expect(card).toHaveTextContent('Post · Scam or request for money · reported by 6 people');
    expect(card).not.toHaveTextContent('rest of the conversation');
  });

  it('offers no action or removal, and submits the choice with its reason', async () => {
    const decide = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toEqual({
          caseId: 'rp-1',
          decision: 'remove',
          reason: 'Unsafe request to meet alone.',
        });
        return { status: 'done', message: 'Message from Victor Hale removed.' };
      },
    );
    render(<ReportCard item={openReport} now={NOW} targetHours={12} decide={decide} />);
    expect(
      within(screen.getByRole('group', { name: 'Decision' }))
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('value')),
    ).toEqual(['dismiss', 'remove']);
    fireEvent.click(screen.getByRole('radio', { name: 'Remove content' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Unsafe request to meet alone.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    expect(await screen.findByRole('status')).toHaveTextContent('removed');
  });

  it("shows the server's refusal as an alert and keeps the form", async () => {
    const decide = vi.fn(async (): Promise<DecisionState> => ({
      status: 'error',
      message: 'Your staff role does not allow this decision.',
    }));
    render(<ReportCard item={openReport} now={NOW} targetHours={12} decide={decide} />);
    fireEvent.click(screen.getByRole('radio', { name: 'No action' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Not against the rules.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('does not allow');
    expect(screen.getByRole('button', { name: 'Record decision' })).toBeInTheDocument();
  });

  it.each([
    ['removed', 'Removed by Noor Haddad'],
    ['dismissed', 'No action by Noor Haddad'],
  ] as const)('a report that is %s says so in words and offers no form', (status, text) => {
    render(
      <ReportCard
        item={{ ...openReport, status, decidedBy: 'Noor Haddad' }}
        now={NOW}
        targetHours={12}
        decide={vi.fn()}
      />,
    );
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Record decision' })).toBeNull();
  });
});

const amara: MemberAccount = {
  id: 'mem-amara',
  name: 'Amara Okafor',
  email: 'a••••@example.test',
  headline: 'Actor and voice artist',
  location: 'London',
  joinedAt: '2026-05-14T12:00:00.000Z',
  status: 'active',
  openReports: 0,
  organizations: [],
  synthetic: true,
};
const callum: MemberAccountDetail = {
  ...amara,
  id: 'mem-callum',
  name: 'Callum Reyes',
  email: 'c••••@example.test',
  headline: 'Casting',
  status: 'restricted',
  openReports: 6,
  organizations: ['Brightway Extras (Owner)'],
  history: [
    {
      at: '2026-12-07T12:00:00.000Z',
      action: 'restrict',
      by: 'Mei Tanaka',
      reason: 'Posts asked applicants to pay.',
    },
    { at: '2026-11-28T12:00:00.000Z', action: 'joined', by: 'Callum Reyes' },
  ],
};

describe('People', () => {
  it('the search is a plain GET form that keeps what was searched', () => {
    render(<PeopleSearch q="okaf" status="restricted" />);
    const form = screen.getByRole('search');
    expect(form).toHaveAttribute('action', '/people');
    expect(form).toHaveAttribute('method', 'get');
    const box = screen.getByRole('searchbox', { name: 'Name, or a whole email address' });
    expect(box).toHaveValue('okaf');
    expect(box).toHaveAttribute('maxlength', '80');
    expect(box).toHaveAccessibleDescription(/Part of an address finds nothing/);
    expect(screen.getByRole('combobox', { name: 'Standing' })).toHaveValue('restricted');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Any',
      'Active',
      'Restricted',
      'Suspended',
    ]);
  });

  it('lists accounts with a masked address, standing in words, and a link to each', () => {
    render(<PeopleTable items={[amara, callum]} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('Amara Okafor');
    expect(rows[0]).toHaveTextContent('a••••@example.test');
    expect(rows[0]).toHaveTextContent('Active');
    expect(rows[1]).toHaveTextContent('Restricted');
    expect(rows[1]).toHaveTextContent('6');
    expect(screen.getByRole('link', { name: 'Amara Okafor' })).toHaveAttribute(
      'href',
      '/people/mem-amara',
    );
  });

  it('explains an empty result and offers a way back', () => {
    render(<PeopleTable items={[]} />);
    expect(screen.getByRole('heading', { name: 'No accounts match' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Clear' })).toHaveAttribute('href', '/people');
  });

  it('an account shows its standing, what that means, and its history with who and why', () => {
    render(<PersonSummary person={callum} />);
    expect(screen.getByText('Standing').nextElementSibling).toHaveTextContent('Restricted');
    expect(
      screen.getByText('Can sign in and read, but cannot post, message, apply or submit work.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Organization seats').nextElementSibling).toHaveTextContent(
      'Brightway Extras (Owner)',
    );
    expect(screen.getByText(/Staff do not see passwords, private messages/)).toBeInTheDocument();
    const rows = within(
      screen.getByRole('table', { name: 'Account history, newest first' }),
    ).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('2026-12-07 12:00 UTC');
    expect(rows[1]).toHaveTextContent('RestrictedMei TanakaPosts asked applicants to pay.');
    expect(rows[2]).toHaveTextContent('JoinedCallum Reyes—');
  });

  it.each([
    ['active', ['restrict', 'suspend']],
    ['restricted', ['suspend', 'reinstate']],
    ['suspended', ['reinstate']],
  ] as const)('a %s account is offered only the actions that apply', (status, actions) => {
    render(<PersonActionCard person={{ ...callum, status }} decide={vi.fn()} />);
    expect(
      within(screen.getByRole('group', { name: 'Action' }))
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('value')),
    ).toEqual([...actions]);
    expect(screen.getByLabelText(/Reason \(required/)).toHaveAccessibleDescription(
      /The member is told this reason/,
    );
  });

  it('submits the person, the action and the reason', async () => {
    const decide = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toEqual({
          caseId: 'mem-callum',
          decision: 'suspend',
          reason: 'Posting continued while restricted.',
        });
        return { status: 'done', message: 'Callum Reyes is now suspended.' };
      },
    );
    render(<PersonActionCard person={callum} decide={decide} />);
    fireEvent.click(screen.getByRole('radio', { name: 'Suspend' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Posting continued while restricted.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record action' }));
    expect(await screen.findByRole('status')).toHaveTextContent('now suspended');
  });
});

const openFlag: SubmissionFlag = {
  id: 'sf-1',
  kind: 'access_after_withdrawal',
  note: 'Withdrawn by the creator two days ago.',
  submission: {
    id: 'sub-1',
    title: 'The Salt Road',
    workType: 'Screenplay',
    creator: 'Priya Shah',
    recipient: 'Northlight Pictures',
    listing: 'Regional stories: open call',
    sentAt: '2026-11-06T12:00:00.000Z',
    seatsWithAccess: 3,
  },
  raisedAt: '2026-12-09T08:00:00.000Z',
  status: 'open',
  synthetic: true,
};

describe('SubmissionFlagCard', () => {
  it('shows who sent what to whom and who can open it, and says the work cannot be opened', () => {
    render(<SubmissionFlagCard item={openFlag} now={NOW} targetHours={24} decide={vi.fn()} />);
    const card = screen.getByRole('article', { name: 'The Salt Road' });
    expect(card).toHaveTextContent('Screenplay · by Priya Shah · sent to Northlight Pictures');
    expect(card).toHaveTextContent('Waiting 1d 4h · over target');
    expect(card).toHaveTextContent('Access kept after withdrawal');
    expect(card).toHaveTextContent('Withdrawn by the creator two days ago.');
    expect(within(card).getByText('Can open it now').nextElementSibling).toHaveTextContent(
      '3 seat holders',
    );
    expect(within(card).getByText('Sent').nextElementSibling).toHaveTextContent('2026-11-06');
    expect(card).toHaveTextContent('You cannot open this work.');
    expect(within(card).queryByRole('link')).toBeNull();
  });

  it('offers ending access or no action, and submits the choice with its reason', async () => {
    const decide = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toEqual({
          caseId: 'sf-1',
          decision: 'end_access',
          reason: 'The creator withdrew this work.',
        });
        return { status: 'done', message: '"The Salt Road": access ended.' };
      },
    );
    render(<SubmissionFlagCard item={openFlag} now={NOW} targetHours={24} decide={decide} />);
    expect(
      within(screen.getByRole('group', { name: 'Decision' }))
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('value')),
    ).toEqual(['end_access', 'no_action']);
    fireEvent.click(screen.getByRole('radio', { name: 'End recipient access' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'The creator withdrew this work.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    expect(await screen.findByRole('status')).toHaveTextContent('access ended');
  });

  it.each([
    ['access_ended', 0, 'Access ended by Mei Tanaka', 'Nobody'],
    ['cleared', 1, 'No action by Mei Tanaka', '1 seat holder'],
  ] as const)('a flag that is %s says so and offers no form', (status, seats, text, who) => {
    render(
      <SubmissionFlagCard
        item={{
          ...openFlag,
          status,
          decidedBy: 'Mei Tanaka',
          submission: { ...openFlag.submission, seatsWithAccess: seats },
        }}
        now={NOW}
        targetHours={24}
        decide={vi.fn()}
      />,
    );
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByText('Can open it now').nextElementSibling).toHaveTextContent(who);
    expect(screen.queryByRole('button', { name: 'Record decision' })).toBeNull();
  });
});

const harbor: PartnerOrganizationDetail = {
  id: 'org-harbor',
  name: 'Harbor Lane Casting',
  kind: 'Casting company',
  verification: 'verified',
  seatLimit: 3,
  seatsUsed: 3,
  synthetic: true,
  seats: [
    {
      id: 's-ruth',
      name: 'Ruth Adeyemi',
      role: 'owner',
      status: 'active',
      since: '2026-09-01T10:00:00.000Z',
    },
    {
      id: 's-ben',
      name: 'Ben Foster',
      role: 'recruiter',
      status: 'active',
      since: '2026-10-01T10:00:00.000Z',
    },
    {
      id: 's-inv',
      name: 'Invitation sent',
      role: 'reviewer',
      status: 'invited',
      since: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 's-old',
      name: 'Isha Patel',
      role: 'reviewer',
      status: 'removed',
      since: '2026-09-15T10:00:00.000Z',
      removedBy: 'Theo Lindqvist',
    },
  ],
};

describe('Seats', () => {
  it('lists organizations with verification in words and seats in use', () => {
    render(
      <OrganizationsTable
        items={[
          harbor,
          { ...harbor, id: 'org-2', name: 'Asante Films', verification: 'pending', seatsUsed: 1 },
        ]}
      />,
    );
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent(
      'Harbor Lane CastingCasting companyVerified3 of 3All seats taken',
    );
    expect(rows[1]).toHaveTextContent('Pending review1 of 3');
    expect(rows[1]).not.toHaveTextContent('All seats taken');
    expect(screen.getByRole('link', { name: 'Harbor Lane Casting' })).toHaveAttribute(
      'href',
      '/seats/org-harbor',
    );
  });

  it('says so when there are no organizations', () => {
    render(<OrganizationsTable items={[]} />);
    expect(
      screen.getByRole('heading', { name: 'No partner organizations yet' }),
    ).toBeInTheDocument();
  });

  it('shows who holds each seat, its role and status, and who removed one', () => {
    render(<SeatsTable organization={harbor} />);
    const table = screen.getByRole('table', { name: 'Seats: 3 of 3 in use' });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('Ruth AdeyemiOwnerActive2026-09-01');
    expect(rows[2]).toHaveTextContent('Invitation sentReviewerInvited');
    expect(rows[3]).toHaveTextContent('Removed by the agencyby Theo Lindqvist');
  });

  it('offers every seat except the only owner and removed ones, and says why', async () => {
    const decide = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toEqual({
          caseId: 'org-harbor',
          decision: 's-ben',
          reason: 'Left the company in November.',
        });
        return { status: 'done', message: 'Ben Foster no longer holds a seat.' };
      },
    );
    render(<SeatRemovalCard organization={harbor} decide={decide} />);
    const group = screen.getByRole('group', { name: 'Seat to remove' });
    expect(
      within(group)
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('value')),
    ).toEqual(['s-ben', 's-inv']);
    expect(screen.getByText(/The only owner seat is not offered/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Ben Foster (Recruiter)' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Left the company in November.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove seat' }));
    expect(await screen.findByRole('status')).toHaveTextContent('no longer holds a seat');
  });

  it('offers an owner once a second active owner exists, and no form when only the owner is left', () => {
    const second = { ...harbor.seats[1]!, id: 's-two', role: 'owner' as const, name: 'Tom Okoro' };
    const { unmount } = render(
      <SeatRemovalCard
        organization={{ ...harbor, seats: [...harbor.seats, second] }}
        decide={vi.fn()}
      />,
    );
    expect(screen.getByRole('radio', { name: 'Ruth Adeyemi (Owner)' })).toBeInTheDocument();
    expect(screen.queryByText(/The only owner seat is not offered/)).toBeNull();
    unmount();
    render(
      <SeatRemovalCard organization={{ ...harbor, seats: [harbor.seats[0]!] }} decide={vi.fn()} />,
    );
    expect(screen.getByRole('heading', { name: 'No seat can be removed' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove seat' })).toBeNull();
  });
});

const complaint: RightsComplaint = {
  id: 'rc-1',
  claimType: 'likeness',
  complainant: { name: 'Amara Okafor', capacity: 'owner', statementConfirmed: true },
  subject: {
    type: 'listing',
    id: 'lst-1',
    label: 'Listing "Extras for an evening shoot"',
    postedBy: 'Brightway Extras',
  },
  claimedWork: 'My headshot.',
  description: 'The listing uses my headshot without asking.',
  receivedAt: '2026-12-09T08:00:00.000Z',
  status: 'open',
  synthetic: true,
};

describe('RightsComplaintCard', () => {
  it('shows the claim, the item and who complained, never contact details', () => {
    render(<RightsComplaintCard item={complaint} now={NOW} targetHours={72} decide={vi.fn()} />);
    const card = screen.getByRole('article', { name: 'Listing "Extras for an evening shoot"' });
    expect(card).toHaveTextContent('Name, image or voice · Listing · posted by Brightway Extras');
    expect(within(card).getByText('Complaint from').nextElementSibling).toHaveTextContent(
      'Amara Okafor, the rights holder',
    );
    expect(within(card).getByText('Statement').nextElementSibling).toHaveTextContent('Confirmed');
    expect(card).toHaveTextContent('My headshot.');
    expect(card).toHaveTextContent('Contact details are held on file and are not shown here.');
    expect(
      within(screen.getByRole('group', { name: 'Decision' }))
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('value')),
    ).toEqual(['remove', 'request_info', 'reject']);
    expect(screen.getByLabelText(/Reason \(required/)).toHaveAccessibleDescription(
      /Both the complainant and the person who posted the item are told/,
    );
  });

  it('does not offer a takedown on an unconfirmed complaint, and says why', () => {
    render(
      <RightsComplaintCard
        item={{
          ...complaint,
          complainant: { name: 'Halden Literary', capacity: 'agent', statementConfirmed: false },
        }}
        now={NOW}
        targetHours={72}
        decide={vi.fn()}
      />,
    );
    expect(screen.getByText('Complaint from').nextElementSibling).toHaveTextContent(
      'Halden Literary, acting for the rights holder',
    );
    expect(screen.getByText('Statement').nextElementSibling).toHaveTextContent('Not confirmed');
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'request_info',
      'reject',
    ]);
    expect(screen.getByText(/Halden Literary has not confirmed/)).toBeInTheDocument();
  });

  it.each([
    ['removed', 'Taken down by Mei Tanaka'],
    ['info_requested', 'More information requested by Mei Tanaka'],
    ['rejected', 'Rejected by Mei Tanaka'],
  ] as const)('a complaint that is %s says so and offers no form', (status, text) => {
    render(
      <RightsComplaintCard
        item={{ ...complaint, status, decidedBy: 'Mei Tanaka' }}
        now={NOW}
        targetHours={72}
        decide={vi.fn()}
      />,
    );
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Record decision' })).toBeNull();
  });
});

const flagged: StaffCase = {
  id: 'pr-1',
  title: 'Victor Hale',
  subtitle: 'Director of photography · Leeds',
  facts: [{ label: 'Flagged for', value: 'Credits that could not be confirmed' }],
  sections: [{ heading: 'Why it was flagged', text: 'No public record matches.' }],
  openedAt: '2026-12-09T08:00:00.000Z',
  status: 'open',
  synthetic: true,
};

describe('StaffCaseCard', () => {
  it('shows the facts and offers the profile queue its own decisions', async () => {
    const decide = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toMatchObject({ caseId: 'pr-1', decision: 'hide' });
        return { status: 'done', message: 'Victor Hale: hidden from discover.' };
      },
    );
    render(
      <StaffCaseCard queue="profiles" item={flagged} now={NOW} targetHours={48} decide={decide} />,
    );
    const card = screen.getByRole('article', { name: 'Victor Hale' });
    expect(within(card).getByText('Flagged for').nextElementSibling).toHaveTextContent(
      'Credits that could not be confirmed',
    );
    expect(card).toHaveTextContent('No public record matches.');
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'clear',
      'request_changes',
      'hide',
    ]);
    expect(screen.getByLabelText(/Reason \(required/)).toHaveAccessibleDescription(
      /The member is told this reason/,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Hide from Discover' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Credits belong to another crew.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    expect(await screen.findByRole('status')).toHaveTextContent('hidden from discover');
  });

  it('the support queue has its own decisions, and a decided case offers no form', () => {
    const { unmount } = render(
      <StaffCaseCard queue="support" item={flagged} now={NOW} targetHours={24} decide={vi.fn()} />,
    );
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'resolve',
      'escalate',
    ]);
    unmount();
    render(
      <StaffCaseCard
        queue="support"
        item={{ ...flagged, status: 'escalated', decidedBy: 'Callum Reid' }}
        now={NOW}
        targetHours={24}
        decide={vi.fn()}
      />,
    );
    expect(screen.getByText('Passed to an administrator by Callum Reid')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Record decision' })).toBeNull();
  });
});

const notice: Announcement = {
  id: 'an-1',
  title: 'Never pay to audition',
  body: 'No listing may ask you for money.',
  audience: 'everyone',
  status: 'draft',
  author: 'Joss Abara',
  createdAt: '2026-12-09T08:00:00.000Z',
  synthetic: true,
};

describe('Announcements', () => {
  it('the composer sends a title, a message and an audience', async () => {
    const save = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toEqual({
          title: 'Winter showcase dates',
          body: 'The showcase runs in February.',
          audience: 'partners',
        });
        return { status: 'done', message: '"Winter showcase dates" saved as a draft.' };
      },
    );
    render(<AnnouncementComposer save={save} />);
    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Winter showcase dates' },
    });
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'The showcase runs in February.' },
    });
    fireEvent.change(screen.getByLabelText('Who sees it'), { target: { value: 'partners' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save as draft' }));
    expect(await screen.findByRole('status')).toHaveTextContent('saved as a draft');
    expect(screen.getByLabelText('Title')).toHaveAttribute('minlength', '5');
    expect(screen.getByLabelText('Message')).toHaveAccessibleDescription(/20 to 2000 characters/);
  });

  it('a draft can only be published', async () => {
    const publish = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toEqual({ caseId: 'an-1' });
        return { status: 'done', message: 'Published.' };
      },
    );
    render(<AnnouncementCard item={notice} publish={publish} withdraw={vi.fn()} />);
    const card = screen.getByRole('article', { name: 'Never pay to audition' });
    expect(card).toHaveTextContent('For everyone · written by Joss Abara');
    expect(within(card).getByText('Draft')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Withdraw' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Published.');
  });

  it('a published announcement can only be withdrawn, with a reason', () => {
    render(
      <AnnouncementCard
        item={{
          ...notice,
          status: 'published',
          publishedAt: '2026-12-10T08:00:00.000Z',
          publishedBy: 'Sana Iqbal',
        }}
        publish={vi.fn()}
        withdraw={vi.fn()}
      />,
    );
    expect(screen.getByRole('article')).toHaveTextContent('published 2026-12-10 by Sana Iqbal');
    expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Withdraw' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Reason for withdrawing/)).toBeRequired();
  });

  it('a withdrawn announcement offers nothing', () => {
    render(
      <AnnouncementCard
        item={{ ...notice, status: 'withdrawn', withdrawnBy: 'Joss Abara' }}
        publish={vi.fn()}
        withdraw={vi.fn()}
      />,
    );
    expect(screen.getByRole('article')).toHaveTextContent('withdrawn by Joss Abara');
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('Governance screens', () => {
  it('insights show totals and say "Fewer than 5" for a withheld count', () => {
    render(
      <InsightGroups
        insights={{
          period: 'Last 30 days',
          generatedAt: '2026-12-10T08:00:00.000Z',
          demo: true,
          groups: [
            {
              heading: 'Members',
              figures: [
                { label: 'New members', value: 1412 },
                { label: 'Accounts suspended', value: null },
                { label: 'Rights complaints', value: 0 },
              ],
            },
          ],
        }}
      />,
    );
    const rows = within(screen.getByRole('table', { name: 'Members' })).getAllByRole('row');
    expect(rows[0]).toHaveTextContent('Last 30 days');
    expect(rows[1]).toHaveTextContent('New members1,412');
    expect(rows[2]).toHaveTextContent('Accounts suspendedFewer than 5');
    expect(rows[3]).toHaveTextContent('Rights complaints0');
  });

  it('insights say so when there is nothing to count', () => {
    render(
      <InsightGroups
        insights={{
          period: 'Last 30 days',
          generatedAt: '2026-12-10T08:00:00.000Z',
          demo: false,
          groups: [],
        }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'No figures yet' })).toBeInTheDocument();
  });

  it('system checks give each result in words', () => {
    render(
      <SystemChecks
        status={{
          environment: 'local',
          apiVersion: '0.1.0',
          checkedAt: '2026-12-10T08:00:00.000Z',
          checks: [
            { name: 'API', ok: true, note: 'Answering requests.' },
            { name: 'Database', ok: false, note: 'Not reachable.' },
          ],
        }}
      />,
    );
    const rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('APIOKAnswering requests.');
    expect(rows[2]).toHaveTextContent('DatabaseNeeds attentionNot reachable.');
    expect(screen.getByRole('table')).toHaveAccessibleName(/local environment · API version 0.1.0/);
  });

  it('the staff table names each role and flags missing two-factor sign-in', () => {
    render(
      <StaffTable
        directory={{
          demo: true,
          members: [
            {
              id: 's1',
              name: 'Mei Tanaka',
              role: 'moderator',
              twoFactor: true,
              lastActiveAt: '2026-12-10T08:00:00.000Z',
            },
            {
              id: 's2',
              name: 'Omar Haddad',
              role: 'verification_officer',
              twoFactor: false,
              lastActiveAt: '2026-12-07T08:00:00.000Z',
            },
          ],
        }}
      />,
    );
    const rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Mei TanakaModeratorOn');
    expect(rows[2]).toHaveTextContent('Omar HaddadVerification officerNot set up');
  });

  it('the role table lists what each role can open from the real access rules', () => {
    render(<RoleTable />);
    const rows = within(
      screen.getByRole('table', { name: 'What each role can open' }),
    ).getAllByRole('row');
    expect(rows).toHaveLength(8);
    const analyst = rows.find((row) => row.textContent!.startsWith('Analyst'))!;
    expect(analyst).toHaveTextContent('Overview, Insights, System health');
    expect(analyst).not.toHaveTextContent('People');
    const administrator = rows.find((row) => row.textContent!.startsWith('Administrator'))!;
    expect(administrator).not.toHaveTextContent('Roles and access');
    expect(rows[1]).toHaveTextContent('Roles and access, Settings');
  });

  it('settings say where each value is set', () => {
    render(
      <SettingsGroups
        settings={{
          groups: [
            {
              heading: 'Modes',
              settings: [
                { label: 'Demonstration content', value: 'On', source: 'environment' },
                { label: 'Reports', value: '12 hours', source: 'code' },
              ],
            },
          ],
        }}
      />,
    );
    const rows = within(screen.getByRole('table', { name: 'Modes' })).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Demonstration contentOnSet by the environment');
    expect(rows[2]).toHaveTextContent('Reports12 hoursSet in code');
  });
});

describe('AuditTable', () => {
  const entries: AuditEntry[] = [
    {
      id: '01940000-0000-7000-8000-000000000002',
      at: '2026-12-10T11:30:00.000Z',
      actor: { id: 's2', name: 'Joss Abara', role: 'editor' },
      action: 'access.denied',
      outcome: 'denied',
      requestId: 'r2',
      details: { permission: 'organizations.verify', route: 'GET /admin/v1/verification-cases' },
    },
    {
      id: '01940000-0000-7000-8000-000000000001',
      at: '2026-12-10T11:00:00.000Z',
      actor: { id: 's1', name: 'Theo Lindqvist', role: 'verification_officer' },
      action: 'verification.decide',
      target: { type: 'organization', id: 'org-1', label: 'Northlight Pictures' },
      reason: 'Company record and domain verified.',
      outcome: 'allowed',
      requestId: 'r1',
    },
  ];

  it('shows when, who with their role, what, the target, the reason and the outcome in words', () => {
    render(<AuditTable items={entries} />);
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('2026-12-10 11:30 UTC');
    expect(rows[0]).toHaveTextContent('Joss AbaraEditor');
    expect(rows[0]).toHaveTextContent('access.denied');
    expect(rows[0]).toHaveTextContent(
      'permission: organizations.verify; route: GET /admin/v1/verification-cases',
    );
    expect(rows[0]).toHaveTextContent('Denied');
    expect(rows[1]).toHaveTextContent('Theo LindqvistVerification officer');
    expect(rows[1]).toHaveTextContent('Northlight Pictures');
    expect(rows[1]).toHaveTextContent('Company record and domain verified.');
    expect(rows[1]).toHaveTextContent('Allowed');
  });

  it('explains an empty log, and formats times in UTC', () => {
    render(<AuditTable items={[]} />);
    expect(screen.getByRole('heading', { name: 'No audit records yet' })).toBeInTheDocument();
    expect(formatAuditTime('2026-01-02T03:04:05.000Z')).toBe('2026-01-02 03:04 UTC');
  });
});

describe('FailureState', () => {
  it.each([
    ['unauthenticated', 'Staff sign-in required'],
    ['forbidden', 'Restricted access'],
    ['not_found', 'Not found'],
    ['unavailable', "We couldn't load the audit log"],
  ] as const)('%s shows "%s"', (reason, title) => {
    render(<FailureState reason={reason} what="the audit log" />);
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('a refusal says the attempt was recorded; only a load failure is announced as an alert', () => {
    const { unmount } = render(<FailureState reason="forbidden" what="verification" />);
    expect(screen.getByText(/This attempt was recorded/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    unmount();
    render(<FailureState reason="unavailable" what="verification" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});

// Slice 25: appeals, partner status and the staff sign-in description.
describe('appeals and partner status cards', () => {
  const appeal: StaffCase = {
    ...flagged,
    id: 'ap-1',
    title: 'Harbor Lane Casting: listing rejected',
    subtitle: 'Appeal by the organization’s Owner seat',
    facts: [
      { label: 'Original decision', value: 'Listing rejected' },
      { label: 'Decided by', value: 'Mei Tanaka, moderator' },
    ],
    sections: [{ heading: 'What the appeal says', text: 'The listing now states a day rate.' }],
    originalDecisionBy: 'Mei Tanaka',
    originalDeciderId: 'preview-moderator',
  };

  it('an appeal names the original decider and offers only uphold or reverse', async () => {
    const decide = vi.fn(
      async (_previous: DecisionState, formData: FormData): Promise<DecisionState> => {
        expect(Object.fromEntries(formData)).toMatchObject({
          caseId: 'ap-1',
          decision: 'overturn',
        });
        return { status: 'done', message: 'Reversed.' };
      },
    );
    render(
      <StaffCaseCard queue="appeals" item={appeal} now={NOW} targetHours={72} decide={decide} />,
    );
    expect(screen.getByText('Mei Tanaka, moderator')).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'uphold',
      'overturn',
    ]);
    expect(screen.getByText(/The person who appealed is told this reason/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Reverse the original decision' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'The listing was corrected and now states pay.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    await waitFor(() => expect(decide).toHaveBeenCalled());
  });

  it('a refusal for deciding your own decision is shown as an error, not as success', async () => {
    const decide = vi.fn(async (): Promise<DecisionState> => ({
      status: 'error',
      message: 'You made the decision under appeal, so someone else must decide this appeal.',
    }));
    render(
      <StaffCaseCard queue="appeals" item={appeal} now={NOW} targetHours={72} decide={decide} />,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'The original decision stands' }));
    fireEvent.change(screen.getByLabelText(/Reason \(required/), {
      target: { value: 'Checked the original reasoning again.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Record decision' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/someone else must decide/);
    expect(screen.getByRole('button', { name: 'Record decision' })).toBeInTheDocument();
  });

  it('a partner status request offers approve, more information or decline', () => {
    render(
      <StaffCaseCard
        queue="partner_status"
        item={{ ...flagged, id: 'ps-1', title: 'Marcus Hale', subtitle: 'Longshore Media' }}
        now={NOW}
        targetHours={120}
        decide={vi.fn()}
      />,
    );
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'approve',
      'more_information',
      'decline',
    ]);
  });

  it('the sign-in required state points to how staff sign-in will work', () => {
    render(<FailureState reason="unauthenticated" what="appeals" />);
    expect(screen.getByRole('link', { name: 'How staff sign-in will work' })).toHaveAttribute(
      'href',
      '/staff-sign-in',
    );
  });
});
