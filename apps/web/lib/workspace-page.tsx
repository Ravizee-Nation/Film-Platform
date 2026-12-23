import { isSeatRole, isWorkspaceSection, type WorkspaceSectionKey } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { StateMessage } from '../components/StateViews';
import {
  Dashboard,
  Listings,
  OrganizationProfile,
  sectionLabel,
  Plan,
  Team,
  Verification,
} from '../components/workspace/Sections';
import { WorkspaceShell } from '../components/workspace/WorkspaceShell';
import { loadWorkspace } from './workspace';

export type WorkspaceSearch = Promise<{ as?: string | string[]; filter?: string | string[] }>;

export async function viewpoint(searchParams: WorkspaceSearch) {
  const requested = (await searchParams).as;
  return typeof requested === 'string' && isSeatRole(requested) ? requested : undefined;
}

export async function workspaceMetadata(
  organizationId: string,
  section: string,
  searchParams: WorkspaceSearch,
): Promise<Metadata> {
  const result = await loadWorkspace(organizationId, await viewpoint(searchParams));
  if (!result.ok || !isWorkspaceSection(section)) return { title: 'Organization workspace' };
  const name = result.workspace.organization.name;
  return { title: section === 'dashboard' ? name : `${name}: ${sectionLabel(section)}` };
}

/** One organization-workspace page: the dashboard or one of its sections. */
export async function WorkspacePage({
  organizationId,
  section,
  searchParams,
}: {
  organizationId: string;
  section: string;
  searchParams: WorkspaceSearch;
}) {
  if (!isWorkspaceSection(section)) notFound();
  const result = await loadWorkspace(organizationId, await viewpoint(searchParams));
  // The same answer for an organization that does not exist and one the viewer has no seat in.
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this workspace"
        body="Check your connection and try again."
        action={
          <Link className="button button--secondary" href="/workspace">
            Back to your organizations
          </Link>
        }
      />
    );
  }
  const { workspace } = result;
  // These sections have pages of their own.
  if (
    section === 'shortlists' ||
    section === 'talent' ||
    section === 'inbox' ||
    section === 'reports'
  ) {
    notFound();
  }
  const body: Record<
    Exclude<WorkspaceSectionKey, 'shortlists' | 'talent' | 'inbox' | 'reports'>,
    React.ReactNode
  > = {
    dashboard: <Dashboard workspace={workspace} />,
    listings: <Listings workspace={workspace} now={new Date()} />,
    profile: <OrganizationProfile workspace={workspace} />,
    verification: <Verification workspace={workspace} />,
    team: <Team workspace={workspace} />,
    plan: <Plan workspace={workspace} />,
  };
  return (
    <WorkspaceShell workspace={workspace} current={section}>
      {body[section]}
    </WorkspaceShell>
  );
}

/** Shown when a workspace page could not be loaded. */
export function WorkspaceLoadError() {
  return (
    <StateMessage
      tone="error"
      title="We couldn't load this page"
      body="Check your connection and try again."
      action={
        <Link className="button button--secondary" href="/workspace">
          Back to your organizations
        </Link>
      }
    />
  );
}
