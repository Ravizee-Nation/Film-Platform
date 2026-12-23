import Link from 'next/link';

/**
 * Stands in for sign-up and sign-in until authentication is approved. It has no
 * input fields on purpose: nothing typed here could be kept safely, so nothing is asked for.
 */
export function AccountsNotOpen({ mode }: { mode: 'sign-up' | 'sign-in' }) {
  return (
    <>
      <header className="page-header">
        <h1>{mode === 'sign-up' ? 'Create an account' : 'Sign in'}</h1>
        <p className="muted">Accounts are not open yet.</p>
      </header>
      <section className="card stack stack--tight" aria-labelledby="not-open-h">
        <h2 id="not-open-h">
          {mode === 'sign-up'
            ? 'You cannot create an account yet'
            : 'There is nothing to sign in to yet'}
        </h2>
        <p>
          Sign-in is still being tested and reviewed for security, so this page does not ask for an
          email address or a password, and nothing is collected.
        </p>
        <h3>How it will work</h3>
        <ol>
          <li>You enter your email address.</li>
          <li>We send a link to that address, to confirm it is yours.</li>
          <li>You choose a password only after opening that link.</li>
        </ol>
        <p className="muted small">
          No one can set a password for an email address they have not confirmed.
        </p>
        <p>
          <Link href={mode === 'sign-up' ? '/sign-up/preview' : '/sign-in/preview'}>
            See each screen, step by step
          </Link>
        </p>
        <div className="actions">
          <Link className="button" href="/onboarding/intent">
            Set up a profile on this device
          </Link>
          <Link className="button button--secondary" href="/welcome">
            About this platform
          </Link>
        </div>
      </section>
    </>
  );
}
