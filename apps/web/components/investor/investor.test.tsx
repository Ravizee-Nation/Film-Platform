// Slice 24: the investor and project-partnership demonstration.
import type { InvestorOverview, InvestorProject, PitchRequests } from '@film/contracts';
import { INVESTMENT_OFFER_PATTERN } from '@film/domain';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InvestorHome, InvestorProjectView, InvestorShell, PitchRequestsView } from './Investor';

const project = (
  id: string,
  title: string,
  state: 'none' | 'requested' | 'granted' | 'declined',
) => ({
  id,
  title,
  format: 'Limited series',
  stage: 'Development' as const,
  logline: 'A ferry route becomes the centre of a missing-person case.',
  ownerName: 'Lena Park',
  location: 'Glasgow',
  openTo: ['Co-production partner' as const],
  access: state === 'granted' ? { state, expiresOn: '2027-01-13' } : { state },
  saved: state === 'granted',
});
const overview: InvestorOverview = {
  viewer: { name: 'Priya Nair', organization: 'Kestrel Screen Partners' },
  status: { state: 'approved', decidedAt: '2026-10-24T09:00:00.000Z' },
  projects: [project('p1', 'The Crossing', 'granted'), project('p2', 'Salt Road', 'requested')],
  requests: [
    {
      id: 'r1',
      projectId: 'p1',
      projectTitle: 'The Crossing',
      status: 'granted',
      requestedAt: '2026-12-14T09:00:00.000Z',
      decidedAt: '2026-12-16T09:00:00.000Z',
      reply: 'Happy for you to read the deck.',
    },
  ],
  introductions: [
    {
      id: 'i1',
      projectId: 'p1',
      projectTitle: 'The Crossing',
      to: 'Lena Park',
      status: 'accepted',
      requestedAt: '2026-12-20T09:00:00.000Z',
      followUp: 'Call next week.',
    },
  ],
  demo: true,
};
const detail = (state: 'none' | 'granted'): InvestorProject => ({
  project: project('p1', 'The Crossing', state),
  summary: 'A six-part crime drama.',
  team: [{ name: 'Lena Park', role: 'Writer' }],
  room:
    state === 'granted'
      ? {
          documents: [
            { id: 'd1', label: 'Pilot script', kind: 'Script', pages: 58, addedOn: '2026-12-11' },
            {
              id: 'd2',
              label: 'One-page note',
              kind: 'Treatment',
              pages: 1,
              addedOn: '2026-12-11',
            },
          ],
        }
      : null,
  demo: true,
});
const requests: PitchRequests = {
  viewer: { name: 'Lena Park' },
  project: { id: 'p1', title: 'The Crossing' },
  requests: [
    {
      id: 'a',
      from: { name: 'Priya Nair', organization: 'Kestrel Screen Partners', agencyApproved: true },
      status: 'granted',
      requestedAt: '2026-12-14T09:00:00.000Z',
      message: 'We would like to read the pilot.',
      expiresOn: '2027-01-13',
    },
    {
      id: 'b',
      from: { name: 'Marcus Hale', organization: 'Longshore Media', agencyApproved: true },
      status: 'requested',
      requestedAt: '2026-12-22T16:00:00.000Z',
      message: 'Could we see the deck?',
    },
  ],
  demo: true,
};

/** Nothing in an investor view may be pressed, typed into, or read as an offer. */
function expectReadOnlyAndOfferFree(container: HTMLElement) {
  expect(container.querySelector('button, input, form, select, textarea')).toBeNull();
  // The notice and rules say what the platform does NOT do; check the data-bearing parts.
  for (const node of container.querySelectorAll('.row, .entries li, .facts, dd')) {
    expect(node.textContent ?? '', node.textContent ?? '').not.toMatch(INVESTMENT_OFFER_PATTERN);
  }
}

describe('InvestorShell', () => {
  it('always states that nothing here is an offer and the area is closed', () => {
    render(
      <InvestorShell title="Project partnerships">
        <p>body</p>
      </InvestorShell>,
    );
    const note = screen.getByRole('note');
    expect(note).toHaveTextContent('does not offer investments or handle money');
    expect(note).toHaveTextContent('nothing here is an offer');
    expect(note).toHaveTextContent('closed until its legal review is complete');
  });
});

describe('InvestorHome', () => {
  it('shows status, projects with where access stands, requests and introductions', () => {
    const { container } = render(<InvestorHome overview={overview} />);
    expect(screen.getByText('Approved by the agency')).toBeVisible();
    expect(screen.getByText(/does not let you invest, pledge, pay or sign/)).toBeVisible();
    const projects = within(screen.getByRole('list', { name: 'Projects open to partners' }));
    expect(projects.getByRole('link', { name: 'The Crossing' })).toHaveAttribute(
      'href',
      '/investor/projects/p1',
    );
    expect(projects.getByText('Access granted until 13 Jan 2027')).toBeVisible();
    expect(projects.getByText('Waiting for the owner')).toBeVisible();
    expect(screen.getByText('Owner’s reply: Happy for you to read the deck.')).toBeVisible();
    expect(screen.getByText(/Accepted: a conversation is open/)).toBeVisible();
    expect(screen.getByText(/made between you and the owner, outside the platform/)).toBeVisible();
    expectReadOnlyAndOfferFree(container);
  });

  it('says so when there are no requests or introductions', () => {
    render(<InvestorHome overview={{ ...overview, requests: [], introductions: [] }} />);
    expect(screen.getByText('You have not asked to read any pitch.')).toBeVisible();
    expect(screen.getByText('You have not asked for an introduction.')).toBeVisible();
  });
});

describe('InvestorProjectView', () => {
  it('lists the room’s documents and its rules when access is granted', () => {
    const { container } = render(<InvestorProjectView detail={detail('granted')} />);
    const documents = within(screen.getByRole('list', { name: 'Documents' }));
    expect(documents.getByText('Pilot script')).toBeVisible();
    expect(documents.getByText(/Script · 58 pages · added 11 Dec 2026/)).toBeVisible();
    expect(documents.getByText(/Treatment · 1 page · added/)).toBeVisible();
    expect(
      screen.getByText(/View only\. Documents open on screen and cannot be downloaded/),
    ).toBeVisible();
    expect(screen.getByText(/No document exists behind them and none can be opened/)).toBeVisible();
    expect(container.querySelector('.entries a')).toBeNull();
    expectReadOnlyAndOfferFree(container);
  });

  it('shows a closed room without naming or counting documents', () => {
    const { container } = render(<InvestorProjectView detail={detail('none')} />);
    expect(screen.queryByRole('list', { name: 'Documents' })).toBeNull();
    expect(screen.getByText(/You cannot see which documents it holds, or how many/)).toBeVisible();
    expect(screen.getByText(/You have not asked to read this pitch/)).toBeVisible();
    expectReadOnlyAndOfferFree(container);
  });
});

describe('PitchRequestsView', () => {
  it('separates waiting from answered, and has no way to decide', () => {
    const { container } = render(<PitchRequestsView page={requests} />);
    const waiting = within(screen.getByRole('list', { name: 'Waiting for your answer' }));
    expect(waiting.getAllByRole('listitem')).toHaveLength(1);
    expect(waiting.getByText('Marcus Hale')).toBeVisible();
    const answered = within(screen.getByRole('list', { name: 'Answered requests' }));
    expect(answered.getByText(/Access granted until 13 Jan 2027/)).toBeVisible();
    expect(screen.getAllByText('Approved by the agency')).toHaveLength(2);
    expect(screen.getByText(/Granting access is not an agreement/)).toBeVisible();
    expectReadOnlyAndOfferFree(container);
  });
});
