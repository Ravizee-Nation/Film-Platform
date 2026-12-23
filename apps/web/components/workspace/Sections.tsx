import type { Workspace } from '@film/contracts';
import {
  aSeat,
  formatDate,
  formatDeadline,
  formatRelativeTime,
  listingRuling,
  listingStateLabels,
  opportunityKindLabel,
  planFacts,
  seatRoleLabel,
  seatUsage,
  singleSignOnFacts,
  summarizeWorkspace,
  verificationStateLabels,
  workspaceSections,
  type ListingState,
  type VerificationState,
  type WorkspaceSectionKey,
} from '@film/domain';
import Link from 'next/link';
import { StateMessage } from '../StateViews';
import { withViewpoint, workspaceHref } from './WorkspaceShell';

const listingPill: Record<ListingState, string> = {
  draft: 'pill',
  in_review: 'pill pill--closing_soon',
  published: 'pill pill--open',
  closed: 'pill pill--closed',
};
const verificationPill: Record<VerificationState, string> = {
  not_submitted: 'pill',
  pending: 'pill pill--closing_soon',
  changes_requested: 'pill pill--closing_soon',
  verified: 'pill pill--open',
  denied: 'pill pill--closed',
};

/** Shown in place of a section the seat may not see. The server sent nothing for it. */
export function Restricted({ workspace, what }: { workspace: Workspace; what: string }) {
  return (
    <StateMessage
      title={`Your seat cannot see ${what}`}
      body={`${aSeat(workspace.viewingAs)} does not include ${what}. Ask an Admin or Owner of ${workspace.organization.name} if you need it.`}
      action={
        <Link
          className="button button--secondary"
          href={workspaceHref(
            workspace.organization.id,
            'dashboard',
            workspace.viewingAs,
            workspace.seat,
          )}
        >
          Back to the dashboard
        </Link>
      }
    />
  );
}

function Figure({ label, value }: { label: string; value: number | null }) {
  return (
    <li className="card figure">
      <span className="figure__value">{value === null ? '—' : value}</span>
      <span className="muted">{label}</span>
      {value === null ? <span className="muted small">Not shown to your seat</span> : null}
    </li>
  );
}

export function Dashboard({ workspace }: { workspace: Workspace }) {
  const summary = summarizeWorkspace(workspace.listings);
  const { organization, viewingAs, seat, verification } = workspace;
  const link = (section: WorkspaceSectionKey) =>
    workspaceHref(organization.id, section, viewingAs, seat);
  return (
    <>
      <section aria-labelledby="numbers-h" className="stack stack--tight">
        <h2 id="numbers-h">At a glance</h2>
        <ul className="figures">
          <Figure label="Published listings" value={summary.published} />
          <Figure label="With the agency for approval" value={summary.inReview} />
          <Figure label="Drafts" value={summary.drafts} />
          <Figure label="Applicants to review" value={summary.unreviewed} />
          <Figure label="Shortlisted" value={summary.shortlisted} />
        </ul>
        <p>
          <Link href={link('listings')}>See all listings</Link>
        </p>
      </section>
      <section aria-labelledby="status-h" className="card stack stack--tight">
        <h2 id="status-h">Verification</h2>
        {verification ? (
          <>
            <p>
              <span className={verificationPill[verification.state]}>
                {verificationStateLabels[verification.state]}
              </span>
            </p>
            <p>{verification.note}</p>
            <p>
              <Link href={link('verification')}>See verification details</Link>
            </p>
          </>
        ) : (
          <p className="muted">
            {organization.verified
              ? 'This organization is verified.'
              : 'This organization is not verified yet.'}{' '}
            Verification details are not shown to a {seatRoleLabel(viewingAs)} seat.
          </p>
        )}
      </section>
    </>
  );
}

export function Listings({ workspace, now }: { workspace: Workspace; now: Date }) {
  const { organization, viewingAs, seat } = workspace;
  const base = `/workspace/${encodeURIComponent(organization.id)}/listings`;
  const write = workspace.permissions.includes('listings.edit') ? (
    <div className="actions">
      <Link
        className="button button--secondary"
        href={withViewpoint(`${base}/new`, viewingAs, seat)}
      >
        Write a listing
      </Link>
    </div>
  ) : null;
  if (workspace.listings.length === 0) {
    return (
      <StateMessage
        title="No listings yet"
        body="Casting calls, jobs and other opportunities this organization writes will appear here."
        action={write ?? undefined}
      />
    );
  }
  return (
    <>
      {write}
      <ul className="rows" aria-label="Listings">
        {workspace.listings.map((listing) => {
          const ruling = listingRuling(
            listing,
            workspace.viewingAs,
            workspace.organization.verified,
          );
          return (
            <li key={listing.id} className="card row">
              <div className="row__head">
                {listing.opportunityId ? (
                  <Link className="row__title" href={`/opportunities/${listing.opportunityId}`}>
                    {listing.title}
                  </Link>
                ) : (
                  <span className="row__title">{listing.title}</span>
                )}
                <span className="muted small">
                  Updated {formatRelativeTime(listing.updatedAt, now)}
                </span>
              </div>
              <ul className="facts" aria-label={`About ${listing.title}`}>
                <li className={listingPill[listing.state]}>{listingStateLabels[listing.state]}</li>
                <li className="pill">{opportunityKindLabel(listing.kind)}</li>
                {listing.deadline ? (
                  <li className="pill">{formatDeadline(listing.deadline, now)}</li>
                ) : null}
              </ul>
              {listing.applicants ? (
                <p>
                  {listing.applicants.total} applicants · {listing.applicants.unreviewed} to review
                  · {listing.applicants.shortlisted} shortlisted
                </p>
              ) : (
                <p className="muted">Applicant numbers are not shown to your seat.</p>
              )}
              <p className="muted small">{ruling.note}</p>
              {listing.applicants && listing.opportunityId ? (
                <p>
                  <Link
                    href={withViewpoint(
                      `${base}/${encodeURIComponent(listing.id)}/applicants`,
                      viewingAs,
                      seat,
                    )}
                    aria-label={`Review applicants for ${listing.title}`}
                  >
                    Review applicants
                  </Link>
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function OrganizationProfile({ workspace }: { workspace: Workspace }) {
  const { organization } = workspace;
  return (
    <section aria-labelledby="about-h" className="card stack stack--tight">
      <h2 id="about-h">Public profile</h2>
      <p>{organization.about}</p>
      <ul className="settings">
        <li>
          <span>Type</span>
          <span className="muted">{organization.kind}</span>
        </li>
        <li>
          <span>Based in</span>
          <span className="muted">{organization.location}</span>
        </li>
        <li>
          <span>Verification</span>
          <span className="muted">{organization.verified ? 'Verified' : 'Not verified'}</span>
        </li>
      </ul>
      <p className="muted small">
        {workspace.permissions.includes('profile.edit')
          ? 'Your seat may edit this profile once partner accounts open.'
          : 'Your seat can read this profile. An Admin or Owner edits it.'}
      </p>
    </section>
  );
}

export function Verification({ workspace }: { workspace: Workspace }) {
  const { verification } = workspace;
  if (!verification) return <Restricted workspace={workspace} what="verification details" />;
  return (
    <section aria-labelledby="verification-h" className="card stack stack--tight">
      <h2 id="verification-h">Verification with the agency</h2>
      <p>
        <span className={verificationPill[verification.state]}>
          {verificationStateLabels[verification.state]}
        </span>
      </p>
      <p>{verification.note}</p>
      <ul className="settings">
        {verification.submittedAt ? (
          <li>
            <span>Submitted</span>
            <span className="muted">{formatDate(verification.submittedAt.slice(0, 10))}</span>
          </li>
        ) : null}
        {verification.decidedAt ? (
          <li>
            <span>Decided</span>
            <span className="muted">{formatDate(verification.decidedAt.slice(0, 10))}</span>
          </li>
        ) : null}
      </ul>
      <h3>What the agency asks for</h3>
      <ul className="settings">
        {verification.requirements.map((requirement) => (
          <li key={requirement.label}>
            <span>{requirement.label}</span>
            <span className={requirement.provided ? 'pill pill--open' : 'pill'}>
              {requirement.provided ? 'Provided' : 'Still needed'}
            </span>
          </li>
        ))}
      </ul>
      <p className="muted small">
        The agency decides verification. Documents are not collected in this demonstration.
      </p>
    </section>
  );
}

export function Team({ workspace }: { workspace: Workspace }) {
  const { team } = workspace;
  if (!team) return <Restricted workspace={workspace} what="the team and its seats" />;
  const usage = seatUsage(team);
  return (
    <section aria-labelledby="team-h" className="card stack stack--tight">
      <h2 id="team-h">Seats</h2>
      <p>
        {usage.used} of {usage.limit} seats in use.{' '}
        {usage.remaining === 0
          ? 'No seats are free.'
          : `${usage.remaining} ${usage.remaining === 1 ? 'seat is' : 'seats are'} free.`}
      </p>
      <ul className="settings">
        {team.seats.map((member) => (
          <li key={member.id}>
            <span>
              {member.name}
              {member.you ? ' (you)' : ''}
            </span>
            <span className="facts">
              <span className="pill">{seatRoleLabel(member.role)}</span>
              {member.status === 'invited' ? (
                <span className="pill pill--closing_soon">Invited</span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      <p className="muted small">
        {workspace.permissions.includes('team.manage')
          ? 'Your seat may invite people and change seats once partner accounts open.'
          : 'Your seat can see the team. An Admin or Owner manages seats.'}
      </p>
    </section>
  );
}

/** The plan, invoices and single sign-on. Owner only. Nothing here can be changed. */
export function Plan({ workspace }: { workspace: Workspace }) {
  if (!workspace.permissions.includes('plan.manage') || !workspace.team) {
    return (
      <StateMessage
        title="Only the Owner seat can see this"
        body={`The plan, invoices and sign-in settings of ${workspace.organization.name} belong to its Owner seat.`}
        action={
          <Link
            className="button button--secondary"
            href={workspaceHref(
              workspace.organization.id,
              'dashboard',
              workspace.viewingAs,
              workspace.seat,
            )}
          >
            Back to the dashboard
          </Link>
        }
      />
    );
  }
  const usage = seatUsage(workspace.team);
  const facts = (rows: readonly { label: string; value: string }[]) => (
    <dl className="answers">
      {rows.map((row) => (
        <div key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <>
      <p className="banner" role="note">
        No plans, prices or payments exist. The platform has not decided whether organizations will
        pay, and it cannot charge anyone. Nothing on this page can be changed.
      </p>
      <section aria-labelledby="plan-h" className="card stack stack--tight">
        <h2 id="plan-h">Plan and invoices</h2>
        {facts([
          ...planFacts,
          {
            label: 'Seats',
            value: `${usage.used} of ${usage.limit} in use. The limit is a placeholder, not a plan allowance.`,
          },
        ])}
      </section>
      <section aria-labelledby="sso-h" className="card stack stack--tight">
        <h2 id="sso-h">Single sign-on</h2>
        {facts(singleSignOnFacts)}
        <p className="muted small">
          Single sign-on depends on member accounts and on a decision about which plans include it.
        </p>
      </section>
    </>
  );
}

/** The heading a section goes by in a restricted or error message. */
export function sectionLabel(key: WorkspaceSectionKey): string {
  return workspaceSections.find((section) => section.key === key)!.label;
}
