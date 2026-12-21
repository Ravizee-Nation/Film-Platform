// Applicant review (slice 9).
import type {
  ApplicantBoard,
  ApplicantDetail,
  SampleApplicantResult,
  SampleApplicantsResult,
} from '@film/contracts';
import { seatRolePermissions, type SeatRole } from '@film/domain';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApplicantScreen } from '../screens/ApplicantScreen';
import { ApplicantsScreen } from '../screens/ApplicantsScreen';

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const context = (viewingAs: SeatRole) => ({
  viewer: { name: 'Maya Collins' },
  organization: { id: 'org-harbor-lane', name: 'Harbor Lane Casting', verified: true },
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
  profileId: null as string | null,
  stage: 'new' as const,
  appliedAt: hoursAgo(2),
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
const address = { organizationId: 'org-harbor-lane', listingId: 'opp-1' };

describe('ApplicantsScreen', () => {
  const handlers = { onBack: jest.fn(), onOpenApplicant: jest.fn() };
  beforeEach(() => Object.values(handlers).forEach((handler) => handler.mockClear()));

  it('lists applicants by stage and opens one; nothing can be decided', async () => {
    const load = jest.fn(async (): Promise<SampleApplicantsResult> => ({
      ok: true,
      board: board(),
    }));
    await render(<ApplicantsScreen address={address} load={load} {...handlers} />);
    expect(await screen.findByText('Lead role')).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith({ ...address, as: undefined });
    expect(screen.getByText(/nothing can be changed here/)).toBeOnTheScreen();
    expect(screen.getByText('All (2)')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Shortlisted (1)'));
    expect(screen.queryByRole('link', { name: /Ada Bright/ })).toBeNull();
    await fireEvent.press(screen.getByRole('link', { name: /Amara Okafor.*2 team notes/ }));
    expect(handlers.onOpenApplicant).toHaveBeenCalledWith('apl-2');
    await fireEvent.press(screen.getByText('Not progressing (0)'));
    expect(screen.getByText('Nobody in "Not progressing"')).toBeOnTheScreen();
    expect(
      screen.queryByRole('button', { name: /^(Shortlist|Decline|Message|Add note|Send)$/ }),
    ).toBeNull();
  });

  it('asks for the viewpoint it was opened with and words the seat note for it', async () => {
    const load = jest.fn(async (): Promise<SampleApplicantsResult> => ({
      ok: true,
      board: board('reviewer'),
    }));
    await render(
      <ApplicantsScreen address={{ ...address, as: 'reviewer' }} load={load} {...handlers} />,
    );
    expect(await screen.findByText(/A Reviewer seat reads applications/)).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith({ ...address, as: 'reviewer' });
  });

  it('explains an unpublished listing, a missing one and a failed load', async () => {
    const draft = { ...board(), applicants: [] };
    draft.listing = { ...draft.listing, opportunityId: null };
    const first = await render(
      <ApplicantsScreen
        address={address}
        load={async () => ({ ok: true, board: draft })}
        {...handlers}
      />,
    );
    expect(await screen.findByText('This listing is not published')).toBeOnTheScreen();
    await first.unmount();

    const second = await render(
      <ApplicantsScreen
        address={address}
        load={async () => ({ ok: false, reason: 'not_found' })}
        {...handlers}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Back' }));
    expect(handlers.onBack).toHaveBeenCalled();
    await second.unmount();

    let calls = 0;
    await render(
      <ApplicantsScreen
        address={address}
        load={async () =>
          ++calls === 1 ? { ok: false, reason: 'unavailable' } : { ok: true, board: board() }
        }
        {...handlers}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('All (2)')).toBeOnTheScreen();
  });
});

describe('ApplicantScreen', () => {
  const handlers = { onBack: jest.fn(), onOpenProfile: jest.fn() };
  beforeEach(() => Object.values(handlers).forEach((handler) => handler.mockClear()));
  const detail: ApplicantDetail = {
    ...context('admin'),
    applicant: amara,
    materials: [
      { label: 'Headshot', kind: 'headshot', provided: true, originalWork: false },
      { label: 'Reel', kind: 'showreel', provided: false, originalWork: true },
    ],
    answers: [{ question: 'Are you available in spring?', answer: 'Yes' }],
    note: 'Happy to send more.',
    rightsNotice: 'Used only to assess this application.',
    teamNotes: [
      { id: 'n1', author: 'Ben Foster', role: 'recruiter', at: hoursAgo(3), body: 'Strong.' },
    ],
  };
  const ok = (value: ApplicantDetail) => async (): Promise<SampleApplicantResult> => ({
    ok: true,
    detail: value,
  });

  it('shows what was sent, the terms, answers and team notes, and opens the public profile', async () => {
    const load = jest.fn(ok(detail));
    await render(
      <ApplicantScreen address={address} applicantId="apl-2" load={load} {...handlers} />,
    );
    expect(await screen.findByText('Amara Okafor')).toBeOnTheScreen();
    expect(load).toHaveBeenCalledWith({ ...address, as: undefined }, 'apl-2');
    expect(
      screen.getByText(/Nothing else of theirs is visible to Harbor Lane Casting/),
    ).toBeOnTheScreen();
    expect(screen.getByText('Reel (Showreel, their own work)')).toBeOnTheScreen();
    expect(screen.getByText('Not sent')).toBeOnTheScreen();
    expect(screen.getByText('Used only to assess this application.')).toBeOnTheScreen();
    expect(screen.getByText(/Happy to send more\./)).toBeOnTheScreen();
    expect(screen.getByText(/Ben Foster · Recruiter/)).toBeOnTheScreen();
    expect(screen.getByText(/Never shown to the applicant/)).toBeOnTheScreen();
    // The only control leads to a public profile; nothing decides, notes or messages.
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'See their public profile' }));
    expect(handlers.onOpenProfile).toHaveBeenCalledWith('mem-amara');
  });

  it('handles no public profile, no answers and no notes', async () => {
    await render(
      <ApplicantScreen
        address={address}
        applicantId="apl-1"
        load={ok({ ...detail, applicant: ada, answers: [], note: '', teamNotes: [] })}
        {...handlers}
      />,
    );
    expect(await screen.findByText('This person has no public profile.')).toBeOnTheScreen();
    expect(screen.queryByText('Their answers')).toBeNull();
    expect(screen.getByText('No notes yet.')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('says when an application is not there', async () => {
    await render(
      <ApplicantScreen
        address={address}
        applicantId="apl-9"
        load={async () => ({ ok: false, reason: 'not_found' })}
        {...handlers}
      />,
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Back to applicants' }));
    expect(handlers.onBack).toHaveBeenCalled();
  });
});
