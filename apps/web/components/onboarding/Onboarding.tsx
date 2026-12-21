'use client';

import {
  availabilityLabels,
  availabilitySchema,
  checkOnboardingStep,
  disciplineLabel,
  experienceLabels,
  experienceSchema,
  interestOptions,
  nextSteps,
  notificationOptions,
  ONBOARDING_STEP_COUNT,
  onboardingIntents,
  onboardingPosition,
  onboardingSteps,
  reachableStep,
  STUDIO_LIMITS,
  toggleIn,
  type NextStepTarget,
  type OnboardingStepKey,
} from '@film/domain';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { OnboardingStorage } from '../../lib/onboarding-storage';
import type { StudioStorage } from '../../lib/studio-storage';
import { LoadingState } from '../StateViews';
import { DisciplinePicker } from '../studio/DisciplinePicker';
import { Field } from '../studio/Field';
import { useStudio } from '../studio/useStudio';
import { useOnboarding } from './useOnboarding';

/** Where each error's "fix this" link lands. */
const errorTargets: Record<string, string> = {
  intents: 'intents',
  disciplines: 'disciplines',
  name: 'onboarding-name',
  privacy: 'privacy-acknowledged',
};

export function hrefOf(target: NextStepTarget): string {
  switch (target.kind) {
    case 'studio':
      return `/studio/${target.section}`;
    case 'opportunities':
      return target.category ? `/opportunities?category=${target.category}` : '/opportunities';
    case 'discover':
      return '/discover';
    case 'profile':
      return '/profile';
  }
}

/**
 * First-run setup. The profile answers go straight into the Creator Studio draft,
 * so nothing has to be entered twice. Everything stays on this device: there are
 * no accounts yet, and nothing is sent.
 */
export function Onboarding({
  step,
  studioStorage,
  onboardingStorage,
}: {
  step: OnboardingStepKey;
  studioStorage?: StudioStorage;
  onboardingStorage?: OnboardingStorage;
}) {
  const router = useRouter();
  const studio = useStudio(studioStorage);
  const onboarding = useOnboarding(onboardingStorage);
  const [checked, setChecked] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  const loaded = studio.loaded && onboarding.loaded;
  const shown = loaded ? reachableStep(step, studio.draft, onboarding.draft) : step;
  const finished = onboarding.draft.finished;
  const changeOnboarding = onboarding.change;

  // A later step asked for with earlier answers missing goes back to the first gap.
  useEffect(() => {
    if (loaded && shown !== step) router.replace(`/onboarding/${shown}`);
  }, [loaded, shown, step, router]);

  useEffect(() => {
    if (loaded && shown === 'done' && step === 'done' && !finished) {
      changeOnboarding((current) => ({ ...current, finished: true }));
    }
  }, [loaded, shown, step, finished, changeOnboarding]);

  if (!loaded || shown !== step) return <LoadingState label="Opening setup" count={2} />;

  const draft = studio.draft;
  const answers = onboarding.draft;
  const position = onboardingPosition(step);
  const title = onboardingSteps[position.index]!.title;
  const errors = checkOnboardingStep(step, draft, answers);
  const errorKeys = Object.keys(errors);
  const showErrors = checked && errorKeys.length > 0;

  const setStudio = (patch: Partial<typeof draft>) =>
    studio.change((current) => ({ ...current, ...patch }));

  const goOn = () => {
    if (errorKeys.length > 0) {
      setChecked(true);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    if (position.next) router.push(`/onboarding/${position.next}`);
  };

  if (step === 'done') {
    const audiences = new Set(
      onboardingIntents
        .filter((intent) => answers.intents.includes(intent.key))
        .map((intent) => intent.label),
    );
    return (
      <div className="stack">
        <header className="page-header">
          <h1>{title}</h1>
          <p className="muted">
            Your answers started your Creator Studio. Here is what to do next.
          </p>
        </header>
        <DeviceNotice />
        <section className="card stack stack--tight" aria-labelledby="summary-h">
          <h2 id="summary-h">What you told us</h2>
          <dl className="defs">
            <dt>Name</dt>
            <dd>{draft.name}</dd>
            <dt>Disciplines</dt>
            <dd>{draft.disciplines.map((key) => disciplineLabel(key)).join(', ')}</dd>
            <dt>Here to</dt>
            <dd>{[...audiences].join(', ')}</dd>
            <dt>Hear about</dt>
            <dd>
              {answers.interests.length > 0
                ? interestOptions
                    .filter((option) => answers.interests.includes(option.key))
                    .map((option) => option.label)
                    .join(', ')
                : 'Nothing chosen yet'}
            </dd>
          </dl>
          <div className="actions">
            <Link className="button button--secondary" href="/onboarding/intent">
              Change your answers
            </Link>
          </div>
        </section>
        <section className="card stack stack--tight" aria-labelledby="next-h">
          <h2 id="next-h">Next steps</h2>
          <ul className="entries">
            {nextSteps(draft, answers).map((next) => (
              <li key={next.key} className="entry">
                {next.target ? (
                  <Link href={hrefOf(next.target)}>{next.label}</Link>
                ) : (
                  <strong>{next.label}</strong>
                )}
                <span className="muted small">{next.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  let body: ReactNode;
  if (step === 'intent') {
    body = (
      <fieldset
        className="choice"
        id="intents"
        tabIndex={-1}
        aria-describedby={showErrors ? 'intents-help intents-error' : 'intents-help'}
      >
        <legend>Choose every reason that applies</legend>
        <p className="muted small" id="intents-help">
          This shapes what we suggest. It does not limit what you can do.
        </p>
        {onboardingIntents.map((intent) => (
          <label key={intent.key} className="check">
            <input
              type="checkbox"
              checked={answers.intents.includes(intent.key)}
              aria-describedby={`intent-${intent.key}-detail`}
              onChange={() =>
                onboarding.change((current) => ({
                  ...current,
                  intents: toggleIn(current.intents, intent.key),
                }))
              }
            />
            <span>
              {intent.label}
              <span className="muted small check__detail" id={`intent-${intent.key}-detail`}>
                {intent.description}
              </span>
            </span>
          </label>
        ))}
        {showErrors ? (
          <span className="field-error" id="intents-error">
            {errors.intents}
          </span>
        ) : null}
        {answers.intents.some((key) => key === 'hire' || key === 'back_projects') ? (
          <p className="banner" role="note">
            Organization workspaces and investor access are not available yet. Organizations will be
            verified by the agency, and investor access will be by request and approval. You can
            still set up a personal profile now.
          </p>
        ) : null}
      </fieldset>
    );
  } else if (step === 'disciplines') {
    body = (
      <>
        <DisciplinePicker draft={draft} change={studio.change} invalid={showErrors} />
        {showErrors ? <span className="field-error">{errors.disciplines}</span> : null}
        <label className="field">
          Experience
          <select
            className="input"
            value={draft.experience}
            onChange={(event) =>
              setStudio({ experience: experienceSchema.parse(event.target.value) })
            }
          >
            {experienceSchema.options.map((option) => (
              <option key={option} value={option}>
                {experienceLabels[option]}
              </option>
            ))}
          </select>
        </label>
      </>
    );
  } else if (step === 'interests') {
    body = (
      <fieldset className="choice" aria-describedby="interests-help">
        <legend>Kinds of opportunity (optional)</legend>
        <p className="muted small" id="interests-help">
          Choose any that interest you, or none. You can change this later.
        </p>
        <div className="check-grid">
          {interestOptions.map((option) => (
            <label key={option.key} className="check">
              <input
                type="checkbox"
                checked={answers.interests.includes(option.key)}
                onChange={() =>
                  onboarding.change((current) => ({
                    ...current,
                    interests: toggleIn(current.interests, option.key),
                  }))
                }
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  } else if (step === 'location') {
    body = (
      <>
        <Field
          id="onboarding-location"
          label="City (optional)"
          help="City or region only. Never a street address."
        >
          {(control) => (
            <input
              {...control}
              className="input"
              value={draft.location}
              maxLength={STUDIO_LIMITS.location}
              autoComplete="address-level2"
              onChange={(event) => setStudio({ location: event.target.value })}
            />
          )}
        </Field>
        <label className="field">
          Availability
          <select
            className="input"
            value={draft.availability}
            onChange={(event) =>
              setStudio({ availability: availabilitySchema.parse(event.target.value) })
            }
          >
            {availabilitySchema.options.map((option) => (
              <option key={option} value={option}>
                {availabilityLabels[option]}
              </option>
            ))}
          </select>
        </label>
      </>
    );
  } else if (step === 'identity') {
    body = (
      <>
        <Field
          id="onboarding-name"
          label="Name you work under"
          help="Your professional or stage name is fine."
          error={showErrors ? errors.name : undefined}
        >
          {(control) => (
            <input
              {...control}
              className="input"
              value={draft.name}
              maxLength={STUDIO_LIMITS.name}
              autoComplete="name"
              onChange={(event) => setStudio({ name: event.target.value })}
            />
          )}
        </Field>
        <Field
          id="onboarding-headline"
          label="Headline (optional)"
          help={'A few words under your name, like "Actor and voice artist".'}
        >
          {(control) => (
            <input
              {...control}
              className="input"
              value={draft.headline}
              maxLength={STUDIO_LIMITS.headline}
              onChange={(event) => setStudio({ headline: event.target.value })}
            />
          )}
        </Field>
        <p className="muted small">
          A profile photo comes later: photos, reels and documents cannot be uploaded yet.
        </p>
      </>
    );
  } else {
    body = (
      <>
        <section className="stack stack--tight" aria-labelledby="privacy-h">
          <h2 id="privacy-h">How your information is shown</h2>
          <ul>
            <li>
              Your name, disciplines, city and credits make up your profile. Nothing is published
              yet: it stays on this device until accounts open.
            </li>
            <li>
              Every portfolio item and written work starts as Only me. You choose, item by item, who
              may see it.
            </li>
            <li>
              Adding work here does not transfer its ownership or copyright to the agency or to
              anyone you share it with.
            </li>
          </ul>
        </section>
        <fieldset className="choice" aria-describedby="notify-help">
          <legend>Notifications (optional)</legend>
          <p className="muted small" id="notify-help">
            Your choices are kept for when notifications exist. Nothing is sent today.
          </p>
          {notificationOptions.map((option) => (
            <label key={option.key} className="check">
              <input
                type="checkbox"
                checked={answers.notifications[option.key]}
                onChange={() =>
                  onboarding.change((current) => ({
                    ...current,
                    notifications: {
                      ...current.notifications,
                      [option.key]: !current.notifications[option.key],
                    },
                  }))
                }
              />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>
        <label className="check">
          <input
            id="privacy-acknowledged"
            type="checkbox"
            checked={answers.privacyAcknowledged}
            aria-invalid={showErrors ? true : undefined}
            aria-describedby={showErrors ? 'privacy-error' : undefined}
            onChange={() =>
              onboarding.change((current) => ({
                ...current,
                privacyAcknowledged: !current.privacyAcknowledged,
              }))
            }
          />
          <span>I have read how my information is shown</span>
        </label>
        {showErrors ? (
          <span className="field-error" id="privacy-error">
            {errors.privacy}
          </span>
        ) : null}
      </>
    );
  }

  return (
    <form
      className="stack"
      noValidate
      aria-labelledby="onboarding-title"
      onSubmit={(event) => {
        event.preventDefault();
        goOn();
      }}
    >
      <header className="page-header">
        <p className="muted small">
          Step {position.number} of {ONBOARDING_STEP_COUNT}
        </p>
        <progress
          className="progress"
          max={ONBOARDING_STEP_COUNT}
          value={position.number}
          aria-label="Setup progress"
        />
        <h1 id="onboarding-title">{title}</h1>
      </header>
      <DeviceNotice />
      {showErrors ? (
        <div className="card error-summary" role="alert" tabIndex={-1} ref={summaryRef}>
          <h2>One thing needs attention</h2>
          <ul>
            {errorKeys.map((key) => (
              <li key={key}>
                <a href={`#${errorTargets[key]}`}>{errors[key]}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="card stack">{body}</div>
      <div className="actions">
        {position.previous ? (
          <Link className="button button--secondary" href={`/onboarding/${position.previous}`}>
            Back
          </Link>
        ) : null}
        <button type="submit" className="button">
          {position.next === 'done' ? 'Finish' : 'Continue'}
        </button>
      </div>
    </form>
  );
}

function DeviceNotice() {
  return (
    <p className="banner" role="note">
      Accounts are not open yet. Your answers are kept on this device only: nothing is sent, and no
      account is created.
    </p>
  );
}
