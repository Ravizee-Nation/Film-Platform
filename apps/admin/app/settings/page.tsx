import type { Metadata } from 'next';
import { SettingsGroups } from '../../components/Governance';
import { FailureState } from '../../components/States';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Settings' };

export default async function Page() {
  const result = await (await staffApi()).settings();
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Settings</h1>
        </header>
        <FailureState reason={result.reason} what="settings" />
      </>
    );
  }
  return (
    <>
      <header className="page-header">
        <h1>Settings</h1>
        <p className="muted">
          The values the platform is using now. Read-only: each is set in code or by the
          environment, so a change goes through a reviewed pull request.
        </p>
      </header>

      <SettingsGroups settings={result.data} />
    </>
  );
}
