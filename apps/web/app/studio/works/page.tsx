import type { Metadata } from 'next';
import { ItemsEditor } from '../../../components/studio/ItemsEditor';
import { StudioShell } from '../../../components/studio/StudioShell';

export const metadata: Metadata = { title: 'Creator Studio: Written works' };

export default function Page() {
  return (
    <StudioShell current="works">
      <ItemsEditor mode="works" />
    </StudioShell>
  );
}
