import type { Metadata } from 'next';
import { ProjectsEditor } from '../../../components/studio/ProjectsEditor';
import { StudioShell } from '../../../components/studio/StudioShell';

export const metadata: Metadata = { title: 'Creator Studio: Projects' };

export default function Page() {
  return (
    <StudioShell current="projects">
      <ProjectsEditor />
    </StudioShell>
  );
}
