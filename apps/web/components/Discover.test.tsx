import type { DiscoverItem, DiscoverPage, DiscoverPageResult } from '@film/contracts';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Discover, toSearchParams, type DiscoverLoader } from './Discover';

const person = (
  id: string,
  name: string,
  over: Partial<Extract<DiscoverItem, { type: 'person' }>> = {},
): DiscoverItem => ({
  type: 'person',
  id,
  name,
  headline: 'Actor and voice artist',
  primaryDiscipline: 'actor',
  disciplines: ['actor', 'voice_artist'],
  location: 'London',
  availability: 'available',
  experience: 'emerging',
  verified: false,
  skills: ['Screen acting', 'Stage combat'],
  creditsCount: 1,
  portfolioCount: 4,
  synthetic: true,
  ...over,
});
const project: DiscoverItem = {
  type: 'project',
  id: 'p1',
  title: 'The Crossing',
  format: 'Limited series',
  stage: 'Development',
  logline: 'A ferry route.',
  ownerName: 'Lena Park',
  location: 'Glasgow',
  seeking: ['screenwriter', 'producer'],
  synthetic: true,
};
const organization: DiscoverItem = {
  type: 'organization',
  id: 'o1',
  name: 'Harbor Lane Casting',
  kind: 'Casting company',
  location: 'London',
  about: 'Casts features.',
  verified: true,
  openOpportunities: 3,
  synthetic: true,
};
const page = (items: DiscoverItem[], over: Partial<DiscoverPage> = {}): DiscoverPage => ({
  items,
  total: items.length,
  locations: ['Glasgow', 'London'],
  demo: true,
  ...over,
});
const ok = (p: DiscoverPage): DiscoverPageResult => ({ ok: true, page: p });
const setup = (
  initial: DiscoverPage | null,
  load: DiscoverLoader = vi.fn<DiscoverLoader>(),
  filters = { type: 'people' as const },
) => {
  const onNavigate = vi.fn();
  render(
    <Discover initialFilters={filters} initial={initial} load={load} onNavigate={onNavigate} />,
  );
  return { onNavigate, load };
};

describe('Discover', () => {
  it('shows people with a profile link, primary and other disciplines, and the result count', () => {
    setup(page([person('mem-a', 'Amara Okafor', { verified: true })], { total: 16 }));
    const card = screen.getByRole('article', { name: /Amara Okafor/ });
    expect(within(card).getByRole('link', { name: 'Amara Okafor' })).toHaveAttribute(
      'href',
      '/people/mem-a',
    );
    const disciplines = within(
      within(card).getByRole('list', { name: 'Disciplines' }),
    ).getAllByRole('listitem');
    expect(disciplines.map((li) => li.textContent)).toEqual(['Actor', 'Voice artist']);
    expect(within(card).getByText(/Available · 1 credit · 4 portfolio items/)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('All people: 16 results');
    expect(screen.getByRole('note')).toHaveTextContent(/fictional/);
  });

  it('submitting the search box searches with the trimmed text and updates the address', async () => {
    const load = vi
      .fn<DiscoverLoader>()
      .mockResolvedValue(ok(page([person('mem-t', 'Tomás Barros')])));
    const { onNavigate } = setup(page([person('mem-a', 'Amara Okafor')]), load);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '  anamorphic  ' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(await screen.findByRole('article', { name: /Tomás Barros/ })).toBeInTheDocument();
    expect(load).toHaveBeenCalledWith({ type: 'people', q: 'anamorphic' });
    expect(onNavigate).toHaveBeenLastCalledWith('q=anamorphic');
    expect(screen.getByRole('status')).toHaveTextContent('People: matching "anamorphic": 1 result');
  });

  it('while a search runs there is exactly one announcement, not two', async () => {
    let finish: (r: DiscoverPageResult) => void = () => {};
    const load = vi.fn<DiscoverLoader>(
      () => new Promise<DiscoverPageResult>((resolve) => (finish = resolve)),
    );
    setup(page([person('mem-a', 'Amara Okafor')]), load);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'anamorphic' } });
    fireEvent.submit(screen.getByRole('search'));
    // getByRole throws if a second live region (the skeleton) also announces.
    expect(screen.getByRole('status')).toHaveTextContent('Searching…');
    finish(ok(page([person('mem-t', 'Tomás Barros')])));
    expect(await screen.findByRole('article', { name: /Tomás Barros/ })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('1 result');
  });

  it('discipline, location and availability filters each trigger a search and combine', async () => {
    const load = vi
      .fn<DiscoverLoader>()
      .mockResolvedValue(ok(page([person('mem-d', 'Diego Ruiz')])));
    const { onNavigate } = setup(page([person('mem-a', 'Amara Okafor')]), load);
    fireEvent.change(screen.getByLabelText('Discipline'), { target: { value: 'music' } });
    await waitFor(() => expect(load).toHaveBeenLastCalledWith({ type: 'people', group: 'music' }));
    await screen.findByRole('article', { name: /Diego Ruiz/ });
    fireEvent.change(screen.getByLabelText('Location'), { target: { value: 'London' } });
    await screen.findByRole('article', { name: /Diego Ruiz/ });
    fireEvent.click(screen.getByLabelText('Available now'));
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith({
        type: 'people',
        group: 'music',
        location: 'London',
        available: 'true',
      }),
    );
    expect(onNavigate).toHaveBeenLastCalledWith('group=music&location=London&available=true');
  });

  it('switching to projects or organizations drops people-only filters and shows their cards', async () => {
    const load = vi
      .fn<DiscoverLoader>()
      .mockResolvedValueOnce(ok(page([project])))
      .mockResolvedValueOnce(ok(page([organization])));
    setup(page([person('mem-a', 'Amara Okafor')]), load, {
      type: 'people',
      group: 'music',
      available: 'true',
    } as never);
    fireEvent.click(screen.getByRole('button', { name: 'Projects' }));
    const card = await screen.findByRole('article', { name: 'The Crossing' });
    expect(load).toHaveBeenLastCalledWith({
      type: 'projects',
      q: undefined,
      location: undefined,
      group: undefined,
      available: undefined,
    });
    expect(within(card).getByText(/Seeking:/).parentElement).toHaveTextContent(
      'Seeking: Screenwriter, Producer',
    );
    expect(screen.queryByLabelText('Discipline')).toBeNull();
    expect(screen.queryByLabelText('Available now')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Organizations' }));
    const org = await screen.findByRole('article', { name: /Harbor Lane Casting/ });
    expect(within(org).getByText(/Verified partner/)).toBeInTheDocument();
    expect(within(org).getByText('3 open opportunities')).toBeInTheDocument();
  });

  it('no matches: explains, and Clear filters returns to the full list', async () => {
    const load = vi
      .fn<DiscoverLoader>()
      .mockResolvedValueOnce(ok(page([], { total: 0 })))
      .mockResolvedValueOnce(ok(page([person('mem-a', 'Amara Okafor')])));
    const { onNavigate } = setup(page([person('mem-a', 'Amara Okafor')]), load);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zzz' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(await screen.findByRole('heading', { name: 'No matches' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('no results');
    fireEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    expect(await screen.findByRole('article', { name: /Amara Okafor/ })).toBeInTheDocument();
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(onNavigate).toHaveBeenLastCalledWith('');
  });

  it('a failed search keeps the filters and can be retried; a failed first load shows the same error', async () => {
    const load = vi
      .fn<DiscoverLoader>()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([person('mem-d', 'Diego Ruiz')])));
    setup(null, load);
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't run that search");
    fireEvent.change(screen.getByLabelText('Discipline'), { target: { value: 'music' } });
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByLabelText('Discipline')).toHaveValue('music');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article', { name: /Diego Ruiz/ })).toBeInTheDocument();
    expect(load).toHaveBeenLastCalledWith({ type: 'people', group: 'music' });
  });

  it('show more appends the next page and says how many are left', async () => {
    const load = vi
      .fn<DiscoverLoader>()
      .mockResolvedValue(ok(page([person('mem-b', 'Priya Shah')], { total: 2 })));
    setup(page([person('mem-a', 'Amara Okafor')], { total: 2, nextCursor: 'c1' }), load);
    fireEvent.click(screen.getByRole('button', { name: 'Show more (1 left)' }));
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2));
    expect(load).toHaveBeenCalledWith({ type: 'people' }, 'c1');
    expect(screen.queryByRole('button', { name: /Show more/ })).toBeNull();
  });

  it('builds a clean, shareable address from the filters', () => {
    expect(toSearchParams({ type: 'people' }).toString()).toBe('');
    expect(
      toSearchParams({
        type: 'projects',
        q: 'ferry',
        group: 'music',
        available: 'true',
      }).toString(),
    ).toBe('type=projects&q=ferry');
  });
});
