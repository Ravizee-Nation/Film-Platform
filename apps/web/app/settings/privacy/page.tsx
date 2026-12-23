import type { Metadata } from 'next';
import { PrivacyEditor } from '../../../components/settings/PrivacyEditor';
import { SettingsShell } from '../../../components/settings/SettingsShell';

export const metadata: Metadata = { title: 'Settings: Privacy' };

export default function Page() {
  return (
    <SettingsShell
      current="privacy"
      notice="These choices are kept in this browser and are not enforced yet: there are no member profiles to hide and no messages to stop. They take effect when you have an account."
    >
      <PrivacyEditor />
    </SettingsShell>
  );
}
