import type { WorkspaceMemberships } from '@film/contracts';
import { seatRoleLabel } from '@film/domain';
import Link from 'next/link';
import { StateMessage } from '../StateViews';
import { DemoWorkspaceNotice } from './WorkspaceShell';

/** The organizations a person holds a seat in. One person can work in several. */
export function Memberships({ page }: { page: WorkspaceMemberships }) {
  return (
    <div className="stack">
      <DemoWorkspaceNotice viewerName={page.viewer.name} />
      {page.memberships.length === 0 ? (
        <StateMessage
          title="You are not part of an organization"
          body="When an organization invites you to a seat, its workspace will appear here."
        />
      ) : (
        <ul className="rows" aria-label="Your organizations">
          {page.memberships.map(({ organization, seat }) => (
            <li key={organization.id} className="card row">
              <div className="row__head">
                <Link className="row__title" href={`/workspace/${organization.id}`}>
                  {organization.name}
                </Link>
              </div>
              <ul className="facts" aria-label={`About ${organization.name}`}>
                <li className="pill">{organization.kind}</li>
                <li className="pill">{organization.location}</li>
                <li className={organization.verified ? 'pill pill--open' : 'pill'}>
                  {organization.verified ? 'Verified' : 'Not verified'}
                </li>
                <li className="pill pill--primary">Your seat: {seatRoleLabel(seat)}</li>
              </ul>
              <p>{organization.about}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
