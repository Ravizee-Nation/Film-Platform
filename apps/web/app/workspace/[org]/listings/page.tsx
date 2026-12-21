import type { Metadata } from 'next';
import {
  WorkspacePage,
  workspaceMetadata,
  type WorkspaceSearch,
} from '../../../../lib/workspace-page';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string }>; searchParams: WorkspaceSearch };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return workspaceMetadata((await params).org, 'listings', searchParams);
}

export default async function WorkspaceListingsPage({ params, searchParams }: Props) {
  return (
    <WorkspacePage
      organizationId={(await params).org}
      section="listings"
      searchParams={searchParams}
    />
  );
}
