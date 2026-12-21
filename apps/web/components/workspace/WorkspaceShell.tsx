import type { Workspace } from '@film/contracts';
import {
  seatRoleLabel,
  seatRoles,
  sectionsFor,
  workspaceSections,
  type SeatRole,
  type WorkspaceSectionKey,
} from '@film/domain';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** Where a workspace section lives, keeping the demonstration viewpoint in the address. */
export function workspaceHref(
  organizationId: string,
  section: WorkspaceSectionKey,
  viewingAs: SeatRole,
  seat: SeatRole,
): string {
  const path =
    section === 'dashboard'
      ? `/workspace/${encodeURIComponent(organizationId)}`
      : `/workspace/${encodeURIComponent(organizationId)}/${section}`;
  return viewingAs === seat ? path : `${path}?as=${viewingAs}`;
}

/** What every demonstration workspace screen says first. */
export function DemoWorkspaceNotice({ viewerName }: { viewerName: string }) {
  return (
    <p className="banner" role="note">
      Demonstration workspace. {viewerName} and these organizations are fictional. Partner accounts
      are not open: nothing can be created, published, invited or changed here.
    </p>
  );
}

/** The frame every organization-workspace page shares. */
export function WorkspaceShell({
  workspace,
  current,
  children,
}: {
  workspace: Workspace;
  current: WorkspaceSectionKey;
  children: ReactNode;
}) {
  const { organization, seat, viewingAs } = workspace;
  const section = workspaceSections.find((candidate) => candidate.key === current)!;
  return (
    <div className="stack">
      <header className="page-header">
        <p className="muted small">
          <Link href="/workspace">Organization workspaces</Link>
        </p>
        <h1>
          {current === 'dashboard' ? organization.name : `${organization.name}: ${section.label}`}
        </h1>
        <ul className="facts" aria-label="About this organization">
          <li className="pill">{organization.kind}</li>
          <li className="pill">{organization.location}</li>
          <li className={organization.verified ? 'pill pill--open' : 'pill'}>
            {organization.verified ? 'Verified' : 'Not verified'}
          </li>
          <li className="pill pill--primary">Your seat: {seatRoleLabel(seat)}</li>
        </ul>
      </header>
      <DemoWorkspaceNotice viewerName={workspace.viewer.name} />
      <nav aria-label="Workspace sections" className="studio-nav">
        <ul>
          {sectionsFor(viewingAs).map((item) => (
            <li key={item.key}>
              <Link
                className="chip"
                href={workspaceHref(organization.id, item.key, viewingAs, seat)}
                aria-current={item.key === current ? 'page' : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
      <section className="card stack stack--tight" aria-labelledby="viewpoint-h">
        <h2 id="viewpoint-h">See this workspace as another seat</h2>
        <p className="muted">
          A demonstration aid, not access control. With real accounts your seat comes from your
          membership record and the server checks it on every request; it can never be chosen in the
          address.
        </p>
        <nav aria-label="Demonstration viewpoint" className="studio-nav">
          <ul>
            {seatRoles.map((role) => (
              <li key={role.key}>
                <Link
                  className="chip"
                  href={workspaceHref(organization.id, current, role.key, seat)}
                  aria-current={role.key === viewingAs ? 'true' : undefined}
                >
                  {role.label}
                  {role.key === seat ? ' (your seat)' : ''}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="muted small">
          {seatRoleLabel(viewingAs)}: {seatRoles.find((role) => role.key === viewingAs)!.summary}
        </p>
      </section>
    </div>
  );
}
