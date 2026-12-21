import { describe, expect, it } from 'vitest';
import {
  audiencesOf,
  checkOnboardingStep,
  emptyOnboarding,
  firstIncompleteStep,
  interestOptions,
  isOnboardingStep,
  nextSteps,
  ONBOARDING_STEP_COUNT,
  onboardingDraftSchema,
  onboardingHasContent,
  onboardingPosition,
  onboardingStepKeys,
  parseStoredOnboarding,
  reachableStep,
  toggleIn,
  type OnboardingDraft,
} from './onboarding';
import { emptyStudio, toggleDiscipline, type StudioDraft } from './studio';

const studio = (over: Partial<StudioDraft> = {}): StudioDraft => ({
  ...toggleDiscipline(emptyStudio(), 'actor'),
  name: 'Amara Okafor',
  ...over,
});
const answers = (over: Partial<OnboardingDraft> = {}): OnboardingDraft => ({
  ...emptyOnboarding(),
  intents: ['find_work'],
  privacyAcknowledged: true,
  ...over,
});

describe('a new onboarding draft', () => {
  it('is valid and empty, with sensible notification defaults', () => {
    const draft = emptyOnboarding();
    expect(onboardingDraftSchema.parse(draft)).toEqual(draft);
    expect(onboardingHasContent(draft)).toBe(false);
    expect(draft.notifications).toEqual({
      opportunities: true,
      applications: true,
      messages: true,
      news: false,
    });
    expect(draft.privacyAcknowledged).toBe(false);
  });

  it('counts as started once anything is answered', () => {
    expect(onboardingHasContent({ ...emptyOnboarding(), interests: ['casting'] })).toBe(true);
    expect(onboardingHasContent({ ...emptyOnboarding(), privacyAcknowledged: true })).toBe(true);
  });

  it('interests are every opportunity category except "All"', () => {
    expect(interestOptions.map((option) => option.key)).toEqual([
      'casting',
      'jobs',
      'collaborations',
      'submissions',
      'programmes',
      'events',
    ]);
  });

  it('toggling adds a missing value and removes a present one', () => {
    expect(toggleIn(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleIn(['a', 'b'], 'a')).toEqual(['b']);
  });
});

describe('reading a stored draft', () => {
  it('round-trips, removes duplicates and discards anything else', () => {
    const draft = answers({ interests: ['casting', 'events'], finished: true });
    expect(parseStoredOnboarding(JSON.parse(JSON.stringify(draft)))).toEqual(draft);
    expect(
      parseStoredOnboarding({ ...draft, intents: ['find_work', 'find_work'] }).intents,
    ).toEqual(['find_work']);
    for (const bad of [null, 'x', {}, { ...draft, version: 2 }, { ...draft, intents: ['rule'] }]) {
      expect(parseStoredOnboarding(bad)).toEqual(emptyOnboarding());
    }
  });
});

describe('steps', () => {
  it('there are six steps and a summary, in a fixed order', () => {
    expect(onboardingStepKeys).toEqual([
      'intent',
      'disciplines',
      'interests',
      'location',
      'identity',
      'privacy',
      'done',
    ]);
    expect(ONBOARDING_STEP_COUNT).toBe(6);
    expect(isOnboardingStep('privacy')).toBe(true);
    expect(isOnboardingStep('password')).toBe(false);
  });

  it('each step knows its number and its neighbours', () => {
    expect(onboardingPosition('intent')).toEqual({
      index: 0,
      number: 1,
      previous: null,
      next: 'disciplines',
    });
    expect(onboardingPosition('privacy')).toMatchObject({ number: 6, next: 'done' });
    expect(onboardingPosition('done')).toMatchObject({
      number: 6,
      previous: 'privacy',
      next: null,
    });
  });

  it('only a reason, a discipline, a name and the privacy confirmation are required', () => {
    const blank = [emptyStudio(), emptyOnboarding()] as const;
    expect(checkOnboardingStep('intent', ...blank)).toEqual({
      intents: 'Choose at least one reason. You can change this later.',
    });
    expect(checkOnboardingStep('disciplines', ...blank)).toEqual({
      disciplines: 'Choose at least one discipline. You can add more later.',
    });
    expect(checkOnboardingStep('interests', ...blank)).toEqual({});
    expect(checkOnboardingStep('location', ...blank)).toEqual({});
    expect(checkOnboardingStep('identity', ...blank)).toEqual({
      name: 'Add the name you work under.',
    });
    expect(checkOnboardingStep('privacy', ...blank)).toEqual({
      privacy: 'Confirm that you have read how your information is shown.',
    });
    for (const step of onboardingStepKeys) {
      expect(checkOnboardingStep(step, studio(), answers())).toEqual({});
    }
  });

  it('the first incomplete step is where a person must be', () => {
    expect(firstIncompleteStep(emptyStudio(), emptyOnboarding())).toBe('intent');
    expect(firstIncompleteStep(emptyStudio(), answers())).toBe('disciplines');
    expect(firstIncompleteStep(studio({ name: ' ' }), answers())).toBe('identity');
    expect(firstIncompleteStep(studio(), answers({ privacyAcknowledged: false }))).toBe('privacy');
    expect(firstIncompleteStep(studio(), answers())).toBe('done');
  });

  it('a later step cannot be reached while an earlier answer is missing; earlier ones can', () => {
    expect(reachableStep('done', emptyStudio(), emptyOnboarding())).toBe('intent');
    expect(reachableStep('privacy', emptyStudio(), answers())).toBe('disciplines');
    expect(reachableStep('interests', studio({ name: '' }), answers())).toBe('interests');
    expect(reachableStep('intent', studio(), answers())).toBe('intent');
    expect(reachableStep('done', studio(), answers())).toBe('done');
  });
});

describe('audiences and next steps', () => {
  it('reasons map to creator, partner and investor audiences', () => {
    expect(audiencesOf(emptyOnboarding())).toEqual([]);
    expect(audiencesOf(answers({ intents: ['showcase', 'find_work'] }))).toEqual(['creator']);
    expect(audiencesOf(answers({ intents: ['back_projects', 'hire', 'collaborate'] }))).toEqual([
      'creator',
      'partner',
      'investor',
    ]);
  });

  it('a new creator is pointed at the studio, the preview and matching opportunities', () => {
    const steps = nextSteps(studio(), answers({ interests: ['casting', 'events'] }));
    expect(steps.map((step) => step.key)).toEqual([
      'studio-headline',
      'studio-about',
      'studio-skills',
      'preview',
      'opportunities',
    ]);
    expect(steps[0]!.target).toEqual({ kind: 'studio', section: 'profile' });
    expect(steps.at(-1)).toMatchObject({
      label: 'Browse casting',
      target: { kind: 'opportunities', category: 'casting' },
    });
  });

  it('with no interests chosen, opportunities are not filtered', () => {
    const step = nextSteps(studio(), answers()).find((s) => s.key === 'opportunities')!;
    expect(step.label).toBe('Browse opportunities');
    expect(step.target).toEqual({ kind: 'opportunities', category: undefined });
  });

  it('people looking for collaborators or talent are pointed at Discover', () => {
    expect(nextSteps(studio(), answers()).some((s) => s.key === 'discover')).toBe(false);
    expect(
      nextSteps(studio(), answers({ intents: ['collaborate'] })).some((s) => s.key === 'discover'),
    ).toBe(true);
  });

  it('partner and investor steps are listed as not available, with no destination', () => {
    const steps = nextSteps(studio(), answers({ intents: ['hire', 'back_projects'] }));
    const organization = steps.find((s) => s.key === 'organization')!;
    const investor = steps.find((s) => s.key === 'investor')!;
    expect(organization.target).toBeNull();
    expect(organization.detail).toContain('Not available yet');
    expect(investor.target).toBeNull();
    expect(investor.detail).toContain('The platform does not handle investments');
    expect(nextSteps(studio(), answers()).some((s) => s.target === null)).toBe(false);
  });

  it('there is no preview step until the profile can be shown', () => {
    expect(nextSteps(emptyStudio(), answers()).some((s) => s.key === 'preview')).toBe(false);
  });
});

describe('notification choices outside setup', () => {
  it('count as content once one differs from its default, so they are kept', () => {
    const draft = emptyOnboarding();
    expect(onboardingHasContent(draft)).toBe(false);
    expect(
      onboardingHasContent({ ...draft, notifications: { ...draft.notifications, news: true } }),
    ).toBe(true);
    expect(
      onboardingHasContent({
        ...draft,
        notifications: { ...draft.notifications, messages: false },
      }),
    ).toBe(true);
  });
});
