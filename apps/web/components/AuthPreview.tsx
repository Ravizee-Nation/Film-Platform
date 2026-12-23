import {
  authJourneyTitles,
  authOutstanding,
  authPreview,
  authPreviewStep,
  type AuthJourney,
} from '@film/domain';
import Link from 'next/link';

const paths: Record<AuthJourney, string> = {
  register: '/sign-up/preview',
  'sign-in': '/sign-in/preview',
};

/**
 * One step of the sign-in walkthrough. It describes a screen; it is not the screen.
 * There are no fields and no buttons on purpose: nothing typed here could be kept
 * safely, so nothing can be typed. Steps are plain links.
 */
export function AuthPreview({ journey, position }: { journey: AuthJourney; position: unknown }) {
  const { step, position: at, total, previous, next } = authPreviewStep(journey, position);
  const other: AuthJourney = journey === 'register' ? 'sign-in' : 'register';
  return (
    <div className="stack">
      <header className="page-header">
        <h1>{authJourneyTitles[journey]}: how it will work</h1>
        <p className="muted">Accounts are not open yet.</p>
      </header>
      <p className="banner" role="note">
        This is a description of each screen, not a working form. You cannot type an address or a
        password here, and nothing is collected or sent.
      </p>
      <nav aria-label="Steps" className="studio-nav">
        <ul>
          {authPreview[journey].map((item, index) => (
            <li key={`${item.screen}-${index}`}>
              <Link
                className="chip"
                href={`${paths[journey]}?step=${index + 1}`}
                aria-current={index + 1 === at ? 'step' : undefined}
              >
                {index + 1}. {item.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section className="card stack stack--tight" aria-labelledby="step-h">
        <p className="muted small">
          Step {at} of {total}
        </p>
        <h2 id="step-h">{step.title}</h2>
        <h3>What you are asked for</h3>
        {step.asks.length === 0 ? (
          <p className="muted">Nothing. This screen has no fields.</p>
        ) : (
          <dl className="answers">
            {step.asks.map((ask) => (
              <div key={ask.label}>
                <dt>{ask.label}</dt>
                <dd>{ask.rule}</dd>
              </div>
            ))}
          </dl>
        )}
        <h3>What you do</h3>
        <p>
          <strong>{step.action}.</strong> {step.then}
        </p>
        <h3>How this screen protects you</h3>
        <ul>
          {step.protections.map((protection) => (
            <li key={protection}>{protection}</li>
          ))}
        </ul>
        {step.open ? (
          <p className="banner" role="note">
            <strong>Still open:</strong> {step.open}
          </p>
        ) : null}
        <div className="actions">
          {previous ? (
            <Link className="button button--secondary" href={`${paths[journey]}?step=${previous}`}>
              Back
            </Link>
          ) : null}
          {next ? (
            <Link className="button" href={`${paths[journey]}?step=${next}`}>
              Next step
            </Link>
          ) : (
            <Link className="button" href={paths[other]}>
              See {authJourneyTitles[other].toLowerCase()}
            </Link>
          )}
        </div>
      </section>

      <section className="card stack stack--tight" aria-labelledby="outstanding-h">
        <h2 id="outstanding-h">Before this becomes real</h2>
        <ul>
          {authOutstanding.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="muted small">
          Until then you can <Link href="/onboarding/intent">set up a profile on this device</Link>.
        </p>
      </section>
    </div>
  );
}
