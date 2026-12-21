import {
  emptyOnboarding,
  emptyStudio,
  type OnboardingDraft,
  type OnboardingStepKey,
  type StudioDraft,
} from '@film/domain';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountsNotOpen } from '../AccountsNotOpen';
import { hrefOf, Onboarding } from './Onboarding';

const router = { push: vi.fn(), replace: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

function memory<T>(initial?: T) {
  const data: { value: unknown } = { value: initial ?? null };
  return {
    storage: {
      read: () => data.value,
      write: (draft: T) => {
        data.value = JSON.parse(JSON.stringify(draft));
      },
      clear: () => {
        data.value = null;
      },
    },
    saved: () => data.value as T,
  };
}

const actor: StudioDraft = {
  ...emptyStudio(),
  name: 'Ada Reyes',
  disciplines: ['actor', 'voice_artist'],
  primaryDiscipline: 'actor',
};
const answered: OnboardingDraft = {
  ...emptyOnboarding(),
  intents: ['find_work'],
  interests: ['casting'],
  privacyAcknowledged: true,
};

function open(step: OnboardingStepKey, studio?: StudioDraft, onboarding?: OnboardingDraft) {
  const studioStore = memory<StudioDraft>(studio);
  const onboardingStore = memory<OnboardingDraft>(onboarding);
  render(
    <Onboarding
      step={step}
      studioStorage={studioStore.storage}
      onboardingStorage={onboardingStore.storage}
    />,
  );
  return { studioStore, onboardingStore };
}

beforeEach(() => {
  router.push.mockClear();
  router.replace.mockClear();
});

describe('Onboarding', () => {
  it('says on every step that nothing is sent and no account is created', async () => {
    open('intent');
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'What brings you here?',
    );
    expect(screen.getByText('Step 1 of 6')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      'Accounts are not open yet. Your answers are kept on this device only: nothing is sent, and no account is created.',
    );
    expect(screen.queryByLabelText(/email|password/i)).not.toBeInTheDocument();
  });

  it('will not continue without a reason, and points to the fix', async () => {
    open('intent');
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    const summary = await screen.findByRole('alert');
    expect(within(summary).getByRole('link')).toHaveTextContent('Choose at least one reason');
    expect(within(summary).getByRole('link')).toHaveAttribute('href', '#intents');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('keeps several reasons and moves on', async () => {
    const { onboardingStore } = open('intent');
    fireEvent.click(await screen.findByRole('checkbox', { name: /Find work and opportunities/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Find collaborators/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(router.push).toHaveBeenCalledWith('/onboarding/disciplines');
    await waitFor(() =>
      expect(onboardingStore.saved().intents).toEqual(['find_work', 'collaborate']),
    );
  });

  it('tells partners and investors plainly that their workspaces do not exist yet', async () => {
    open('intent');
    fireEvent.click(await screen.findByRole('checkbox', { name: /Find talent or crew/ }));
    expect(
      screen.getByText(/Organization workspaces and investor access are not available yet/),
    ).toBeInTheDocument();
  });

  it('sends a later step back to the first unanswered one', async () => {
    open('identity', undefined, { ...emptyOnboarding(), intents: ['showcase'] });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/onboarding/disciplines'));
    expect(screen.queryByLabelText('Name you work under')).not.toBeInTheDocument();
  });

  it('writes disciplines and the name straight into the Creator Studio draft', async () => {
    const first = open('disciplines', undefined, { ...emptyOnboarding(), intents: ['showcase'] });
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Actor' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Vocalist' }));
    await waitFor(() =>
      expect(first.studioStore.saved().disciplines).toEqual(['actor', 'vocalist']),
    );
    expect(first.studioStore.saved().primaryDiscipline).toBe('actor');
  });

  it('needs a name before the privacy step', async () => {
    const { studioStore } = open(
      'identity',
      { ...actor, name: '' },
      { ...emptyOnboarding(), intents: ['find_work'] },
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Add the name you work under.');
    fireEvent.change(screen.getByLabelText('Name you work under'), {
      target: { value: 'Ada Reyes' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(router.push).toHaveBeenCalledWith('/onboarding/privacy');
    await waitFor(() => expect(studioStore.saved().name).toBe('Ada Reyes'));
  });

  it('explains ownership and private-by-default, and needs the acknowledgement to finish', async () => {
    const { onboardingStore } = open('privacy', actor, {
      ...emptyOnboarding(),
      intents: ['find_work'],
    });
    expect(await screen.findByText(/starts as Only me/)).toBeInTheDocument();
    expect(screen.getByText(/does not transfer its ownership or copyright/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Industry news/ })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Messages and connection/ })).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Confirm that you have read');
    expect(router.push).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'I have read how my information is shown' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(router.push).toHaveBeenCalledWith('/onboarding/done');
    await waitFor(() => expect(onboardingStore.saved().privacyAcknowledged).toBe(true));
  });

  it('finishes with a summary and next steps that lead to real screens', async () => {
    const { onboardingStore } = open('done', actor, answered);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('You are set up');
    expect(screen.getByText('Actor, Voice artist')).toBeInTheDocument();
    const next = screen.getByRole('region', { name: 'Next steps' });
    expect(within(next).getByRole('link', { name: /Browse casting/i })).toHaveAttribute(
      'href',
      '/opportunities?category=casting',
    );
    expect(
      within(next).getByRole('link', { name: 'See your profile as a visitor would' }),
    ).toHaveAttribute('href', '/profile');
    await waitFor(() => expect(onboardingStore.saved().finished).toBe(true));
  });

  it('shows partner and investor steps as unavailable text, never as links', async () => {
    open('done', actor, { ...answered, intents: ['hire', 'back_projects'] });
    const next = await screen.findByRole('region', { name: 'Next steps' });
    expect(within(next).getByText('Register your organization')).toBeInTheDocument();
    expect(
      within(next).queryByRole('link', { name: 'Register your organization' }),
    ).not.toBeInTheDocument();
    expect(within(next).getByText(/The platform does not handle investments/)).toBeInTheDocument();
  });

  it('maps every next-step target to a route', () => {
    expect(hrefOf({ kind: 'studio', section: 'credits' })).toBe('/studio/credits');
    expect(hrefOf({ kind: 'opportunities' })).toBe('/opportunities');
    expect(hrefOf({ kind: 'discover' })).toBe('/discover');
  });
});

describe('AccountsNotOpen', () => {
  it.each(['sign-up', 'sign-in'] as const)('%s asks for nothing', (mode) => {
    const { container } = render(<AccountsNotOpen mode={mode} />);
    expect(screen.getByText('Accounts are not open yet.')).toBeInTheDocument();
    expect(container.querySelectorAll('input, form, button')).toHaveLength(0);
    expect(screen.getByText(/nothing is collected/)).toBeInTheDocument();
  });
});
