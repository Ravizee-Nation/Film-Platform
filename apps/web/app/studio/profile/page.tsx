import type { Metadata } from 'next';
import { ProfileEditor } from '../../../components/studio/ProfileEditor';
import { StudioShell } from '../../../components/studio/StudioShell';

export const metadata: Metadata = { title: 'Creator Studio: Profile' };

export default function Page() {
  return (
    <StudioShell current="profile">
      <ProfileEditor />
    </StudioShell>
  );
}
