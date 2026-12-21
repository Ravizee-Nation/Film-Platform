// Welcome and onboarding (slice 6).
import { emptyOnboarding, emptyStudio, type OnboardingDraft, type StudioDraft } from '@film/domain';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createMemoryOnboardingStore } from '../onboarding';
import { OnboardingScreen, routeOf } from '../screens/OnboardingScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { createMemoryStudioStore } from '../studio';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
beforeEach(() => mockPush.mockClear());

const actor: StudioDraft = {
  ...emptyStudio(),
  name: 'Ada Reyes',
  disciplines: ['actor', 'voice_artist'],
  primaryDiscipline: 'actor',
};

async function open(studio?: StudioDraft, onboarding?: OnboardingDraft) {
  const studioStore = createMemoryStudioStore(studio);
  const onboardingStore = createMemoryOnboardingStore(onboarding);
  await render(<OnboardingScreen studioStore={studioStore} onboardingStore={onboardingStore} />);
  return { studioStore, onboardingStore };
}
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const tick = (name: string | RegExp) => fireEvent.press(screen.getByRole('checkbox', { name }));

describe('OnboardingScreen', () => {
  it('starts at the first step and says nothing is sent', async () => {
    await open();
    expect(screen.getByTestId('onboarding-progress')).toHaveTextContent('Step 1 of 6');
    expect(screen.getByRole('header', { name: 'What brings you here?' })).toBeOnTheScreen();
    expect(screen.getByText(/nothing is sent, and no account is created/)).toBeOnTheScreen();
  });

  it('will not continue without a reason', async () => {
    await open();
    await press('Continue');
    expect(screen.getByRole('alert')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('Choose at least one reason'),
    );
    expect(screen.getByTestId('onboarding-progress')).toHaveTextContent('Step 1 of 6');
  });

  it('goes through all six steps into the Creator Studio draft', async () => {
    const { studioStore, onboardingStore } = await open();
    await tick('Find work and opportunities');
    await tick('Find talent or crew');
    expect(screen.getByText(/investor access are not available yet/)).toBeOnTheScreen();
    await press('Continue');

    // A discipline is required; an error on the last step did not carry over.
    expect(screen.queryByRole('alert')).toBeNull();
    await press('Continue');
    expect(screen.getByRole('alert')).toBeOnTheScreen();
    await tick('Actor');
    await tick('Vocalist');
    await press('Continue');

    await tick('Casting');
    await press('Continue');
    expect(screen.getByTestId('onboarding-progress')).toHaveTextContent('Step 4 of 6');
    await fireEvent.changeText(screen.getByLabelText('City (optional)'), 'Lagos');
    await press('Continue');

    await press('Continue');
    expect(screen.getByRole('alert')).toHaveProp(
      'accessibilityLabel',
      expect.stringContaining('Add the name you work under.'),
    );
    await fireEvent.changeText(screen.getByLabelText('Name you work under'), 'Ada Reyes');
    await press('Continue');

    expect(screen.getByText(/starts as Only me/)).toBeOnTheScreen();
    expect(screen.getByText(/does not transfer its ownership or copyright/)).toBeOnTheScreen();
    await press('Finish');
    expect(screen.getByRole('alert')).toBeOnTheScreen();
    await tick('I have read how my information is shown');
    await press('Finish');

    expect(screen.getByRole('header', { name: 'You are set up' })).toBeOnTheScreen();
    expect(studioStore.get()).toMatchObject({
      name: 'Ada Reyes',
      location: 'Lagos',
      disciplines: ['actor', 'vocalist'],
      primaryDiscipline: 'actor',
    });
    expect(onboardingStore.get()).toMatchObject({
      intents: ['find_work', 'hire'],
      interests: ['casting'],
      privacyAcknowledged: true,
      finished: true,
    });
  });

  it('Back returns to the previous step with the answers kept', async () => {
    await open(undefined, { ...emptyOnboarding(), intents: ['showcase'] });
    expect(screen.getByRole('header', { name: 'What do you do?' })).toBeOnTheScreen();
    await press('Back');
    expect(screen.getByRole('checkbox', { name: 'Showcase my work' })).toBeChecked();
  });

  it('reopens on the summary once finished, with next steps that open real screens', async () => {
    await open(actor, {
      ...emptyOnboarding(),
      intents: ['find_work', 'back_projects'],
      interests: ['casting'],
      privacyAcknowledged: true,
      finished: true,
    });
    expect(screen.getByRole('header', { name: 'You are set up' })).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('link', { name: /See your profile as a visitor would/ }),
    );
    expect(mockPush).toHaveBeenCalledWith('/profile');
    // Investor access is described, never offered as something to open.
    expect(screen.getByText('Request investor access')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: /Request investor access/ })).toBeNull();
    expect(screen.getByText(/The platform does not handle investments/)).toBeOnTheScreen();
  });

  it('maps every next-step target to a screen', () => {
    expect(routeOf({ kind: 'studio', section: 'credits' })).toBe('/studio/credits');
    expect(routeOf({ kind: 'opportunities', category: 'casting' })).toBe('/opportunities');
    expect(routeOf({ kind: 'discover' })).toBe('/discover');
  });
});

describe('WelcomeScreen', () => {
  it('explains the platform, says accounts are not open, and leads into setup', async () => {
    await render(<WelcomeScreen />);
    expect(screen.getByText(/Accounts are not open yet, so there is no sign-in/)).toBeOnTheScreen();
    expect(screen.getByText(/does not handle investments or payments/)).toBeOnTheScreen();
    await press('Set up your profile');
    expect(mockPush).toHaveBeenCalledWith('/onboarding');
  });
});

describe('ProfileScreen entry points', () => {
  it('offers setup first on an empty profile, and a way to the welcome screen', async () => {
    await render(<ProfileScreen store={createMemoryStudioStore()} developerTools={false} />);
    await press('Set up your profile');
    expect(mockPush).toHaveBeenCalledWith('/onboarding');
    await fireEvent.press(screen.getByRole('link', { name: /About this platform/ }));
    expect(mockPush).toHaveBeenCalledWith('/welcome');
  });
});
