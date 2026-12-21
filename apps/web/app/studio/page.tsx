import type { Metadata } from 'next';
import { StudioOverview } from '../../components/studio/StudioOverview';
import { StudioShell } from '../../components/studio/StudioShell';

export const metadata: Metadata = { title: 'Creator Studio' };

export default function StudioPage() {
  return (
    <StudioShell current="overview">
      <StudioOverview />
    </StudioShell>
  );
}
