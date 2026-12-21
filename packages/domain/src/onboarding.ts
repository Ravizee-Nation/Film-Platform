import { z } from 'zod';
import { opportunityCategories } from './opportunities';
import { checkStudio, type StudioDraft, type StudioSectionKey } from './studio';

/**
 * Onboarding: the first-run steps that start a member's profile. Pure rules shared
 * by web and mobile. The profile answers go straight into the Creator Studio draft;
 * what is specific to onboarding (why the person came, what they want to hear
 * about) is kept here.
 */

export const onboardingIntents = [
  {
    key: 'find_work',
    label: 'Find work and opportunities',
    description: 'Casting calls, auditions, crew jobs, gigs and programmes.',
    audience: 'creator',
  },
  {
    key: 'showcase',
    label: 'Showcase my work',
    description: 'A professional profile with credits, a portfolio and written works.',
    audience: 'creator',
  },
  {
    key: 'collaborate',
    label: 'Find collaborators',
    description: 'Meet people to make projects with.',
    audience: 'creator',
  },
  {
    key: 'hire',
    label: 'Find talent or crew',
    description: 'For studios, casting teams, production companies and agencies.',
    audience: 'partner',
  },
  {
    key: 'back_projects',
    label: 'Discover projects to support',
    description: 'For investors, sponsors and strategic partners.',
    audience: 'investor',
  },
] as const;
export type OnboardingIntent = (typeof onboardingIntents)[number]['key'];
export type OnboardingAudience = (typeof onboardingIntents)[number]['audience'];
export const onboardingIntentSchema = z.enum([
  'find_work',
  'showcase',
  'collaborate',
  'hire',
  'back_projects',
]);

/** The kinds of opportunity a member can ask to hear about (every category but "All"). */
export const interestOptions = opportunityCategories.filter((category) => category.key !== 'all');
export type InterestKey = Exclude<(typeof opportunityCategories)[number]['key'], 'all'>;
export const interestKeySchema = z.enum([
  'casting',
  'jobs',
  'collaborations',
  'submissions',
  'programmes',
  'events',
]);

export const notificationOptions = [
  {
    key: 'opportunities',
    label: 'New opportunities that match my interests',
    defaultOn: true,
  },
  { key: 'applications', label: 'Updates on my applications and submissions', defaultOn: true },
  { key: 'messages', label: 'Messages and connection requests', defaultOn: true },
  { key: 'news', label: 'Industry news and platform announcements', defaultOn: false },
] as const;
export type NotificationKey = (typeof notificationOptions)[number]['key'];

export const onboardingDraftSchema = z.object({
  version: z.literal(1),
  intents: z.array(onboardingIntentSchema).max(onboardingIntents.length),
  interests: z.array(interestKeySchema).max(interestOptions.length),
  notifications: z.object({
    opportunities: z.boolean(),
    applications: z.boolean(),
    messages: z.boolean(),
    news: z.boolean(),
  }),
  /** The member has read how their information is shown. */
  privacyAcknowledged: z.boolean(),
  /** Set when the member reaches the final step. */
  finished: z.boolean(),
});
export type OnboardingDraft = z.infer<typeof onboardingDraftSchema>;

export function emptyOnboarding(): OnboardingDraft {
  return {
    version: 1,
    intents: [],
    interests: [],
    notifications: Object.fromEntries(
      notificationOptions.map((option) => [option.key, option.defaultOn]),
    ) as OnboardingDraft['notifications'],
    privacyAcknowledged: false,
    finished: false,
  };
}

/** True once the person has answered anything. */
export function onboardingHasContent(draft: OnboardingDraft): boolean {
  return (
    draft.intents.length > 0 ||
    draft.interests.length > 0 ||
    draft.privacyAcknowledged ||
    draft.finished ||
    // A notification choice changed from its default is an answer too.
    notificationOptions.some((option) => draft.notifications[option.key] !== option.defaultOn)
  );
}

/** Reads a stored draft defensively; anything that is not exactly a draft is discarded. */
export function parseStoredOnboarding(value: unknown): OnboardingDraft {
  const parsed = onboardingDraftSchema.safeParse(value);
  if (!parsed.success) return emptyOnboarding();
  return {
    ...parsed.data,
    intents: [...new Set(parsed.data.intents)],
    interests: [...new Set(parsed.data.interests)],
  };
}

/** Adds the value if it is missing, removes it if it is present. */
export function toggleIn<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export const onboardingSteps = [
  { key: 'intent', title: 'What brings you here?' },
  { key: 'disciplines', title: 'What do you do?' },
  { key: 'interests', title: 'What would you like to hear about?' },
  { key: 'location', title: 'Where are you, and are you available?' },
  { key: 'identity', title: 'How should we show you?' },
  { key: 'privacy', title: 'Your privacy and notifications' },
  { key: 'done', title: 'You are set up' },
] as const;
export type OnboardingStepKey = (typeof onboardingSteps)[number]['key'];
export const onboardingStepKeys = onboardingSteps.map((step) => step.key);

export function isOnboardingStep(value: string): value is OnboardingStepKey {
  return (onboardingStepKeys as readonly string[]).includes(value);
}

/** "Step 2 of 6": the final screen is a summary, not a step. */
export const ONBOARDING_STEP_COUNT = onboardingSteps.length - 1;
export function onboardingPosition(step: OnboardingStepKey): {
  index: number;
  number: number;
  previous: OnboardingStepKey | null;
  next: OnboardingStepKey | null;
} {
  const index = onboardingStepKeys.indexOf(step);
  return {
    index,
    number: Math.min(index + 1, ONBOARDING_STEP_COUNT),
    previous: index > 0 ? onboardingStepKeys[index - 1]! : null,
    next: index < onboardingStepKeys.length - 1 ? onboardingStepKeys[index + 1]! : null,
  };
}

/**
 * What must be answered before leaving a step. Only three things are required in
 * the whole flow: a reason for coming, one discipline, and a name.
 */
export function checkOnboardingStep(
  step: OnboardingStepKey,
  studio: StudioDraft,
  onboarding: OnboardingDraft,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (step === 'intent' && onboarding.intents.length === 0) {
    errors.intents = 'Choose at least one reason. You can change this later.';
  }
  if (step === 'disciplines' && studio.disciplines.length === 0) {
    errors.disciplines = 'Choose at least one discipline. You can add more later.';
  }
  if (step === 'identity' && studio.name.trim() === '') {
    errors.name = 'Add the name you work under.';
  }
  if (step === 'privacy' && !onboarding.privacyAcknowledged) {
    errors.privacy = 'Confirm that you have read how your information is shown.';
  }
  return errors;
}

/**
 * The first step that still needs an answer, so a person cannot land on a later
 * step (by a link or the back button) with earlier required answers missing.
 */
export function firstIncompleteStep(
  studio: StudioDraft,
  onboarding: OnboardingDraft,
): OnboardingStepKey {
  for (const step of onboardingStepKeys) {
    if (step === 'done') break;
    if (Object.keys(checkOnboardingStep(step, studio, onboarding)).length > 0) return step;
  }
  return 'done';
}

/** The step to show when `requested` is asked for: never past the first incomplete one. */
export function reachableStep(
  requested: OnboardingStepKey,
  studio: StudioDraft,
  onboarding: OnboardingDraft,
): OnboardingStepKey {
  const limit = firstIncompleteStep(studio, onboarding);
  return onboardingStepKeys.indexOf(requested) <= onboardingStepKeys.indexOf(limit)
    ? requested
    : limit;
}

/** Which audiences the chosen reasons belong to. */
export function audiencesOf(onboarding: OnboardingDraft): OnboardingAudience[] {
  const chosen = new Set(
    onboardingIntents
      .filter((intent) => onboarding.intents.includes(intent.key))
      .map((intent) => intent.audience),
  );
  return (['creator', 'partner', 'investor'] as const).filter((audience) => chosen.has(audience));
}

export type NextStepTarget =
  | { kind: 'studio'; section: StudioSectionKey }
  | { kind: 'opportunities'; category?: InterestKey }
  | { kind: 'discover' }
  | { kind: 'profile' };

export interface NextStep {
  key: string;
  label: string;
  detail: string;
  /** Null when the step cannot be taken yet. */
  target: NextStepTarget | null;
}

/** The checklist shown at the end of onboarding, in the order worth doing. */
export function nextSteps(studio: StudioDraft, onboarding: OnboardingDraft): NextStep[] {
  const steps: NextStep[] = [];
  const check = checkStudio(studio);
  for (const step of check.steps.filter((candidate) => !candidate.done).slice(0, 3)) {
    steps.push({
      key: `studio-${step.key}`,
      label: step.label,
      detail: 'In Creator Studio',
      target: { kind: 'studio', section: step.section },
    });
  }
  if (check.ready) {
    steps.push({
      key: 'preview',
      label: 'See your profile as a visitor would',
      detail: 'Check what others will see before anything is published',
      target: { kind: 'profile' },
    });
  }
  const interest = onboarding.interests[0];
  steps.push({
    key: 'opportunities',
    label: interest
      ? `Browse ${interestOptions.find((option) => option.key === interest)!.label.toLowerCase()}`
      : 'Browse opportunities',
    detail: 'Open listings you can read now',
    target: { kind: 'opportunities', category: interest },
  });
  if (onboarding.intents.includes('collaborate') || onboarding.intents.includes('hire')) {
    steps.push({
      key: 'discover',
      label: 'Search people, projects and organizations',
      detail: 'In Discover',
      target: { kind: 'discover' },
    });
  }
  const audiences = audiencesOf(onboarding);
  if (audiences.includes('partner')) {
    steps.push({
      key: 'organization',
      label: 'Register your organization',
      detail:
        'Not available yet. Organizations are verified by the agency before they can publish.',
      target: null,
    });
  }
  if (audiences.includes('investor')) {
    steps.push({
      key: 'investor',
      label: 'Request investor access',
      detail:
        'Not available yet. Access to project materials will be by request and approval only. The platform does not handle investments.',
      target: null,
    });
  }
  return steps;
}
