import type { AuditEntry, VerificationCase } from '@film/contracts';
import { rolePermissions } from '@film/domain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DecisionState } from '../lib/actions';
import { builtModules } from '../lib/modules';
import { AdminNav } from './AdminNav';
import { AuditTable, formatAuditTime } from './AuditTable';
import { OverviewTable } from './OverviewTable';
import { FailureState } from './States';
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
    ).toEqual(['Overview', 'InsightsPlanned', 'System healthPlanned']);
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
    expect(screen.getAllByRole('link')).toHaveLength(16);
  });

  it('groups modules under headings and marks the current page', () => {
    pathname.value = '/verification';
    render(<AdminNav permissions={rolePermissions.verification_officer} built={builtModules} />);
    const partners = screen.getByRole('list', { name: 'Partners' });
    expect(
      within(partners)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Verification', 'Seats and subscriptionsPlanned', 'Listing approvalsPlanned']);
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
