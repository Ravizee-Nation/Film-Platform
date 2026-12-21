import type { OpportunityList, OpportunityListResult, OpportunitySummary } from '@film/contracts';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Opportunities, toOpportunityParams, type OpportunityLoader } from './Opportunities';

const NOW = '2026-12-21T12:00:00.000Z';
const listing = (
  id: string,
  title: string,
  over: Partial<OpportunitySummary> = {},
): OpportunitySummary => ({
  id,
  kind: 'casting_call',
  title,
  organization: { id: 'org-h', name: 'Harbor Lane Casting', verified: true },
  summary: 'An actor for a coastal drama.',
  location: 'London',
  workMode: 'on_site',
  compensation: 'paid',
  compensationNote: 'Union scale',
  disciplines: ['actor'],
  deadline: '2027-01-18',
  status: 'open',
  postedAt: '2026-12-18',
  synthetic: true,
  ...over,
});
const page = (
  items: OpportunitySummary[],
  over: Partial<OpportunityList> = {},
): OpportunityList => ({
  items,
  total: items.length,
  locations: ['London', 'Online'],
  demo: true,
  ...over,
});
const ok = (p: OpportunityList): OpportunityListResult => ({ ok: true, page: p });
const setup = (
  initial: OpportunityList | null,
  load: OpportunityLoader = vi.fn<OpportunityLoader>(),
  filters: Parameters<typeof toOpportunityParams>[0] = { category: 'all' },
) => {
  const onNavigate = vi.fn();
  render(
    <Opportunities
      initialFilters={filters}
      initial={initial}
      now={NOW}
      load={load}
      onNavigate={onNavigate}
    />,
  );
  return { onNavigate, load };
};

describe('Opportunities', () => {
  it('shows a listing with its type, organization, pay, audience and deadline', () => {
    setup(page([listing('opp-mara', 'Lead role: Mara')], { total: 14 }));
    const card = screen.getByRole('article', { name: 'Lead role: Mara' });
    expect(within(card).getByRole('link', { name: 'Lead role: Mara' })).toHaveAttribute(
      'href',
      '/opportunities/opp-mara',
    );
    expect(within(card).getByText('Casting call')).toBeInTheDocument();
    expect(within(card).getByText(/Verified partner/)).toBeInTheDocument();
    expect(within(card).getByText('London · In person · Paid · Union scale')).toBeInTheDocument();
    expect(within(card).getByText('For: Actor')).toBeInTheDocument();
    expect(within(card).getByText('Closes 18 Jan 2027 · 28 days left')).toBeInTheDocument();
    // "Open" is the normal case, so only exceptions get a status pill.
    expect(within(card).queryByText('Open')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('All opportunities: 14 listings');
    expect(screen.getByRole('note')).toHaveTextContent(/fictional/);
  });

  it('marks closing-soon and closed listings, listings with no closing date, and open-to-all', () => {
    setup(
      page([
        listing('a', 'Session vocalist', { status: 'closing_soon', deadline: '2026-12-24' }),
        listing('b', 'Voice cast', { status: 'closed', deadline: '2026-11-30' }),
        listing('c', 'Casting assistant', {
          deadline: undefined,
          compensationNote: undefined,
          organization: { id: 'o', name: 'Asante Films', verified: false },
        }),
        listing('d', 'Meet-up', { kind: 'event', disciplines: [], compensation: 'free' }),
      ]),
    );
    const soon = screen.getByRole('article', { name: 'Session vocalist' });
    expect(within(soon).getByText('Closing soon')).toBeInTheDocument();
    expect(within(soon).getByText('Closes 24 Dec 2026 · 3 days left')).toBeInTheDocument();
    const closed = screen.getByRole('article', { name: 'Voice cast' });
    expect(within(closed).getByText('Closed')).toBeInTheDocument();
    expect(within(closed).getByText('Closed 30 Nov 2026')).toBeInTheDocument();
    const undated = screen.getByRole('article', { name: 'Casting assistant' });
    expect(within(undated).getByText('No closing date')).toBeInTheDocument();
    expect(within(undated).getByText('London · In person · Paid')).toBeInTheDocument();
    expect(within(undated).queryByText(/Verified/)).not.toBeInTheDocument();
    const event = screen.getByRole('article', { name: 'Meet-up' });
    expect(within(event).getByText('Open to everyone')).toBeInTheDocument();
    expect(within(event).getByText(/Free to take part/)).toBeInTheDocument();
  });

  it('choosing a type searches that category, keeps other filters and updates the address', async () => {
    const load = vi.fn<OpportunityLoader>().mockResolvedValue(ok(page([listing('j', '2nd AD')])));
    const { onNavigate } = setup(page([listing('a', 'Mara')]), load, {
      category: 'all',
      location: 'London',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Jobs and gigs' }));
    expect(await screen.findByRole('article', { name: '2nd AD' })).toBeInTheDocument();
    expect(load).toHaveBeenCalledWith({ category: 'jobs', location: 'London' });
    expect(onNavigate).toHaveBeenLastCalledWith('category=jobs&location=London');
    expect(screen.getByRole('button', { name: 'Jobs and gigs' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('status')).toHaveTextContent('Jobs and gigs: in London: 1 listing');
  });

  it('while a search runs there is exactly one announcement, not two', async () => {
    let finish: (r: OpportunityListResult) => void = () => {};
    const load = vi.fn<OpportunityLoader>(
      () => new Promise<OpportunityListResult>((resolve) => (finish = resolve)),
    );
    setup(page([listing('a', 'Mara')]), load);
    fireEvent.click(screen.getByRole('button', { name: 'Jobs and gigs' }));
    // getByRole throws if a second live region (the skeleton) also announces.
    expect(screen.getByRole('status')).toHaveTextContent('Searching…');
    finish(ok(page([listing('j', '2nd AD')])));
    expect(await screen.findByRole('article', { name: '2nd AD' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Jobs and gigs: 1 listing');
  });

  it('search text, discipline, location and paid-only each search and combine', async () => {
    const load = vi.fn<OpportunityLoader>().mockResolvedValue(ok(page([listing('x', 'Result')])));
    const { onNavigate } = setup(page([listing('a', 'Mara')]), load);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '  dancer ' } });
    fireEvent.submit(screen.getByRole('search'));
    await waitFor(() => expect(load).toHaveBeenLastCalledWith({ category: 'all', q: 'dancer' }));
    await screen.findByRole('article', { name: 'Result' });
    fireEvent.change(screen.getByLabelText('For'), { target: { value: 'performance' } });
    await screen.findByRole('article', { name: 'Result' });
    fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'London' } });
    await screen.findByRole('article', { name: 'Result' });
    fireEvent.click(screen.getByLabelText('Paid only'));
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith({
        category: 'all',
        q: 'dancer',
        group: 'performance',
        location: 'London',
        paid: 'true',
      }),
    );
    expect(onNavigate).toHaveBeenLastCalledWith(
      'q=dancer&group=performance&location=London&paid=true',
    );
  });

  it('clear filters keeps the chosen type and empties the search box', async () => {
    const load = vi.fn<OpportunityLoader>().mockResolvedValue(ok(page([listing('x', 'Result')])));
    const { onNavigate } = setup(page([listing('a', 'Mara')]), load, {
      category: 'casting',
      q: 'mara',
      paid: 'true',
    });
    expect(screen.getByRole('searchbox')).toHaveValue('mara');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(load).toHaveBeenLastCalledWith({ category: 'casting' }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(onNavigate).toHaveBeenLastCalledWith('category=casting');
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument(),
    );
  });

  it('no matches: explains, and offers a way back to everything', async () => {
    const load = vi.fn<OpportunityLoader>().mockResolvedValue(ok(page([listing('a', 'Mara')])));
    setup(page([]), load, { category: 'events', q: 'zeppelin' });
    expect(screen.getByRole('heading', { name: 'No listings match' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Events: matching "zeppelin": no listings',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show all opportunities' }));
    await waitFor(() => expect(load).toHaveBeenLastCalledWith({ category: 'all' }));
    expect(await screen.findByRole('article', { name: 'Mara' })).toBeInTheDocument();
  });

  it('nothing published at all: says so, with no filter advice', () => {
    setup(page([], { demo: false }));
    expect(screen.getByText('Nothing has been published here yet.')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Show all opportunities' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('first load failed: shows an error with a retry that recovers', async () => {
    const load = vi.fn<OpportunityLoader>().mockResolvedValue(ok(page([listing('a', 'Mara')])));
    setup(null, load);
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't load opportunities");
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article', { name: 'Mara' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('show more appends the next page; a failure keeps what is on screen and can be retried', async () => {
    const load = vi
      .fn<OpportunityLoader>()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([listing('b', 'Second')])));
    setup(page([listing('a', 'First')], { total: 2, nextCursor: 'c1' }), load);
    fireEvent.click(screen.getByRole('button', { name: 'Show more (1 left)' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("couldn't load more");
    expect(screen.getByRole('article', { name: 'First' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try loading more again' }));
    expect(await screen.findByRole('article', { name: 'Second' })).toBeInTheDocument();
    expect(load).toHaveBeenLastCalledWith({ category: 'all' }, 'c1');
    expect(screen.queryByRole('button', { name: /more/ })).not.toBeInTheDocument();
  });

  it('a slow earlier search cannot overwrite a newer one', async () => {
    let finishSlow!: (result: OpportunityListResult) => void;
    const load = vi
      .fn<OpportunityLoader>()
      .mockImplementationOnce(() => new Promise((resolve) => (finishSlow = resolve)))
      .mockResolvedValueOnce(ok(page([listing('new', 'Newer')])));
    setup(page([listing('a', 'Mara')]), load);
    fireEvent.click(screen.getByRole('button', { name: 'Casting' }));
    fireEvent.click(screen.getByRole('button', { name: 'Events' }));
    expect(await screen.findByRole('article', { name: 'Newer' })).toBeInTheDocument();
    finishSlow(ok(page([listing('old', 'Stale')])));
    await waitFor(() =>
      expect(screen.queryByRole('article', { name: 'Stale' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('article', { name: 'Newer' })).toBeInTheDocument();
  });
});

describe('toOpportunityParams', () => {
  it('leaves out defaults so the plain address means "everything"', () => {
    expect(toOpportunityParams({ category: 'all' }).toString()).toBe('');
    expect(toOpportunityParams({ category: 'all', paid: 'false' }).toString()).toBe('');
    expect(
      toOpportunityParams({ category: 'events', q: 'pitch', group: 'writing' }).toString(),
    ).toBe('category=events&q=pitch&group=writing');
  });
});
