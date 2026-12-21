import type { DiscoverPage, PersonSummary, Shortlist, Shortlists } from '@film/contracts';
import { seatRolePermissions, type SeatRole } from '@film/domain';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShortlistList, ShortlistView, TalentSearch } from './Shortlists';

const now = new Date('2026-12-21T12:00:00.000Z');

const context = (viewingAs: SeatRole) => ({
  viewer: { name: 'Maya Collins' },
  organization: { id: 'org-harbor-lane', name: 'Harbor Lane Casting', verified: true },
  seat: 'admin' as const,
  viewingAs,
  permissions: [...seatRolePermissions[viewingAs]],
  synthetic: true as const,
});

const fromListing = {
  id: 'sl-opp-1',
  name: 'Shortlist: Lead role',
  kind: 'listing' as const,
  listing: { id: 'opp-1', title: 'Lead role' },
  entries: 1,
  profileIds: [],
  createdBy: 'Ruth Adeyemi',
  updatedAt: '2026-12-20T12:00:00.000Z',
};
const pool = {
  id: 'sl-pool',
  name: 'New voices to watch',
  kind: 'pool' as const,
  listing: null,
  entries: 2,
  profileIds: ['mem-amara'],
  createdBy: 'Ben Foster',
  updatedAt: '2026-12-18T12:00:00.000Z',
};
const lists = (viewingAs: SeatRole = 'admin', shortlists = [fromListing, pool]): Shortlists => ({
  ...context(viewingAs),
  shortlists,
});

const person = (id: string, name: string): PersonSummary => ({
  type: 'person',
  id,
  name,
  headline: 'Actor and voice artist',
  primaryDiscipline: 'actor',
  disciplines: ['actor', 'voice_artist'],
  location: 'Manchester',
  availability: 'available',
  experience: 'emerging',
  verified: id === 'mem-amara',
  skills: [],
  creditsCount: 2,
  portfolioCount: 3,
  synthetic: true,
});
const results = (items: PersonSummary[], extra: Partial<DiscoverPage> = {}): DiscoverPage => ({
  items,
  total: items.length,
  locations: ['Leeds', 'Manchester'],
  demo: true,
  ...extra,
});
const talent = (props: Partial<Parameters<typeof TalentSearch>[0]> = {}) =>
  render(
    <TalentSearch
      organizationId="org-harbor-lane"
      viewingAs="recruiter"
      seat="admin"
      filters={{}}
      result={results([person('mem-amara', 'Amara Okafor'), person('mem-leo', 'Leo Marsh')])}
      shortlists={[fromListing, pool]}
      {...props}
    />,
  );

describe('ShortlistList', () => {
  it('lists each shortlist with where it came from, and keeps the viewpoint in its link', () => {
    render(<ShortlistList page={lists('reviewer')} now={now} />);
    const rows = within(screen.getByRole('list', { name: 'Shortlists' }));
    expect(rows.getByRole('link', { name: 'Shortlist: Lead role' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/shortlists/sl-opp-1?as=reviewer',
    );
    expect(rows.getByText('1 person')).toBeInTheDocument();
    expect(rows.getByText('2 people')).toBeInTheDocument();
    expect(rows.getByText('From a listing')).toBeInTheDocument();
    expect(rows.getByText('Saved from talent search')).toBeInTheDocument();
    expect(rows.getByText(/Listing: Lead role\. Started by Ruth Adeyemi\./)).toBeInTheDocument();
  });

  it('says lists are private and has no control that changes anything', () => {
    render(<ShortlistList page={lists()} now={now} />);
    expect(screen.getByRole('note')).toHaveTextContent(
      /private to this organization.*not told.*nothing can be changed here/i,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('explains an organization with no shortlists', () => {
    render(<ShortlistList page={lists('admin', [])} now={now} />);
    expect(screen.getByRole('heading', { name: 'No shortlists yet' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Shortlists' })).not.toBeInTheDocument();
  });
});

describe('ShortlistView', () => {
  const detail: Shortlist = {
    ...context('admin'),
    shortlist: fromListing,
    entries: [
      {
        id: 'e1',
        name: 'Amara Okafor',
        headline: 'Actor',
        location: 'Manchester',
        profileId: 'mem-amara',
        application: { listingId: 'opp-1', applicantId: 'apl-3' },
        addedBy: 'Ruth Adeyemi',
        addedAt: '2026-12-19T12:00:00.000Z',
        notes: 2,
      },
      {
        id: 'e2',
        name: 'Noor Haddad',
        headline: 'Actor',
        location: 'Leeds',
        profileId: null,
        application: null,
        addedBy: 'Ben Foster',
        addedAt: '2026-12-20T12:00:00.000Z',
        notes: 0,
      },
    ],
  };

  it('links a person to their public profile and their application only when each exists', () => {
    render(<ShortlistView detail={detail} now={now} />);
    const rows = within(screen.getByRole('list', { name: 'People on this shortlist' }));
    expect(rows.getByRole('link', { name: 'Public profile of Amara Okafor' })).toHaveAttribute(
      'href',
      '/people/mem-amara',
    );
    expect(rows.getByRole('link', { name: 'Application from Amara Okafor' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings/opp-1/applicants/apl-3',
    );
    expect(rows.getByText('2 team notes')).toBeInTheDocument();
    expect(rows.getAllByRole('link')).toHaveLength(2);
    expect(rows.getByText('Noor Haddad')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('explains an empty shortlist', () => {
    render(<ShortlistView detail={{ ...detail, entries: [] }} now={now} />);
    expect(screen.getByRole('heading', { name: 'Nobody on this shortlist' })).toBeInTheDocument();
  });
});

describe('TalentSearch', () => {
  it('shows public profiles, linking to them, and which shortlists each person is on', () => {
    talent();
    const rows = within(screen.getByRole('list', { name: 'Talent search results' }));
    expect(rows.getByRole('link', { name: 'Amara Okafor' })).toHaveAttribute(
      'href',
      '/people/mem-amara',
    );
    expect(rows.getByText('On your shortlists: New voices to watch')).toBeInTheDocument();
    expect(rows.getAllByText(/On your shortlists/)).toHaveLength(1);
    expect(screen.getByRole('note')).toHaveTextContent(
      /only what members have made public.*nothing can be changed here/i,
    );
  });

  it('is an ordinary search form that keeps the viewpoint and has no save or message control', () => {
    talent({ filters: { q: 'voice', group: 'performance', available: 'true' } });
    const form = screen.getByRole('search', { name: 'Search talent' });
    expect(form).toHaveAttribute('method', 'get');
    expect(form).toHaveAttribute('action', '/workspace/org-harbor-lane/talent');
    expect(form.querySelector('input[name="as"]')).toHaveValue('recruiter');
    expect(screen.getByRole('searchbox')).toHaveValue('voice');
    expect(screen.getByRole('combobox', { name: 'Discipline' })).toHaveValue('performance');
    expect(screen.getByRole('checkbox', { name: 'Available now' })).toBeChecked();
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/talent?as=recruiter',
    );
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Search']);
  });

  it('offers the next page with the same search', () => {
    talent({
      filters: { q: 'voice' },
      result: results([person('mem-amara', 'Amara Okafor')], { total: 9, nextCursor: 'c2' }),
    });
    expect(screen.getByText('9 people with a public profile, showing 1')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Next results' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/talent?q=voice&cursor=c2&as=recruiter',
    );
  });

  it('tells no matches apart from a search that could not run', () => {
    const { unmount } = talent({ filters: { q: 'zzz' }, result: results([]) });
    expect(screen.getByRole('heading', { name: 'No matches' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    unmount();
    talent({ filters: { q: 'voice' }, result: null });
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't run that search");
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/talent?q=voice&as=recruiter',
    );
  });

  it('shows a seat without talent search neither results nor shortlist names', () => {
    talent({ viewingAs: 'reviewer' });
    expect(
      screen.getByRole('heading', { name: 'Your seat does not include talent search' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('search')).not.toBeInTheDocument();
    expect(screen.queryByText('Amara Okafor')).not.toBeInTheDocument();
    expect(screen.queryByText(/New voices to watch/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Discover' })).toHaveAttribute(
      'href',
      '/discover',
    );
  });
});
