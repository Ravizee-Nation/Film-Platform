import type { ApplicantBoard, ApplicantDetail } from '@film/contracts';
import { seatRolePermissions, type ListingDraft, type SeatRole } from '@film/domain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ListingStorage } from '../../lib/listing-storage';
import { ApplicantList, ApplicantView } from './Applicants';
import { ListingEditor } from './ListingEditor';

const now = new Date('2026-12-21T12:00:00.000Z');
const organization = { id: 'org-harbor-lane', name: 'Harbor Lane Casting', verified: true };

function memoryStorage(initial?: unknown) {
  const held = new Map<string, unknown>();
  if (initial !== undefined) held.set(organization.id, initial);
  const storage: ListingStorage = {
    read: (id) => held.get(id) ?? null,
    write: (id, draft) => void held.set(id, draft),
    clear: (id) => void held.delete(id),
  };
  return { storage, held };
}

const complete: ListingDraft = {
  organizationId: organization.id,
  title: 'Supporting cast for a returning drama',
  kind: 'casting_call',
  summary: 'Three supporting roles.',
  description: 'A returning drama needs three supporting actors.',
  location: 'Liverpool',
  workMode: 'on_site',
  compensation: 'paid',
  compensationNote: 'Union scale',
  dates: 'Six weeks from March 2027',
  deadline: '2027-01-31',
  materials: ['headshot', 'self_tape'],
  termsAccepted: true,
};
const editor = (props: Partial<Parameters<typeof ListingEditor>[0]> = {}) =>
  render(
    <ListingEditor
      organization={organization}
      canSend
      now={() => now}
      storage={memoryStorage().storage}
      {...props}
    />,
  );

describe('ListingEditor', () => {
  it('says it is a device draft and has no way to send or publish', async () => {
    editor();
    expect(await screen.findByRole('note')).toHaveTextContent(/Nothing is sent to the agency/);
    expect(screen.queryByRole('button', { name: /send|publish|submit/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear draft' })).toBeDisabled();
  });

  it('lists what is missing, linked to each field, only after checking', async () => {
    editor();
    await screen.findByRole('form', { name: 'New listing' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check this listing' }));
    const summary = within(await screen.findByRole('alert'));
    expect(summary.getByRole('heading')).toHaveTextContent('9 things need attention');
    expect(summary.getByRole('link', { name: /^Title:/ })).toHaveAttribute(
      'href',
      '#listing-title',
    );
    expect(summary.getByRole('link', { name: /^Submission terms:/ })).toHaveAttribute(
      'href',
      '#listing-termsAccepted',
    );
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
  });

  it('saves as you type and restores the draft later', async () => {
    const { storage, held } = memoryStorage();
    const first = editor({ storage });
    fireEvent.change(await screen.findByLabelText('Title'), { target: { value: 'Runner' } });
    fireEvent.click(screen.getByLabelText('Headshot'));
    await waitFor(() =>
      expect(held.get(organization.id)).toMatchObject({ title: 'Runner', materials: ['headshot'] }),
    );
    first.unmount();
    editor({ storage });
    expect(await screen.findByLabelText('Title')).toHaveValue('Runner');
    expect(screen.getByRole('status')).toHaveTextContent('We restored the draft');
  });

  it('asks unpaid work to say what is offered instead', async () => {
    editor({
      storage: memoryStorage({ ...complete, compensation: 'unpaid', compensationNote: '' }).storage,
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Check this listing' }));
    expect(
      within(await screen.findByRole('alert')).getByRole('link', { name: /instead of pay/ }),
    ).toHaveAttribute('href', '#listing-compensationNote');
  });

  it('a complete listing is told nothing has been sent, and who would send it', async () => {
    const first = editor({ storage: memoryStorage(complete).storage });
    fireEvent.click(await screen.findByRole('button', { name: 'Check this listing' }));
    expect(
      await screen.findByRole('heading', {
        name: 'This listing is complete. Nothing has been sent.',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Sending it to the agency for approval opens with partner accounts/),
    ).toBeInTheDocument();
    first.unmount();

    editor({ storage: memoryStorage(complete).storage, canSend: false });
    fireEvent.click(await screen.findByRole('button', { name: 'Check this listing' }));
    expect(await screen.findByText(/An Admin or Owner sends listings/)).toBeInTheDocument();
  });

  it('tells an unverified organization the listing must wait for verification', async () => {
    editor({
      storage: memoryStorage(complete).storage,
      organization: { ...organization, verified: false },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Check this listing' }));
    expect(await screen.findByText(/it can only ask for collaborators/)).toBeInTheDocument();
  });

  it('points out when people’s own creative work is asked for, and shows the fixed terms', async () => {
    editor();
    await screen.findByRole('form', { name: 'New listing' });
    expect(screen.getByText(/gives you no ownership of it/)).toBeInTheDocument();
    expect(screen.queryByText(/asks for people’s own creative work/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Script or screenplay'));
    expect(screen.getByText(/asks for people’s own creative work/)).toBeInTheDocument();
  });

  it('clears the draft only after confirming', async () => {
    const { storage, held } = memoryStorage(complete);
    editor({ storage });
    fireEvent.click(await screen.findByRole('button', { name: 'Clear draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(screen.getByLabelText('Title')).toHaveValue(complete.title);
    fireEvent.click(screen.getByRole('button', { name: 'Clear draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes, clear the draft' }));
    expect(screen.getByLabelText('Title')).toHaveValue('');
    await waitFor(() => expect(held.has(organization.id)).toBe(false));
    expect(screen.getByRole('status')).toHaveTextContent('Draft cleared.');
  });
});

const context = (viewingAs: SeatRole) => ({
  viewer: { name: 'Maya Collins' },
  organization,
  seat: 'admin' as const,
  viewingAs,
  permissions: [...seatRolePermissions[viewingAs]],
  listing: {
    id: 'opp-1',
    opportunityId: 'opp-1' as string | null,
    title: 'Lead role',
    kind: 'casting_call' as const,
    state: 'published' as const,
  },
  synthetic: true as const,
});
const ada = {
  id: 'apl-1',
  name: 'Ada Bright',
  headline: 'Working actor',
  location: 'Leeds',
  profileId: null,
  stage: 'new' as const,
  appliedAt: '2026-12-21T10:00:00.000Z',
  notes: 0,
};
const amara = {
  ...ada,
  id: 'apl-2',
  name: 'Amara Okafor',
  profileId: 'mem-amara',
  stage: 'shortlisted' as const,
  notes: 2,
};
const board = (viewingAs: SeatRole = 'admin'): ApplicantBoard => ({
  ...context(viewingAs),
  applicants: [ada, amara],
});

describe('ApplicantList', () => {
  it('lists applicants with stage counts, and has no controls that decide anything', () => {
    render(<ApplicantList board={board()} filter="all" now={now} />);
    const stages = within(screen.getByRole('navigation', { name: 'Applicant stages' }));
    expect(stages.getByRole('link', { name: 'All (2)' })).toHaveAttribute('aria-current', 'page');
    expect(stages.getByRole('link', { name: 'Shortlisted (1)' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings/opp-1/applicants?filter=shortlisted',
    );
    const rows = within(screen.getByRole('list', { name: 'Applicants' }));
    expect(rows.getByRole('link', { name: 'Ada Bright' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings/opp-1/applicants/apl-1',
    );
    expect(rows.getByText('2 team notes')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(/nothing can be changed here/);
  });

  it('filters by stage, keeps the viewpoint in every link, and explains an empty stage', () => {
    const first = render(
      <ApplicantList board={board('reviewer')} filter="shortlisted" now={now} />,
    );
    expect(screen.queryByRole('link', { name: 'Ada Bright' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Amara Okafor' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings/opp-1/applicants/apl-2?as=reviewer',
    );
    expect(screen.getByRole('link', { name: 'To review (1)' })).toHaveAttribute(
      'href',
      '/workspace/org-harbor-lane/listings/opp-1/applicants?filter=new&as=reviewer',
    );
    expect(screen.getByRole('note')).toHaveTextContent(/A Reviewer seat reads applications/);
    first.unmount();
    render(<ApplicantList board={board()} filter="declined" now={now} />);
    expect(
      screen.getByRole('heading', { name: 'Nobody in "Not progressing"' }),
    ).toBeInTheDocument();
  });

  it('says a listing that is not published has no applicants', () => {
    const draft = { ...board(), applicants: [] };
    draft.listing = { ...draft.listing, opportunityId: null, state: 'draft' };
    render(<ApplicantList board={draft} filter="all" now={now} />);
    expect(
      screen.getByRole('heading', { name: 'This listing is not published' }),
    ).toBeInTheDocument();
  });
});

describe('ApplicantView', () => {
  const detail: ApplicantDetail = {
    ...context('admin'),
    applicant: amara,
    materials: [
      { label: 'Headshot', kind: 'headshot', provided: true, originalWork: false },
      { label: 'Showreel', kind: 'showreel', provided: false, originalWork: true },
    ],
    answers: [{ question: 'Are you available in spring?', answer: 'Yes' }],
    note: 'Happy to send more.',
    rightsNotice: 'Used only to assess this application.',
    teamNotes: [
      {
        id: 'n1',
        author: 'Ben Foster',
        role: 'recruiter',
        at: '2026-12-21T09:00:00.000Z',
        body: 'Strong.',
      },
    ],
  };

  it('shows what was sent, the terms that bind the organization, answers and team notes', () => {
    render(<ApplicantView detail={detail} now={now} />);
    expect(screen.getByRole('link', { name: 'See their public profile' })).toHaveAttribute(
      'href',
      '/people/mem-amara',
    );
    expect(
      screen.getByText(/Nothing else of theirs is visible to Harbor Lane Casting/),
    ).toBeInTheDocument();
    expect(screen.getByText('Not sent')).toBeInTheDocument();
    expect(screen.getByText(/their own work/)).toBeInTheDocument();
    expect(screen.getByText('Used only to assess this application.')).toBeInTheDocument();
    expect(screen.getByText('Happy to send more.')).toBeInTheDocument();
    const notes = within(screen.getByRole('list', { name: 'Team notes' }));
    expect(notes.getByText(/Ben Foster · Recruiter/)).toBeInTheDocument();
    expect(screen.getByText(/Never shown to the applicant/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('handles an applicant with no public profile, no answers and no notes', () => {
    render(
      <ApplicantView
        detail={{ ...detail, applicant: ada, answers: [], note: '', teamNotes: [] }}
        now={now}
      />,
    );
    expect(screen.getByText('This person has no public profile.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Their answers' })).not.toBeInTheDocument();
    expect(screen.getByText('No notes yet.')).toBeInTheDocument();
  });
});
