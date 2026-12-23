import type {
  MyApplicationDetail,
  MyApplications,
  OpportunityResult,
  OpportunitySummary,
} from '@film/contracts';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SaveListingButton, SavedListings } from './Saved';
import { ApplicationDetail, Tracker } from './Tracker';

const listing = {
  id: 'opp-1',
  title: 'Regional Stories',
  kind: 'competition',
  organizationName: 'Northlight Studios',
  organizationVerified: true,
} as const;
const summary = (id: string, status: MyApplications['items'][number]['status']) => ({
  id,
  reference: `RN-${id}`,
  listing: { ...listing, title: `Listing ${id}` },
  status,
  sentAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-08T09:00:00.000Z',
  synthetic: true,
});
const applications: MyApplications = {
  viewer: { name: 'Lena Park', profileId: 'mem-lena' },
  demo: true,
  items: [summary('a', 'shortlisted'), summary('b', 'sent'), summary('c', 'not_selected')],
};
const detail: MyApplicationDetail = {
  viewer: applications.viewer,
  application: { ...summary('a', 'shortlisted'), listing },
  materials: [{ label: 'Series treatment', kind: 'script', originalWork: true }],
  answers: [{ question: 'Is this your own work?', answer: 'Yes' }],
  note: 'A six-part series.',
  rightsNotice: 'Northlight Studios may read your treatment to assess it for this call only.',
  timeline: [
    { at: '2026-12-01T09:00:00.000Z', title: 'You sent your application', detail: 'Receipt RN-a.' },
    {
      at: '2026-12-08T09:00:00.000Z',
      title: 'You were shortlisted',
      detail: 'You are on the shortlist.',
    },
  ],
  demo: true,
};

function memoryStorage(initial: unknown = null) {
  let value = initial;
  return { read: () => value, write: vi.fn((ids: string[]) => void (value = ids)) };
}
const card = (id: string): OpportunitySummary =>
  ({
    id,
    title: `Listing ${id}`,
    kind: 'casting_call',
    status: 'open',
    organization: { id: 'org-1', name: 'Harbor Lane Casting', verified: true },
    summary: 'A summary.',
    location: 'London',
    workMode: 'on_site',
    compensation: 'paid',
    disciplines: [],
    deadline: '2027-01-20',
    postedAt: '2026-12-01',
    applyMode: 'application',
    synthetic: true,
  }) as unknown as OpportunitySummary;
const found = (id: string): OpportunityResult =>
  ({ ok: true, opportunity: card(id) }) as unknown as OpportunityResult;

describe('Tracker', () => {
  it('lists applications with their status, receipt and counts per filter', () => {
    render(<Tracker applications={applications} filter="all" />);
    expect(screen.getByRole('note')).toHaveTextContent('nothing has been sent');
    const rows = within(screen.getByRole('list', { name: 'All' })).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent('Listing a');
    expect(rows[0]).toHaveTextContent('Shortlisted');
    expect(rows[0]).toHaveTextContent('Sent 1 Dec 2026 · last update 8 Dec 2026 · receipt RN-a');
    expect(screen.getByRole('link', { name: 'Listing a' })).toHaveAttribute(
      'href',
      '/applications/a',
    );
    const nav = within(screen.getByRole('navigation', { name: 'Application filters' }));
    expect(nav.getByRole('link', { name: 'All (3)' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'In progress (2)' })).toHaveAttribute(
      'href',
      '/applications?filter=open',
    );
    expect(nav.getByRole('link', { name: 'Finished (1)' })).toBeInTheDocument();
  });

  it('filters, and explains an empty filter', () => {
    const { unmount } = render(<Tracker applications={applications} filter="closed" />);
    expect(
      screen.getAllByRole('listitem').filter((row) => row.className.includes('row')),
    ).toHaveLength(1);
    expect(screen.getByText('Not selected')).toBeInTheDocument();
    unmount();
    render(<Tracker applications={{ ...applications, items: [] }} filter="open" />);
    expect(screen.getByRole('heading', { name: 'Nothing in progress' })).toBeInTheDocument();
  });
});

describe('ApplicationDetail', () => {
  it('shows the receipt, what was sent, the terms and the timeline in order', () => {
    render(<ApplicationDetail detail={detail} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Regional Stories' })).toBeInTheDocument();
    expect(
      screen.getByText(/You are on the shortlist\. The organization will contact you/),
    ).toBeInTheDocument();
    const receipt = within(screen.getByRole('region', { name: 'Your receipt' }));
    expect(receipt.getByText('Receipt number').nextElementSibling).toHaveTextContent('RN-a');
    const sent = screen.getByRole('region', { name: 'What you sent' });
    expect(sent).toHaveTextContent('Series treatment · your original work');
    expect(sent).toHaveTextContent('for this call only');
    expect(sent).toHaveTextContent('You keep the copyright and ownership.');
    const events = within(screen.getByRole('region', { name: 'What has happened' })).getAllByRole(
      'listitem',
    );
    expect(events.map((event) => event.querySelector('.timeline__title')!.textContent)).toEqual([
      'You sent your application',
      'You were shortlisted',
    ]);
    expect(screen.getByRole('link', { name: 'View the listing' })).toHaveAttribute(
      'href',
      '/opportunities/opp-1',
    );
  });

  it('offers no withdraw control, and says what will be possible', () => {
    const { unmount } = render(<ApplicationDetail detail={detail} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getAllByRole('note').at(-1)).toHaveTextContent('It is not available yet.');
    unmount();
    render(
      <ApplicationDetail
        detail={{ ...detail, application: { ...detail.application, status: 'withdrawn' } }}
      />,
    );
    expect(screen.getAllByRole('note').at(-1)).toHaveTextContent('This application has ended.');
  });
});

describe('SaveListingButton', () => {
  it('saves and unsaves on this device, and announces the state', async () => {
    const storage = memoryStorage(['opp-9']);
    render(<SaveListingButton id="opp-1" title="Regional Stories" storage={storage} />);
    const button = await screen.findByRole('button', {
      name: 'Save Regional Stories',
      pressed: false,
    });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(storage.write).toHaveBeenLastCalledWith(['opp-1', 'opp-9']);
    expect(
      screen.getByRole('button', { name: 'Save Regional Stories', pressed: true }),
    ).toHaveTextContent('Saved');
    expect(screen.getByRole('link', { name: 'See saved opportunities' })).toHaveAttribute(
      'href',
      '/opportunities/saved',
    );
    fireEvent.click(button);
    expect(storage.write).toHaveBeenLastCalledWith(['opp-9']);
  });
});

describe('SavedListings', () => {
  const now = '2026-12-10T12:00:00.000Z';

  it('says so when nothing is saved', async () => {
    render(<SavedListings storage={memoryStorage()} load={vi.fn()} now={now} />);
    expect(await screen.findByRole('heading', { name: 'Nothing saved yet' })).toBeInTheDocument();
  });

  it('loads each saved listing fresh and removes one on request', async () => {
    const storage = memoryStorage(['a', 'b']);
    const load = vi.fn(async (id: string) => found(id));
    render(<SavedListings storage={storage} load={load} now={now} />);
    const list = await screen.findByRole('list', { name: 'Saved opportunities' });
    expect(within(list).getAllByRole('article')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Listing a from saved' }));
    expect(storage.write).toHaveBeenLastCalledWith(['b']);
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
  });

  it('says how many saved listings are no longer available', async () => {
    const load = vi.fn(async (id: string) =>
      id === 'gone' ? ({ ok: false, reason: 'not_found' } as const) : found(id),
    );
    render(<SavedListings storage={memoryStorage(['a', 'gone'])} load={load} now={now} />);
    expect(await screen.findByRole('note')).toHaveTextContent(
      '1 saved listing is no longer available.',
    );
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it('a failed load keeps the list and can be retried', async () => {
    const load = vi
      .fn<(id: string) => Promise<OpportunityResult>>()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValue(found('a'));
    const storage = memoryStorage(['a']);
    render(<SavedListings storage={storage} load={load} now={now} />);
    expect(
      await screen.findByRole('heading', { name: "We couldn't load your saved opportunities" }),
    ).toBeInTheDocument();
    expect(storage.write).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article')).toBeInTheDocument();
  });
});
