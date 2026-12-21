import type { Metadata } from 'next';
import { CreditsEditor } from '../../../components/studio/CreditsEditor';
import { StudioShell } from '../../../components/studio/StudioShell';

export const metadata: Metadata = { title: 'Creator Studio: Credits' };

export default function Page() {
  return (
    <StudioShell current="credits">
      <CreditsEditor />
    </StudioShell>
  );
}
