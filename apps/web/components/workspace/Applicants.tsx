import type { ApplicantBoard, ApplicantDetail } from '@film/contracts';
import {
  applicantFilters,
  applicantRuling,
  applicantStageCounts,
  applicantStageLabels,
  filterApplicants,
  formatRelativeTime,
  materialKindLabels,
  seatRoleLabel,
  type ApplicantFilterKey,
  type ApplicantStage,
} from '@film/domain';
import Link from 'next/link';
import { StateMessage } from '../StateViews';
import { withViewpoint } from './WorkspaceShell';

const stagePill: Record<ApplicantStage, string> = {
  new: 'pill pill--primary',
  reviewed: 'pill',
  shortlisted: 'pill pill--open',
  declined: 'pill pill--closed',
};

const emptyText: Record<ApplicantFilterKey, { title: string; body: string }> = {
  all: {
    title: 'No applicants yet',
    body: 'People who apply to this listing will appear here.',
  },
  new: { title: 'Nothing left to review', body: 'Every application has been looked at.' },
  reviewed: {
    title: 'Nobody in "Reviewed"',
    body: 'Applications the team has read but not decided appear here.',
  },
  shortlisted: { title: 'Nobody shortlisted yet', body: 'People the team shortlists appear here.' },
  declined: {
    title: 'Nobody in "Not progressing"',
    body: 'People the team decides not to take forward appear here.',
  },
};

export const applicantsPath = (organizationId: string, listingId: string) =>
  `/workspace/${encodeURIComponent(organizationId)}/listings/${encodeURIComponent(listingId)}/applicants`;

/** What this seat may do, in words. There are no controls: nothing can be decided here yet. */
function SeatNote({ board }: { board: Pick<ApplicantBoard, 'viewingAs'> }) {
  return (
    <p className="muted small" role="note">
      {applicantRuling(board.viewingAs).note} Deciding, notes and messages open with partner
      accounts; nothing can be changed here.
    </p>
  );
}

/** Everyone who applied to one listing, by stage. Read-only. */
export function ApplicantList({
  board,
  filter,
  now,
}: {
  board: ApplicantBoard;
  filter: ApplicantFilterKey;
  now: Date;
}) {
  const { organization, listing, viewingAs, seat } = board;
  const path = applicantsPath(organization.id, listing.id);
  const counts = applicantStageCounts(board.applicants);
  const shown = filterApplicants(board.applicants, filter);
  if (listing.opportunityId === null) {
    return (
      <StateMessage
        title="This listing is not published"
        body="People can apply once the agency has approved it and it is published."
      />
    );
  }
  return (
    <div className="stack">
      <SeatNote board={board} />
      <nav aria-label="Applicant stages">
        <ul className="chips chips--links">
          {applicantFilters.map((item) => (
            <li key={item.key}>
              <Link
                className="chip"
                href={withViewpoint(path, viewingAs, seat, {
                  filter: item.key === 'all' ? undefined : item.key,
                })}
                aria-current={item.key === filter ? 'page' : undefined}
              >
                {item.label} ({counts[item.key]})
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {shown.length === 0 ? (
        <StateMessage title={emptyText[filter].title} body={emptyText[filter].body} />
      ) : (
        <ul className="rows" aria-label="Applicants">
          {shown.map((applicant) => (
            <li key={applicant.id} className="card row" data-unread={applicant.stage === 'new'}>
              <div className="row__head">
                <Link
                  className="row__title"
                  href={withViewpoint(`${path}/${applicant.id}`, viewingAs, seat)}
                >
                  {applicant.name}
                </Link>
                <span className="muted small">
                  Applied {formatRelativeTime(applicant.appliedAt, now)}
                </span>
              </div>
              <ul className="facts" aria-label={`About ${applicant.name}`}>
                <li className={stagePill[applicant.stage]}>
                  {applicantStageLabels[applicant.stage]}
                </li>
                <li className="pill">{applicant.location}</li>
                {applicant.notes > 0 ? (
                  <li className="pill">
                    {applicant.notes} team {applicant.notes === 1 ? 'note' : 'notes'}
                  </li>
                ) : null}
              </ul>
              <p className="muted">{applicant.headline}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One application: what the person sent to this listing, the terms, and the team's notes. */
export function ApplicantView({ detail, now }: { detail: ApplicantDetail; now: Date }) {
  const { applicant, organization } = detail;
  return (
    <div className="stack">
      <SeatNote board={detail} />
      <section className="card stack stack--tight" aria-labelledby="applicant-h">
        <h2 id="applicant-h">{applicant.name}</h2>
        <ul className="facts" aria-label={`About ${applicant.name}`}>
          <li className={stagePill[applicant.stage]}>{applicantStageLabels[applicant.stage]}</li>
          <li className="pill">{applicant.location}</li>
        </ul>
        <p>{applicant.headline}</p>
        <p className="muted small">Applied {formatRelativeTime(applicant.appliedAt, now)}</p>
        {applicant.profileId ? (
          <p>
            <Link href={`/people/${applicant.profileId}`}>See their public profile</Link>
          </p>
        ) : (
          <p className="muted small">This person has no public profile.</p>
        )}
      </section>

      <section className="card stack stack--tight" aria-labelledby="sent-h">
        <h2 id="sent-h">What they sent</h2>
        <p className="muted small">
          Only what {applicant.name} chose to send to this listing. Nothing else of theirs is
          visible to {organization.name}. Files are not stored in this demonstration.
        </p>
        <ul className="settings">
          {detail.materials.map((material) => (
            <li key={material.label}>
              <span>
                {material.label}{' '}
                <span className="muted small">
                  ({materialKindLabels[material.kind]}
                  {material.originalWork ? ', their own work' : ''})
                </span>
              </span>
              <span className={material.provided ? 'pill pill--open' : 'pill'}>
                {material.provided ? 'Sent' : 'Not sent'}
              </span>
            </li>
          ))}
        </ul>
        <h3>Terms that apply to this work</h3>
        <p>{detail.rightsNotice}</p>
      </section>

      {detail.answers.length > 0 || detail.note ? (
        <section className="card stack stack--tight" aria-labelledby="answers-h">
          <h2 id="answers-h">Their answers</h2>
          <dl className="stack stack--tight">
            {detail.answers.map((answer) => (
              <div key={answer.question}>
                <dt className="muted small">{answer.question}</dt>
                <dd>{answer.answer}</dd>
              </div>
            ))}
            {detail.note ? (
              <div>
                <dt className="muted small">Note to the reviewer</dt>
                <dd>{detail.note}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}

      <section className="card stack stack--tight" aria-labelledby="notes-h">
        <h2 id="notes-h">Team notes</h2>
        <p className="muted small">
          Seen only by people with a seat in {organization.name}. Never shown to the applicant.
        </p>
        {detail.teamNotes.length === 0 ? (
          <p className="muted">No notes yet.</p>
        ) : (
          <ul className="thread" aria-label="Team notes">
            {detail.teamNotes.map((note) => (
              <li key={note.id} className="bubble">
                <p className="muted small">
                  {note.author} · {seatRoleLabel(note.role)} · {formatRelativeTime(note.at, now)}
                </p>
                <p>{note.body}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
