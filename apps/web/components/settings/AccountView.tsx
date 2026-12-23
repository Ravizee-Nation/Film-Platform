import type { AccountOverview } from '@film/contracts';
import { formatDate, otherSessions, signInMethodLabels } from '@film/domain';

const day = (iso: string) => formatDate(iso.slice(0, 10));

/** How a member signs in and where they are signed in. Read-only until accounts exist. */
export function AccountView({ account }: { account: AccountOverview }) {
  const here = account.sessions.find((session) => session.current);
  const others = otherSessions(account.sessions);
  return (
    <>
      <section className="card stack stack--tight" aria-labelledby="signin-h">
        <h2 id="signin-h">How you sign in</h2>
        <dl className="answers">
          <div>
            <dt>Email</dt>
            <dd>
              {account.emailHint} · {account.emailVerified ? 'Confirmed' : 'Not confirmed'}
            </dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{day(account.memberSince)}</dd>
          </div>
          <div>
            <dt>Sign-in methods</dt>
            <dd>{account.methods.map((method) => signInMethodLabels[method.kind]).join(', ')}</dd>
          </div>
          <div>
            <dt>Second step at sign-in</dt>
            <dd>{account.twoStep ? 'On' : 'Off'}</dd>
          </div>
        </dl>
        <p className="muted small">
          Changing your email or password, adding Apple or Google, and turning on a second step are
          not available yet. Each will ask you to sign in again first.
        </p>
      </section>

      <section className="card stack stack--tight" aria-labelledby="devices-h">
        <h2 id="devices-h">Where you are signed in</h2>
        {here ? (
          <p>
            <strong>This device:</strong> {here.device}
            {here.place ? ` · near ${here.place}` : ''} · signed in {day(here.signedInAt)}
          </p>
        ) : null}
        {others.length === 0 ? (
          <p className="muted">You are not signed in anywhere else.</p>
        ) : (
          <ul aria-label="Other devices">
            {others.map((session) => (
              <li key={session.id}>
                {session.device}
                <span className="muted small">
                  {session.place ? ` · near ${session.place}` : ''} · last active{' '}
                  {day(session.lastActiveAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="muted small">
          Signing out of another device, or of all of them, is not available yet. Places are
          approximate and come from the network a device used.
        </p>
      </section>
    </>
  );
}
