// Opportunities: browse, listing and application draft (slice 4).
import type {
  OpportunityDetail,
  OpportunityList,
  OpportunityListResult,
  OpportunitySummary,
} from '@film/contracts';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import {
  createMemoryDraftStore,
  type OpportunityDetailLoader,
  type OpportunityLoader,
} from '../opportunities';
import { ApplicationScreen } from '../screens/ApplicationScreen';
import { OpportunitiesScreen } from '../screens/OpportunitiesScreen';
import { OpportunityScreen } from '../screens/OpportunityScreen';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

beforeAll(() =>
  jest.useFakeTimers({
    now: new Date('2026-12-21T12:00:00Z'),
    doNotFake: [
      'nextTick',
      'setImmediate',
      'queueMicrotask',
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
    ],
  }),
);
afterAll(() => jest.useRealTimers());
beforeEach(() => mockPush.mockClear());

const summary = (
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
const listLoader = () => jest.fn<ReturnType<OpportunityLoader>, Parameters<OpportunityLoader>>();

const detail: OpportunityDetail = {
  ...summary('opp-mara', 'Lead role: Mara'),
  description: 'Mara returns to the fishing town.',
  sections: [{ heading: 'The role', items: ['Playing age 25 to 35'] }],
  eligibility: ['You must be 18 or over.'],
  dates: 'Spring 2027',
  applyMode: 'application',
  materials: [
    { key: 'headshot', kind: 'headshot', label: 'Headshot', required: true, originalWork: false },
    {
      key: 'tape',
      kind: 'self_tape',
      label: 'Self-tape',
      required: true,
      originalWork: true,
      note: 'Up to 3 minutes.',
    },
    { key: 'reel', kind: 'showreel', label: 'Showreel', required: false, originalWork: true },
  ],
  questions: [
    { key: 'available', label: 'Are you available?', type: 'yes_no', required: true, maxLength: 3 },
    { key: 'accent', label: 'Which accents?', type: 'text', required: true, maxLength: 20 },
    { key: 'why', label: 'Anything else?', type: 'long_text', required: false, maxLength: 30 },
  ],
  reviewedBy: 'Applications are read by Harbor Lane Casting, not by the platform.',
  rightsNotice: 'Your tapes stay yours.',
};
const detailLoader = () =>
  jest.fn<ReturnType<OpportunityDetailLoader>, Parameters<OpportunityDetailLoader>>();
const found = (opportunity: OpportunityDetail = detail) =>
  detailLoader().mockResolvedValue({ ok: true, opportunity });

describe('OpportunitiesScreen', () => {
  it('loads listings, shows the count, and a card opens its listing', async () => {
    let resolve!: (result: OpportunityListResult) => void;
    const load = listLoader().mockImplementation(() => new Promise((r) => (resolve = r)));
    await render(<OpportunitiesScreen load={load} />);
    expect(screen.getByLabelText('Loading opportunities')).toBeOnTheScreen();
    resolve(ok(page([summary('opp-mara', 'Lead role: Mara')], { total: 14 })));
    const card = await screen.findByRole('link', {
      name: 'Lead role: Mara. Casting call. Harbor Lane Casting, verified partner. London. Paid · Union scale. Closes 18 Jan 2027 · 28 days left.',
    });
    expect(load).toHaveBeenCalledWith({ category: 'all' });
    expect(screen.getByText('All opportunities: 14 listings')).toBeOnTheScreen();
    expect(screen.getByText(/Every listing and organization shown is fictional/)).toBeOnTheScreen();
    expect(screen.getByText('For: Actor')).toBeOnTheScreen();
    await fireEvent.press(card);
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/opportunity/[id]',
      params: { id: 'opp-mara' },
    });
  });

  it('says when a listing is closing soon, closed, undated or open to everyone', async () => {
    const load = listLoader().mockResolvedValue(
      ok(
        page([
          summary('a', 'Session vocalist', { status: 'closing_soon', deadline: '2026-12-24' }),
          summary('b', 'Voice cast', { status: 'closed', deadline: '2026-11-30' }),
          summary('c', 'Meet-up', {
            kind: 'event',
            disciplines: [],
            deadline: undefined,
            compensation: 'free',
            compensationNote: undefined,
            organization: { id: 'o', name: 'Asante Films', verified: false },
          }),
        ]),
      ),
    );
    await render(<OpportunitiesScreen load={load} />);
    expect(
      await screen.findByRole('link', { name: /Session vocalist\. Casting call\. Closing soon\./ }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('link', { name: /Voice cast.*Closed 30 Nov 2026\./ }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('link', {
        name: 'Meet-up. Event. Asante Films. London. Free to take part. No closing date.',
      }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Open to everyone')).toBeOnTheScreen();
  });

  it('type, discipline, pay and location chips each search, combine, and toggle off', async () => {
    const load = listLoader().mockResolvedValue(ok(page([summary('x', 'Result')])));
    await render(<OpportunitiesScreen load={load} />);
    await screen.findByRole('link', { name: /Result/ });
    await fireEvent.press(screen.getByRole('button', { name: 'Jobs and gigs' }));
    await waitFor(() => expect(load).toHaveBeenLastCalledWith({ category: 'jobs' }));
    await screen.findByRole('link', { name: /Result/ });
    await fireEvent.press(screen.getByRole('button', { name: 'Music' }));
    await screen.findByRole('link', { name: /Result/ });
    await fireEvent.press(screen.getByRole('button', { name: 'Paid only' }));
    await screen.findByRole('link', { name: /Result/ });
    await fireEvent.press(screen.getByRole('button', { name: 'London' }));
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith({
        category: 'jobs',
        group: 'music',
        paid: 'true',
        location: 'London',
      }),
    );
    await screen.findByRole('link', { name: /Result/ });
    expect(screen.getByRole('button', { name: 'Jobs and gigs' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Paid only' })).toBeSelected();
    expect(
      screen.getByText('Jobs and gigs: for Music, in London, paid only: 1 listing'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Paid only' }));
    await waitFor(() =>
      expect(load).toHaveBeenLastCalledWith({
        category: 'jobs',
        group: 'music',
        paid: undefined,
        location: 'London',
      }),
    );
  });

  it('searches with the trimmed text from the keyboard', async () => {
    const load = listLoader().mockResolvedValue(ok(page([summary('x', 'Result')])));
    await render(<OpportunitiesScreen load={load} />);
    await screen.findByRole('link', { name: /Result/ });
    const box = screen.getByLabelText('Search by title, organization or role');
    await fireEvent.changeText(box, '  dancer ');
    await fireEvent(box, 'submitEditing');
    await waitFor(() => expect(load).toHaveBeenLastCalledWith({ category: 'all', q: 'dancer' }));
  });

  it('no matches offers a way back to everything; a failure keeps filters and retries', async () => {
    const load = listLoader()
      .mockResolvedValueOnce(ok(page([summary('a', 'Mara')])))
      .mockResolvedValueOnce(ok(page([], { total: 0 })))
      .mockResolvedValueOnce(ok(page([summary('a', 'Mara')])))
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([summary('e', 'Pitch clinic')])));
    await render(<OpportunitiesScreen load={load} />);
    await screen.findByRole('link', { name: /Mara/ });
    await fireEvent.press(screen.getByRole('button', { name: 'Programmes' }));
    expect(await screen.findByRole('header', { name: 'No listings match' })).toBeOnTheScreen();
    expect(screen.getByText('Programmes: no listings')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Show all opportunities' }));
    await screen.findByRole('link', { name: /Mara/ });
    expect(load).toHaveBeenLastCalledWith({ category: 'all' });

    await fireEvent.press(screen.getByRole('button', { name: 'Events' }));
    expect(
      await screen.findByRole('alert', { name: /We couldn't load opportunities/ }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: /Pitch clinic/ })).toBeOnTheScreen();
    expect(load).toHaveBeenLastCalledWith({ category: 'events' });
  });

  it('nothing published at all: says so, with no demo notice', async () => {
    const load = listLoader().mockResolvedValue(ok(page([], { demo: false })));
    await render(<OpportunitiesScreen load={load} />);
    expect(await screen.findByText('Nothing has been published here yet.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Show all opportunities' })).toBeNull();
    expect(screen.queryByText(/fictional/)).toBeNull();
  });

  it('scrolling to the end loads the next page; a failure keeps the list and can be retried', async () => {
    const load = listLoader()
      .mockResolvedValueOnce(ok(page([summary('a', 'First')], { total: 2, nextCursor: 'c1' })))
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(ok(page([summary('b', 'Second')])));
    await render(<OpportunitiesScreen load={load} />);
    await screen.findByRole('link', { name: /First/ });
    await fireEvent(screen.getByTestId('opportunity-results'), 'endReached');
    expect(await screen.findByRole('alert', { name: /We couldn't load more/ })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /First/ })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try loading more again' }));
    expect(await screen.findByRole('link', { name: /Second/ })).toBeOnTheScreen();
    expect(load).toHaveBeenLastCalledWith({ category: 'all' }, 'c1');
  });
});

describe('OpportunityScreen', () => {
  it('shows the listing: facts, who can apply, what is needed and how work is treated', async () => {
    let resolve!: (result: Awaited<ReturnType<OpportunityDetailLoader>>) => void;
    const load = detailLoader().mockImplementation(() => new Promise((r) => (resolve = r)));
    const onApply = jest.fn();
    await render(
      <OpportunityScreen id="opp-mara" load={load} onBack={jest.fn()} onApply={onApply} />,
    );
    expect(screen.getByLabelText('Loading opportunity')).toBeOnTheScreen();
    resolve({ ok: true, opportunity: detail });
    expect(await screen.findByRole('header', { name: 'Lead role: Mara' })).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith('opp-mara');
    expect(screen.getByText('Harbor Lane Casting · ✓ Verified partner')).toBeOnTheScreen();
    expect(screen.getByLabelText('Pay: Paid · Union scale')).toBeOnTheScreen();
    expect(screen.getByLabelText('Apply by: Closes 18 Jan 2027 · 28 days left')).toBeOnTheScreen();
    expect(screen.getByLabelText('For: Actor')).toBeOnTheScreen();
    expect(screen.getByText('• You must be 18 or over.')).toBeOnTheScreen();
    expect(screen.getByText('• Self-tape (required) · Up to 3 minutes.')).toBeOnTheScreen();
    expect(screen.getByText('• Showreel (optional)')).toBeOnTheScreen();
    expect(screen.getByText('3 short questions.')).toBeOnTheScreen();
    expect(screen.getByText('Your tapes stay yours.')).toBeOnTheScreen();
    expect(screen.getByText(/not by the platform/)).toBeOnTheScreen();
    expect(
      screen.getByText(/This opportunity and its organization are fictional/),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Prepare an application' }));
    expect(onApply).toHaveBeenCalledWith('opp-mara');
  });

  it('a closed listing stays readable but offers no way to apply', async () => {
    const onBack = jest.fn();
    const load = found({ ...detail, status: 'closed', deadline: '2026-11-30' });
    await render(
      <OpportunityScreen id="opp-mara" load={load} onBack={onBack} onApply={jest.fn()} />,
    );
    expect(
      await screen.findByRole('header', { name: 'This listing has closed' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('It stopped taking applications on 30 Nov 2026.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Prepare/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Browse open opportunities' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('an event asks for a request for a place and is open to everyone', async () => {
    const load = found({
      ...detail,
      kind: 'event',
      applyMode: 'rsvp',
      disciplines: [],
      materials: [],
      questions: [],
      organization: { id: 'o', name: 'Asante Films', verified: false },
    });
    await render(<OpportunityScreen id="evt" load={load} onBack={jest.fn()} onApply={jest.fn()} />);
    expect(
      await screen.findByRole('button', { name: 'Prepare a request for a place' }),
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('For: Everyone')).toBeOnTheScreen();
    expect(screen.getByText('Asante Films · Not yet verified')).toBeOnTheScreen();
    expect(screen.getByText('No questions.')).toBeOnTheScreen();
  });

  it('a missing listing explains and offers the way back; a failure can be retried', async () => {
    const onBack = jest.fn();
    const missing = detailLoader().mockResolvedValue({ ok: false, reason: 'not_found' });
    const first = await render(
      <OpportunityScreen id="x" load={missing} onBack={onBack} onApply={jest.fn()} />,
    );
    expect(
      await screen.findByRole('header', { name: "This opportunity isn't available" }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to Opportunities' }));
    expect(onBack).toHaveBeenCalled();
    await first.unmount();

    const flaky = detailLoader()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce({ ok: true, opportunity: detail });
    await render(
      <OpportunityScreen id="opp-mara" load={flaky} onBack={jest.fn()} onApply={jest.fn()} />,
    );
    expect(
      await screen.findByRole('alert', { name: /We couldn't load this opportunity/ }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('header', { name: 'Lead role: Mara' })).toBeOnTheScreen();
  });
});

describe('ApplicationScreen', () => {
  const open = async (opportunity = detail, drafts = createMemoryDraftStore()) => {
    const view = await render(
      <ApplicationScreen
        id={opportunity.id}
        load={found(opportunity)}
        drafts={drafts}
        onBack={jest.fn()}
      />,
    );
    await screen.findByRole('header', { name: /Your application|Request a place/ });
    return { drafts, view };
  };
  const fillRequired = async () => {
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Headshot (required)' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Self-tape (required)' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Yes, Are you available?' }));
    await fireEvent.changeText(screen.getByLabelText('Which accents?'), 'Geordie');
    await fireEvent.press(screen.getByRole('checkbox', { name: /This is my own work/ }));
  };

  it('says plainly that nothing is sent, and offers no way to send', async () => {
    await open();
    expect(
      screen.getByText(/Nothing is sent to Harbor Lane Casting or to the platform/),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /send|submit|apply/i })).toBeNull();
    expect(screen.getByText('0 of 5 required items done.')).toBeOnTheScreen();
    expect(screen.getByText('Your tapes stay yours.')).toBeOnTheScreen();
    expect(screen.getByText('Closes 18 Jan 2027 · 28 days left')).toBeOnTheScreen();
  });

  it('checking an empty draft announces every problem and marks each field', async () => {
    await open();
    expect(screen.queryByRole('alert')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Check my application' }));
    const alert = screen.getByRole('alert');
    expect(alert.props.accessibilityLabel).toBe(
      '5 things need attention. Headshot is required. Self-tape is required. Choose yes or no. Answer this question. Confirm that this work is yours to submit.',
    );
    expect(screen.getByText('Headshot is required.')).toBeOnTheScreen();
    expect(screen.getByText('Choose yes or no.')).toBeOnTheScreen();
    expect(screen.getByText('Answer this question.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Which accents?').props.accessibilityHint).toBe(
      'Answer this question.',
    );
    expect(screen.queryByText('Your draft is complete')).toBeNull();
  });

  it('errors clear as items are fixed; a complete draft is confirmed and still not sent', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Check my application' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Headshot (required)' }));
    expect(screen.getByRole('checkbox', { name: 'Headshot (required)' })).toBeChecked();
    expect(screen.queryByText('Headshot is required.')).toBeNull();
    expect(screen.getByText('1 of 5 required items done.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Headshot (required)' }));
    await fillRequired();
    expect(screen.getByText('5 of 5 required items done.')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('radio', { name: 'Yes, Are you available?' })).toBeChecked();
    expect(screen.getByRole('header', { name: 'Your draft is complete' })).toBeOnTheScreen();
    expect(screen.getByText(/Nothing has been sent\./)).toBeOnTheScreen();
  });

  it('enforces length limits, on optional answers too, with a count', async () => {
    await open();
    await fillRequired();
    await fireEvent.changeText(screen.getByLabelText('Anything else? (optional)'), 'x'.repeat(31));
    expect(screen.getByText('31 of 30 characters')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Check my application' }));
    expect(screen.getByText('Shorten this answer to 30 characters (it has 31).')).toBeOnTheScreen();
    expect(screen.getByRole('alert').props.accessibilityLabel).toMatch(
      /^One thing needs attention\./,
    );
  });

  it('keeps the draft while the app is open: leaving and returning restores it', async () => {
    const { drafts, view } = await open();
    await fireEvent.changeText(screen.getByLabelText('Which accents?'), 'Geordie');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Headshot (required)' }));
    await waitFor(() =>
      expect(drafts.read('opp-mara')).toMatchObject({
        materialsReady: { headshot: true },
        answers: { accent: 'Geordie' },
      }),
    );
    await view.unmount();
    await open(detail, drafts);
    expect(screen.getByText('We restored the draft you started earlier.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Which accents?').props.value).toBe('Geordie');
    expect(screen.getByRole('checkbox', { name: 'Headshot (required)' })).toBeChecked();
    // Drafts are per listing.
    expect(drafts.read('opp-other')).toBeUndefined();
  });

  it('clearing asks first; keeping keeps, clearing empties the form and the store', async () => {
    const { drafts } = await open();
    expect(screen.queryByRole('button', { name: 'Clear draft' })).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Which accents?'), 'Geordie');
    await fireEvent.press(screen.getByRole('button', { name: 'Clear draft' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Keep my draft' }));
    expect(screen.getByLabelText('Which accents?').props.value).toBe('Geordie');
    await fireEvent.press(screen.getByRole('button', { name: 'Clear draft' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Yes, clear it' }));
    expect(screen.getByLabelText('Which accents?').props.value).toBe('');
    expect(screen.getByText(/Draft cleared\./)).toBeOnTheScreen();
    await waitFor(() => expect(drafts.read('opp-mara')).toBeUndefined());
  });

  it('an event request has no materials and no rights confirmation', async () => {
    await open({
      ...detail,
      id: 'evt',
      kind: 'event',
      applyMode: 'rsvp',
      materials: [],
      questions: [
        { key: 'access', label: 'Access needs?', type: 'text', required: false, maxLength: 50 },
      ],
    });
    expect(screen.getByRole('header', { name: 'Request a place' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'What to prepare' })).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByText('Nothing is required for this request.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Check my request' }));
    expect(screen.getByRole('header', { name: 'Your draft is complete' })).toBeOnTheScreen();
  });

  it('a closed or missing listing cannot be applied for; a failure can be retried', async () => {
    const onBack = jest.fn();
    const closed = await render(
      <ApplicationScreen
        id="opp-mara"
        load={found({ ...detail, status: 'closed', deadline: '2026-11-30' })}
        onBack={onBack}
      />,
    );
    expect(
      await screen.findByRole('header', { name: 'This listing has closed' }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Check my/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Go back' }));
    expect(onBack).toHaveBeenCalled();
    await closed.unmount();

    const missing = await render(
      <ApplicationScreen
        id="x"
        load={detailLoader().mockResolvedValue({ ok: false, reason: 'not_found' })}
        onBack={jest.fn()}
      />,
    );
    expect(
      await screen.findByRole('header', { name: "This opportunity isn't available" }),
    ).toBeOnTheScreen();
    await missing.unmount();

    const flaky = detailLoader()
      .mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
      .mockResolvedValueOnce({ ok: true, opportunity: detail });
    await render(<ApplicationScreen id="opp-mara" load={flaky} onBack={jest.fn()} />);
    expect(
      await screen.findByRole('alert', { name: /We couldn't load this opportunity/ }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('header', { name: 'Your application' })).toBeOnTheScreen();
  });
});
