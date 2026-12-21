import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  WorkspacePage,
  workspaceMetadata,
  type WorkspaceSearch,
} from '../../../../lib/workspace-page';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ org: string; section: string }>; searchParams: WorkspaceSearch };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { org, section } = await params;
  return workspaceMetadata(org, section, searchParams);
}

export default async function WorkspaceSectionPage({ params, searchParams }: Props) {
  const { org, section } = await params;
  // The dashboard has one address, without a section name.
  if (section === 'dashboard') notFound();
  return <WorkspacePage organizationId={org} section={section} searchParams={searchParams} />;
}
