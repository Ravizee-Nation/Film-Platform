import type { MemberAccount, MemberAccountDetail } from '@film/contracts';
import {
  PEOPLE_QUERY_MAX,
  accountStatusLabel,
  accountStatusSummary,
  accountStatuses,
} from '@film/domain';
import Link from 'next/link';
import { formatAuditTime } from './AuditTable';

const tone = { active: 'ok', restricted: 'warn', suspended: 'bad' } as const;

export function StandingPill({ status }: { status: MemberAccount['status'] }) {
  return <span className={`pill pill--${tone[status]}`}>{accountStatusLabel(status)}</span>;
}

/** A plain GET form, so a search can be bookmarked and works without scripts. */
export function PeopleSearch({ q, status }: { q?: string; status?: string }) {
  return (
    <form action="/people" method="get" className="panel search" role="search">
      <div className="field">
        <label htmlFor="people-q">Name, or a whole email address</label>
        <input
          id="people-q"
          name="q"
          type="search"
          defaultValue={q ?? ''}
          maxLength={PEOPLE_QUERY_MAX}
          autoComplete="off"
          aria-describedby="people-q-hint"
        />
        <p id="people-q-hint" className="muted small">
          Part of an address finds nothing, by design.
        </p>
      </div>
      <div className="field">
        <label htmlFor="people-status">Standing</label>
        <select id="people-status" name="status" defaultValue={status ?? ''}>
          <option value="">Any</option>
          {accountStatuses.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="button button--small">
        Search
      </button>
    </form>
  );
}

export function PeopleTable({ items }: { items: readonly MemberAccount[] }) {
  if (items.length === 0) {
    return (
      <div className="panel">
        <h2>No accounts match</h2>
        <p className="muted">
          Check the spelling, or search by the whole email address.{' '}
          <Link href="/people">Clear</Link>
        </p>
      </div>
    );
  }
  return (
    <div className="table-scroll panel">
      <table>
        <caption className="visually-hidden">Member accounts</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Location</th>
            <th scope="col">Standing</th>
            <th scope="col" className="num">
              Open reports
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((person) => (
            <tr key={person.id}>
              <th scope="row">
                <Link href={`/people/${person.id}`}>{person.name}</Link>
                <br />
                <span className="muted small">{person.headline}</span>
              </th>
              <td>{person.email}</td>
              <td>{person.location}</td>
              <td>
                <StandingPill status={person.status} />
              </td>
              <td className="num">{person.openReports}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const eventWords = {
  joined: 'Joined',
  restrict: 'Restricted',
  suspend: 'Suspended',
  reinstate: 'Reinstated',
} as const;

/** One account: its standing and what staff have done to it. Nothing private. */
export function PersonSummary({ person }: { person: MemberAccountDetail }) {
  return (
    <>
      <div className="panel">
        <dl className="facts">
          <div>
            <dt>Standing</dt>
            <dd>
              <StandingPill status={person.status} />
            </dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{person.email}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{person.location}</dd>
          </div>
          <div>
            <dt>Joined</dt>
            <dd>{person.joinedAt.slice(0, 10)}</dd>
          </div>
          <div>
            <dt>Open reports</dt>
            <dd>{person.openReports}</dd>
          </div>
          <div>
            <dt>Organization seats</dt>
            <dd>{person.organizations.length > 0 ? person.organizations.join(', ') : 'None'}</dd>
          </div>
        </dl>
        <p className="muted">{accountStatusSummary(person.status)}</p>
        <p className="muted small">
          Staff do not see passwords, private messages, private portfolio items or submitted work
          here.
        </p>
      </div>
      <div className="table-scroll panel">
        <table>
          <caption>Account history, newest first</caption>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">What</th>
              <th scope="col">By</th>
              <th scope="col">Reason</th>
            </tr>
          </thead>
          <tbody>
            {person.history.map((event) => (
              <tr key={`${event.at}-${event.action}`}>
                <td className="nowrap">
                  <time dateTime={event.at}>{formatAuditTime(event.at)}</time>
                </td>
                <td>{eventWords[event.action]}</td>
                <td>{event.by}</td>
                <td>{event.reason ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
