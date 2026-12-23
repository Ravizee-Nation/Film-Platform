import type { Metadata } from 'next';
import { DeviceData } from '../../../components/settings/DeviceData';
import { SettingsShell } from '../../../components/settings/SettingsShell';

export const metadata: Metadata = { title: 'Settings: Your data' };

export default function Page() {
  return (
    <SettingsShell
      current="data"
      notice="Clearing this browser is real and works now. Downloading or deleting an account is not available, because no accounts exist."
    >
      <DeviceData />
    </SettingsShell>
  );
}
