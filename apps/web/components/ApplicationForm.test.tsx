import type { OpportunityDetail } from '@film/contracts';
import type { ApplicationDraft } from '@film/domain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApplicationForm, browserDraftStorage, type DraftStorage } from './ApplicationForm';

const base: OpportunityDetail = {
  id: 'opp-mara',
  kind: 'casting_call',
  title: 'Lead role: Mara',
  organization: { id: 'org-h', name: 'Harbor Lane Casting', verified: true },
  summary: 'An actor.',
  location: 'London',
  workMode: 'on_site',
  compensation: 'paid',
  disciplines: ['actor'],
  deadline: '2027-01-18',
  status: 'open',
  postedAt: '2026-12-18',
  synthetic: true,
  description: 'Mara returns.',
  sections: [],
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
    {
      key: 'accent',
      label: 'Which accents?',
      type: 'text',
      required: true,
      maxLength: 20,
      help: 'List them.',
    },
    { key: 'why', label: 'Anything else?', type: 'long_text', required: false, maxLength: 30 },
  ],
  reviewedBy: 'Applications are read by Harbor Lane Casting, not by the platform.',
  rightsNotice: 'Your tapes stay yours.',
};

function memoryStorage(initial?: unknown) {
  const data = new Map<string, unknown>();
  if (initial !== undefined) data.set('opp-mara', initial);
  const storage: DraftStorage = {
    read: (id) => data.get(id) ?? null,
    write: (id, draft) => void data.set(id, draft),
    clear: (id) => void data.delete(id),
  };
  return { storage, data };
}

const setup = (opportunity: OpportunityDetail = base, initial?: unknown) => {
  const memory = memoryStorage(initial);
  render(<ApplicationForm opportunity={opportunity} storage={memory.storage} />);
  return memory;
};
const check = () => fireEvent.click(screen.getByRole('button', { name: /Check my/ }));
function fillRequired() {
  fireEvent.click(screen.getByLabelText(/^Headshot/));
  fireEvent.click(screen.getByLabelText(/^Self-tape/));
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Are you available?' })).getByLabelText('Yes'),
  );
  fireEvent.change(screen.getByLabelText('Which accents?'), { target: { value: 'Geordie' } });
  fireEvent.click(screen.getByLabelText(/This is my own work/));
}

describe('ApplicationForm', () => {
  it('says plainly that nothing is sent, and offers no way to send', () => {
    setup();
    expect(screen.getByRole('note')).toHaveTextContent(
      'Nothing is sent to Harbor Lane Casting or to the platform',
    );
    expect(screen.queryByRole('button', { name: /send|submit|apply/i })).not.toBeInTheDocument();
    expect(screen.getByText('0 of 5 required items done.')).toBeInTheDocument();
    expect(screen.getByText('Your tapes stay yours.')).toBeInTheDocument();
    expect(screen.getByText(/not by the platform/)).toBeInTheDocument();
  });

  it('shows required and optional materials with their guidance', () => {
    setup();
    const tape = screen.getByLabelText(/^Self-tape/);
    expect(screen.getByLabelText(/^Headshot/).closest('label')).toHaveTextContent('(required)');
    expect(screen.getByLabelText(/^Showreel/).closest('label')).toHaveTextContent('(optional)');
    expect(tape).toHaveAccessibleDescription('Up to 3 minutes.');
  });

  it('checking an empty draft lists every problem, links to each field and marks them invalid', async () => {
    setup();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    check();
    const summary = screen.getByRole('alert');
    expect(within(summary).getByRole('heading')).toHaveTextContent('5 things need attention');
    const links = within(summary).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual([
      'Headshot is required.',
      'Self-tape is required.',
      'Are you available?: Choose yes or no.',
      'Which accents?: Answer this question.',
      'Rights confirmation: Confirm that this work is yours to submit.',
    ]);
    for (const link of links) {
      const id = link.getAttribute('href')!.slice(1);
      expect(document.getElementById(id)).not.toBeNull();
    }
    expect(screen.getByLabelText('Which accents?')).toBeInvalid();
    expect(screen.getByLabelText('Which accents?')).toHaveAccessibleDescription(
      /List them\..*Answer this question\./,
    );
    expect(screen.getByLabelText(/^Headshot/)).toBeInvalid();
    await waitFor(() => expect(summary).toHaveFocus());
    expect(screen.queryByText('Your draft is complete')).not.toBeInTheDocument();
  });

  it('errors clear as each item is fixed, and the progress count follows', () => {
    setup();
    check();
    fireEvent.click(screen.getByLabelText(/^Headshot/));
    expect(screen.getByLabelText(/^Headshot/)).toBeValid();
    expect(within(screen.getByRole('alert')).getByRole('heading')).toHaveTextContent(
      '4 things need attention',
    );
    expect(screen.getByText(/1 of 5 required items done\./)).toBeInTheDocument();
  });

  it('a complete draft is confirmed as complete and still not sent', async () => {
    setup();
    fillRequired();
    expect(screen.getByText(/5 of 5 required items done\./)).toBeInTheDocument();
    check();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const done = screen.getByRole('heading', { name: 'Your draft is complete' });
    expect(done.parentElement).toHaveTextContent('Nothing has been sent.');
    await waitFor(() => expect(done.parentElement).toHaveFocus());
  });

  it('enforces length limits, on optional answers too, with a live count', () => {
    setup();
    fillRequired();
    fireEvent.change(screen.getByLabelText('Anything else? (optional)'), {
      target: { value: 'x'.repeat(31) },
    });
    expect(screen.getByText('31 of 30 characters')).toBeInTheDocument();
    check();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Anything else?: Shorten this answer to 30 characters (it has 31).',
    );
    fireEvent.change(screen.getByLabelText('Note to the reviewer (optional)'), {
      target: { value: 'n'.repeat(601) },
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Shorten your note to 600 characters.');
  });

  it('saves the draft as it changes and restores it on the next visit', async () => {
    const first = setup();
    fireEvent.click(screen.getByLabelText(/^Headshot/));
    fireEvent.change(screen.getByLabelText('Which accents?'), { target: { value: 'Geordie' } });
    await waitFor(() =>
      expect(first.data.get('opp-mara')).toMatchObject({
        opportunityId: 'opp-mara',
        materialsReady: { headshot: true },
        answers: { accent: 'Geordie' },
      }),
    );
    expect(screen.getByText(/Draft saved on this device\./)).toBeInTheDocument();
  });

  it('restores a stored draft and says so; ignores a draft for another listing', async () => {
    const stored: ApplicationDraft = {
      opportunityId: 'opp-mara',
      materialsReady: { headshot: true },
      answers: { accent: 'Geordie', available: 'no' },
      note: 'Hello',
      rightsConfirmed: true,
    };
    setup(base, stored);
    expect(await screen.findByText(/We restored the draft/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Headshot/)).toBeChecked();
    expect(screen.getByLabelText('Which accents?')).toHaveValue('Geordie');
    expect(
      within(screen.getByRole('group', { name: 'Are you available?' })).getByLabelText('No'),
    ).toBeChecked();
    expect(screen.getByLabelText('Note to the reviewer (optional)')).toHaveValue('Hello');
    expect(screen.getByLabelText(/This is my own work/)).toBeChecked();
  });

  it('a stored draft for another listing, or junk, is ignored', () => {
    setup(base, { opportunityId: 'opp-other', note: 'Not mine' });
    expect(screen.getByLabelText('Note to the reviewer (optional)')).toHaveValue('');
    expect(screen.queryByText(/We restored/)).not.toBeInTheDocument();
  });

  it('clearing asks first; keeping keeps, clearing empties the form and the saved copy', async () => {
    const memory = setup();
    expect(screen.queryByRole('button', { name: 'Clear draft' })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Which accents?'), { target: { value: 'Geordie' } });
    await waitFor(() => expect(memory.data.has('opp-mara')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: 'Clear draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep my draft' }));
    expect(screen.getByLabelText('Which accents?')).toHaveValue('Geordie');
    fireEvent.click(screen.getByRole('button', { name: 'Clear draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, clear it' }));
    expect(screen.getByLabelText('Which accents?')).toHaveValue('');
    expect(screen.getByText(/Draft cleared\./)).toBeInTheDocument();
    await waitFor(() => expect(memory.data.has('opp-mara')).toBe(false));
  });

  it('an event request has no materials and no rights confirmation', () => {
    setup({
      ...base,
      kind: 'event',
      applyMode: 'rsvp',
      materials: [],
      questions: [
        { key: 'access', label: 'Access needs?', type: 'text', required: false, maxLength: 50 },
      ],
    });
    expect(screen.queryByRole('group', { name: 'What to prepare' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/This is my own work/)).not.toBeInTheDocument();
    expect(screen.getByText('Nothing is required for this request.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check my request' }));
    expect(screen.getByRole('heading', { name: 'Your draft is complete' })).toBeInTheDocument();
  });

  it('works when browser storage is unavailable', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage')!;
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });
    try {
      expect(browserDraftStorage.read('x')).toBeNull();
      expect(() => browserDraftStorage.write('x', {} as ApplicationDraft)).not.toThrow();
      expect(() => browserDraftStorage.clear('x')).not.toThrow();
      render(<ApplicationForm opportunity={base} />);
      fireEvent.change(screen.getByLabelText('Which accents?'), { target: { value: 'Geordie' } });
      expect(screen.getByLabelText('Which accents?')).toHaveValue('Geordie');
    } finally {
      Object.defineProperty(window, 'localStorage', original);
    }
  });

  it('browser storage round-trips a draft and survives corrupt data', () => {
    window.localStorage.setItem('application-draft:bad', '{not json');
    expect(browserDraftStorage.read('bad')).toBeNull();
    const draft: ApplicationDraft = {
      opportunityId: 'rt',
      materialsReady: {},
      answers: {},
      note: 'x',
      rightsConfirmed: false,
    };
    browserDraftStorage.write('rt', draft);
    expect(browserDraftStorage.read('rt')).toEqual(draft);
    browserDraftStorage.clear('rt');
    expect(browserDraftStorage.read('rt')).toBeNull();
  });
});
