import type { Metadata } from 'next';
import Link from 'next/link';
import { AccountView } from '../../../components/settings/AccountView';
import { SettingsShell } from '../../../components/settings/SettingsShell';
import { StateMessage } from '../../../components/StateViews';
import { loadAccount } from '../../../lib/account';

export const metadata: Metadata = { title: 'Settings: Account and security' };
// Read on every request, never baked in at build time.
export const dynamic = 'force-dynamic';

export default async function Page() {
  const result = await loadAccount();
  return (
    <SettingsShell
      current="account"
      notice={
        result.ok
          ? `Demonstration. ${result.account.viewer.name}, the address and the devices are fictional. This is not your account: you are not signed in and no account exists.`
          : 'Accounts are not open yet. You are not signed in and no account exists.'
      }
    >
      {result.ok ? (
        <AccountView account={result.account} />
      ) : result.reason === 'not_found' ? (
        <StateMessage
          title="You do not have an account yet"
          body="When accounts open, this page shows how you sign in and where you are signed in."
          action={
            <Link className="button button--secondary" href="/sign-up">
              How registration will work
            </Link>
          }
        />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load this page"
          body="Check your connection and reload the page."
          action={
            <Link className="button button--secondary" href="/settings/account">
              Try again
            </Link>
          }
        />
      )}
    </SettingsShell>
  );
}
