import {
  availabilityLabels,
  availabilitySchema,
  checkOnboardingStep,
  disciplineLabel,
  experienceLabels,
  experienceSchema,
  firstIncompleteStep,
  interestOptions,
  nextSteps,
  notificationOptions,
  ONBOARDING_STEP_COUNT,
  onboardingIntents,
  onboardingPosition,
  onboardingSteps,
  STUDIO_LIMITS,
  toggleIn,
  type NextStepTarget,
  type OnboardingStepKey,
  type StudioDraft,
} from '@film/domain';
import { spacing } from '@film/ui';
import { useRouter, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Card,
  CheckRow,
  ChoiceField,
  DisciplineChoices,
  ErrorSummary,
  Heading,
  ListRow,
  Screen,
  Text,
  TextField,
} from '../components';
import { sessionOnboarding, useOnboarding, type OnboardingStore } from '../onboarding';
import { sessionStudio, useStudio, type StudioStore } from '../studio';
import { usePalette } from '../theme';

const options = <T extends string>(keys: readonly T[], labels: Record<T, string>) =>
  keys.map((key) => ({ key, label: labels[key] }));

/** The screen each next step opens. Category filters arrive with deep links to filtered lists. */
export function routeOf(target: NextStepTarget): Href {
  switch (target.kind) {
    case 'studio':
      return `/studio/${target.section}`;
    case 'opportunities':
      return '/opportunities';
    case 'discover':
      return '/discover';
    case 'profile':
      return '/profile';
  }
}

/**
 * First-run setup, one step at a time. The profile answers go straight into the
 * Creator Studio draft. Everything stays in this app: there are no accounts yet,
 * and nothing is sent.
 */
export function OnboardingScreen({
  studioStore = sessionStudio,
  onboardingStore = sessionOnboarding,
}: {
  studioStore?: StudioStore;
  onboardingStore?: OnboardingStore;
}) {
  const router = useRouter();
  const palette = usePalette();
  const { draft, change: changeStudio } = useStudio(studioStore);
  const { answers, change } = useOnboarding(onboardingStore);
  // Reopening setup resumes at the first step that still needs an answer.
  const [step, setStep] = useState<OnboardingStepKey>(() =>
    answers.finished ? 'done' : firstIncompleteStep(draft, answers),
  );
  const [checked, setChecked] = useState(false);

  const position = onboardingPosition(step);
  const title = onboardingSteps[position.index]!.title;
  const errors = checkOnboardingStep(step, draft, answers);
  const showErrors = checked && Object.keys(errors).length > 0;
  const setStudio = (patch: Partial<StudioDraft>) =>
    changeStudio((current) => ({ ...current, ...patch }));

  const go = (next: OnboardingStepKey) => {
    setChecked(false);
    setStep(next);
    if (next === 'done') change((current) => ({ ...current, finished: true }));
  };
  const goOn = () => {
    if (Object.keys(errors).length > 0) return setChecked(true);
    if (position.next) go(position.next);
  };

  const notice = (
    <View style={[styles.banner, { borderColor: palette.border }]}>
      <Text variant="small" muted>
        Accounts are not open yet. Your answers are kept in this app only while it stays open:
        nothing is sent, and no account is created.
      </Text>
    </View>
  );

  if (step === 'done') {
    return (
      <Screen testID="onboarding-done">
        <Heading level="title">{title}</Heading>
        {notice}
        <Card>
          <Heading level="heading">What you told us</Heading>
          <ListRow label="Name" detail={draft.name} />
          <ListRow
            label="Disciplines"
            detail={draft.disciplines.map((key) => disciplineLabel(key)).join(', ')}
          />
          <ListRow
            label="Hear about"
            detail={
              answers.interests.length > 0
                ? interestOptions
                    .filter((option) => answers.interests.includes(option.key))
                    .map((option) => option.label)
                    .join(', ')
                : 'Nothing chosen yet'
            }
          />
          <Button variant="secondary" label="Change your answers" onPress={() => go('intent')} />
        </Card>
        <Card>
          <Heading level="heading">Next steps</Heading>
          {nextSteps(draft, answers).map((next) => {
            const target = next.target;
            return (
              <ListRow
                key={next.key}
                label={next.label}
                detail={next.detail}
                onPress={target ? () => router.push(routeOf(target)) : undefined}
              />
            );
          })}
        </Card>
      </Screen>
    );
  }

  let body: ReactNode;
  if (step === 'intent') {
    body = (
      <>
        <Text variant="small" muted>
          Choose every reason that applies. This shapes what we suggest. It does not limit what you
          can do.
        </Text>
        {onboardingIntents.map((intent) => (
          <CheckRow
            key={intent.key}
            label={intent.label}
            detail={intent.description}
            checked={answers.intents.includes(intent.key)}
            onChange={() =>
              change((current) => ({ ...current, intents: toggleIn(current.intents, intent.key) }))
            }
          />
        ))}
        {answers.intents.some((key) => key === 'hire' || key === 'back_projects') ? (
          <Text variant="small" muted>
            Organization workspaces and investor access are not available yet. Organizations will be
            verified by the agency, and investor access will be by request and approval. You can
            still set up a personal profile now.
          </Text>
        ) : null}
      </>
    );
  } else if (step === 'disciplines') {
    body = (
      <>
        <DisciplineChoices draft={draft} change={changeStudio} />
        <ChoiceField
          label="Experience"
          options={options(experienceSchema.options, experienceLabels)}
          value={draft.experience}
          onChange={(experience) => setStudio({ experience })}
        />
      </>
    );
  } else if (step === 'interests') {
    body = (
      <>
        <Text variant="small" muted>
          Choose any kinds of opportunity that interest you, or none. You can change this later.
        </Text>
        {interestOptions.map((option) => (
          <CheckRow
            key={option.key}
            label={option.label}
            checked={answers.interests.includes(option.key)}
            onChange={() =>
              change((current) => ({
                ...current,
                interests: toggleIn(current.interests, option.key),
              }))
            }
          />
        ))}
      </>
    );
  } else if (step === 'location') {
    body = (
      <>
        <TextField
          label="City (optional)"
          help="City or region only. Never a street address."
          value={draft.location}
          maxLength={STUDIO_LIMITS.location}
          onChangeText={(location) => setStudio({ location })}
        />
        <ChoiceField
          label="Availability"
          options={options(availabilitySchema.options, availabilityLabels)}
          value={draft.availability}
          onChange={(availability) => setStudio({ availability })}
        />
      </>
    );
  } else if (step === 'identity') {
    body = (
      <>
        <TextField
          label="Name you work under"
          help="Your professional or stage name is fine."
          value={draft.name}
          maxLength={STUDIO_LIMITS.name}
          error={showErrors ? errors.name : undefined}
          onChangeText={(name) => setStudio({ name })}
        />
        <TextField
          label="Headline (optional)"
          help={'A few words under your name, like "Actor and voice artist".'}
          value={draft.headline}
          maxLength={STUDIO_LIMITS.headline}
          onChangeText={(headline) => setStudio({ headline })}
        />
        <Text variant="small" muted>
          A profile photo comes later: photos, reels and documents cannot be uploaded yet.
        </Text>
      </>
    );
  } else {
    body = (
      <>
        <Heading level="heading">How your information is shown</Heading>
        <Text>
          Your name, disciplines, city and credits make up your profile. Nothing is published yet:
          it stays in this app until accounts open.
        </Text>
        <Text>
          Every portfolio item and written work starts as Only me. You choose, item by item, who may
          see it.
        </Text>
        <Text>
          Adding work here does not transfer its ownership or copyright to the agency or to anyone
          you share it with.
        </Text>
        <Heading level="heading">Notifications (optional)</Heading>
        <Text variant="small" muted>
          Your choices are kept for when notifications exist. Nothing is sent today.
        </Text>
        {notificationOptions.map((option) => (
          <CheckRow
            key={option.key}
            label={option.label}
            checked={answers.notifications[option.key]}
            onChange={() =>
              change((current) => ({
                ...current,
                notifications: {
                  ...current.notifications,
                  [option.key]: !current.notifications[option.key],
                },
              }))
            }
          />
        ))}
        <CheckRow
          label="I have read how my information is shown"
          checked={answers.privacyAcknowledged}
          error={showErrors ? errors.privacy : undefined}
          onChange={() =>
            change((current) => ({
              ...current,
              privacyAcknowledged: !current.privacyAcknowledged,
            }))
          }
        />
      </>
    );
  }

  return (
    <Screen testID={`onboarding-${step}`} form>
      <Text variant="small" muted accessibilityLiveRegion="polite" testID="onboarding-progress">
        Step {position.number} of {ONBOARDING_STEP_COUNT}
      </Text>
      <Heading level="title">{title}</Heading>
      {notice}
      {showErrors ? <ErrorSummary errors={errors} /> : null}
      <Card>{body}</Card>
      <View style={styles.actions}>
        {position.previous ? (
          <Button
            variant="secondary"
            label="Back"
            onPress={() => go(position.previous as OnboardingStepKey)}
          />
        ) : null}
        <Button label={position.next === 'done' ? 'Finish' : 'Continue'} onPress={goOn} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 8, padding: spacing.sm },
  actions: { gap: spacing.sm },
});
