import type { Metadata } from 'next';
import { ItemsEditor } from '../../../components/studio/ItemsEditor';
import { StudioShell } from '../../../components/studio/StudioShell';

export const metadata: Metadata = { title: 'Creator Studio: Portfolio' };

export default function Page() {
  return (
    <StudioShell current="portfolio">
      <ItemsEditor mode="portfolio" />
    </StudioShell>
  );
}
