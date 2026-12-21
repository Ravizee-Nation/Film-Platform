import type { DiscoverPage, PersonSummary, Shortlist, Shortlists } from '@film/contracts';
import {
  availabilityLabels,
  disciplineGroups,
  disciplineLabel,
  formatRelativeTime,
  shortlistsByProfile,
  talentRuling,
  type DisciplineGroupKey,
  type SeatRole,
} from '@film/domain';
import Link from 'next/link';
import { StateMessage } from '../StateViews';
import { applicantsPath } from './Applicants';
import { withViewpoint } from './WorkspaceShell';

export const shortlistsPath = (organizationId: string) =>
  `/workspace/${encodeURIComponent(organizationId)}/shortlists`;
export const talentPath = (organizationId: string) =>
  `/workspace/${encodeURIComponent(organizationId)}/talent`;

const people = (count: number) => `${count} ${count === 1 ? 'person' : 'people'}`;

/** Said on every shortlist screen: who can see a list, and that it cannot be changed here. */
function PrivacyNote() {
  return (
    <p className="muted small" role="note">
      Shortlists are private to this organization. People are not told they are on one, and nobody
      outside the team can see it. Adding, removing and notes open with partner accounts; nothing
      can be changed here.
    </p>
  );
}

/** The organization's shortlists. Read-only. */
export function ShortlistList({ page, now }: { page: Shortlists; now: Date }) {
  const { organization, viewingAs, seat } = page;
  return (
    <div className="stack">
      <PrivacyNote />
      {page.shortlists.length === 0 ? (
        <StateMessage
          title="No shortlists yet"
          body="A shortlist appears here when the team shortlists an applicant or saves someone from talent search."
        />
      ) : (
        <ul className="rows" aria-label="Shortlists">
          {page.shortlists.map((shortlist) => (
            <li key={shortlist.id} className="card row">
              <div className="row__head">
                <Link
                  className="row__title"
                  href={withViewpoint(
                    `${shortlistsPath(organization.id)}/${encodeURIComponent(shortlist.id)}`,
                    viewingAs,
                    seat,
                  )}
                >
                  {shortlist.name}
                </Link>
                <span className="muted small">
                  Updated {formatRelativeTime(shortlist.updatedAt, now)}
                </span>
              </div>
              <ul className="facts" aria-label={`About ${shortlist.name}`}>
                <li className="pill pill--primary">{people(shortlist.entries)}</li>
                <li className="pill">
                  {shortlist.kind === 'listing' ? 'From a listing' : 'Saved from talent search'}
                </li>
              </ul>
              <p className="muted">
                {shortlist.listing ? `Listing: ${shortlist.listing.title}. ` : ''}
                Started by {shortlist.createdBy}.
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** One shortlist and the people on it. Read-only. */
export function ShortlistView({ detail, now }: { detail: Shortlist; now: Date }) {
  const { organization, shortlist, viewingAs, seat } = detail;
  return (
    <div className="stack">
      <PrivacyNote />
      <ul className="facts" aria-label="About this shortlist">
        <li className="pill pill--primary">{people(shortlist.entries)}</li>
        <li className="pill">
          {shortlist.kind === 'listing' ? 'From a listing' : 'Saved from talent search'}
        </li>
        <li className="pill">Started by {shortlist.createdBy}</li>
      </ul>
      {detail.entries.length === 0 ? (
        <StateMessage title="Nobody on this shortlist" body="People the team adds appear here." />
      ) : (
        <ul className="rows" aria-label="People on this shortlist">
          {detail.entries.map((entry) => (
            <li key={entry.id} className="card row">
              <div className="row__head">
                <span className="row__title">{entry.name}</span>
                <span className="muted small">
                  Added by {entry.addedBy} {formatRelativeTime(entry.addedAt, now)}
                </span>
              </div>
              <p className="muted">
                {entry.headline} · {entry.location}
              </p>
              <ul className="facts" aria-label={`About ${entry.name}`}>
                {entry.notes > 0 ? (
                  <li className="pill">
                    {entry.notes} team {entry.notes === 1 ? 'note' : 'notes'}
                  </li>
                ) : null}
                {entry.profileId ? (
                  <li>
                    <Link href={`/people/${entry.profileId}`}>
                      Public profile <span className="visually-hidden">of {entry.name}</span>
                    </Link>
                  </li>
                ) : null}
                {entry.application ? (
                  <li>
                    <Link
                      href={withViewpoint(
                        `${applicantsPath(organization.id, entry.application.listingId)}/${entry.application.applicantId}`,
                        viewingAs,
                        seat,
                      )}
                    >
                      Application <span className="visually-hidden">from {entry.name}</span>
                    </Link>
                  </li>
                ) : null}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export interface TalentFilters {
  q?: string;
  group?: DisciplineGroupKey;
  location?: string;
  available?: 'true';
}

function TalentResult({ person, lists }: { person: PersonSummary; lists: string[] }) {
  return (
    <li className="card row">
      <div className="row__head">
        <Link className="row__title" href={`/people/${person.id}`}>
          {person.name}
        </Link>
        <span className="muted small">{availabilityLabels[person.availability]}</span>
      </div>
      <p className="muted">
        {person.headline} · {person.location}
      </p>
      <ul className="facts" aria-label={`About ${person.name}`}>
        {person.disciplines.map((key) => (
          <li
            key={key}
            className={key === person.primaryDiscipline ? 'pill pill--primary' : 'pill'}
          >
            {disciplineLabel(key)}
          </li>
        ))}
        {person.verified ? <li className="pill pill--open">Verified</li> : null}
      </ul>
      {lists.length > 0 ? <p className="small">On your shortlists: {lists.join(', ')}</p> : null}
    </li>
  );
}

/**
 * Talent search for a seat that includes it. It searches only what members have
 * made public (the same profiles as Discover) and shows which of the
 * organization's shortlists each person is already on. Read-only.
 */
export function TalentSearch({
  organizationId,
  viewingAs,
  seat,
  filters,
  result,
  shortlists,
}: {
  organizationId: string;
  viewingAs: SeatRole;
  seat: SeatRole;
  filters: TalentFilters;
  /** Null when the search could not be run. */
  result: DiscoverPage | null;
  shortlists: Shortlists['shortlists'];
}) {
  const ruling = talentRuling(viewingAs);
  const path = talentPath(organizationId);
  if (!ruling.canSearch) {
    return (
      <StateMessage
        title="Your seat does not include talent search"
        body={`${ruling.note} You can still browse public profiles in Discover.`}
        action={
          <Link className="button button--secondary" href="/discover">
            Open Discover
          </Link>
        }
      />
    );
  }
  const hasFilters = Boolean(filters.q || filters.group || filters.location || filters.available);
  const onLists = shortlistsByProfile(shortlists);
  const found = (result?.items ?? []).filter(
    (item): item is PersonSummary => item.type === 'person',
  );
  return (
    <div className="stack">
      <p className="muted small" role="note">
        {ruling.note} Talent search shows only what members have made public: the same profiles
        anyone can find in Discover. Saving and messaging open with partner accounts; nothing can be
        changed here.
      </p>
      <form method="get" action={path} role="search" aria-label="Search talent" className="stack">
        {viewingAs !== seat ? <input type="hidden" name="as" value={viewingAs} /> : null}
        <div className="search">
          <label htmlFor="talent-q" className="visually-hidden">
            Search by name, skill or role
          </label>
          <input
            id="talent-q"
            name="q"
            type="search"
            className="input"
            placeholder="Search by name, skill or role"
            maxLength={80}
            defaultValue={filters.q ?? ''}
          />
          <button type="submit" className="button">
            Search
          </button>
        </div>
        <div className="filters" role="group" aria-label="Filters">
          <div className="field">
            <label htmlFor="talent-group">Discipline</label>
            <select
              id="talent-group"
              name="group"
              className="input"
              defaultValue={filters.group ?? ''}
            >
              <option value="">Any discipline</option>
              {disciplineGroups.map((group) => (
                <option key={group.key} value={group.key}>
                  {group.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="talent-location">Location</label>
            <select
              id="talent-location"
              name="location"
              className="input"
              defaultValue={filters.location ?? ''}
            >
              <option value="">Anywhere</option>
              {(result?.locations ?? (filters.location ? [filters.location] : [])).map(
                (location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ),
              )}
            </select>
          </div>
          <label className="check">
            <input
              type="checkbox"
              name="available"
              value="true"
              defaultChecked={filters.available === 'true'}
            />
            <span>Available now</span>
          </label>
          {hasFilters ? (
            <Link className="button button--secondary" href={withViewpoint(path, viewingAs, seat)}>
              Clear filters
            </Link>
          ) : null}
        </div>
      </form>
      {result === null ? (
        <StateMessage
          tone="error"
          title="We couldn't run that search"
          body="Check your connection and try again. Your filters are still set."
          action={
            <Link className="button" href={withViewpoint(path, viewingAs, seat, { ...filters })}>
              Try again
            </Link>
          }
        />
      ) : found.length === 0 ? (
        <StateMessage
          title="No matches"
          body={
            hasFilters
              ? 'Try fewer filters, a broader location or a different word.'
              : 'No public profiles to show yet.'
          }
        />
      ) : (
        <>
          <p className="muted small">
            {result.total} {result.total === 1 ? 'person' : 'people'} with a public profile
            {found.length < result.total ? `, showing ${found.length}` : ''}
          </p>
          <ul className="rows" aria-label="Talent search results">
            {found.map((person) => (
              <TalentResult key={person.id} person={person} lists={onLists.get(person.id) ?? []} />
            ))}
          </ul>
          {result.nextCursor ? (
            <p>
              <Link
                className="button button--secondary"
                href={withViewpoint(path, viewingAs, seat, {
                  ...filters,
                  cursor: result.nextCursor,
                })}
              >
                Next results
              </Link>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
