import type { ConnectionsOverview } from '@film/contracts';
import {
  connectionRules,
  connectionsSummary,
  disciplineLabel,
  formatDate,
  oldestRequestsFirst,
} from '@film/domain';
import Link from 'next/link';

const day = (iso: string) => formatDate(iso.slice(0, 10));
type Person = ConnectionsOverview['connections'][number];

function PersonLine({
  person,
}: {
  person: Pick<Person, 'id' | 'name' | 'headline' | 'primaryDiscipline' | 'location'>;
}) {
  return (
    <>
      <Link href={`/people/${person.id}`}>
        <strong>{person.name}</strong>
      </Link>
      <p className="muted small">
        {person.headline} · {disciplineLabel(person.primaryDiscipline)} · {person.location}
      </p>
    </>
  );
}

/** A fictional member's connections, requests and follows. Read-only. */
export function Connections({ overview }: { overview: ConnectionsOverview }) {
  const { connections, incoming, outgoing, following, followerCount } = overview;
  return (
    <div className="stack">
      <p className="banner" role="note">
        Demonstration. These are a fictional member’s connections ({overview.viewer.name}), not
        yours. Nothing can be requested, accepted or removed until member accounts exist.
      </p>
      <p>{connectionsSummary(overview)}</p>

      <section className="card stack stack--tight" aria-labelledby="incoming-h">
        <h2 id="incoming-h">Requests to connect</h2>
        {incoming.length === 0 ? (
          <p className="muted">Nobody is waiting for an answer.</p>
        ) : (
          <ul className="entries" aria-label="Requests to connect">
            {oldestRequestsFirst(incoming).map((request) => (
              <li key={request.id}>
                <div>
                  <PersonLine person={request} />
                  {request.note ? <p className="small">“{request.note}”</p> : null}
                  <p className="muted small">
                    Asked {day(request.requestedAt)} · {request.mutualConnections}{' '}
                    {request.mutualConnections === 1 ? 'connection' : 'connections'} in common
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack stack--tight" aria-labelledby="connections-h">
        <h2 id="connections-h">Connections</h2>
        {connections.length === 0 ? (
          <p className="muted">No connections yet.</p>
        ) : (
          <ul className="entries" aria-label="Connections">
            {connections.map((person) => (
              <li key={person.id}>
                <div>
                  <PersonLine person={person} />
                  <p className="muted small">Connected since {day(person.connectedAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack stack--tight" aria-labelledby="outgoing-h">
        <h2 id="outgoing-h">Requests you sent</h2>
        {outgoing.length === 0 ? (
          <p className="muted">You have no unanswered requests.</p>
        ) : (
          <ul className="entries" aria-label="Requests you sent">
            {outgoing.map((request) => (
              <li key={request.id}>
                <div>
                  <PersonLine person={request} />
                  <p className="muted small">Sent {day(request.requestedAt)} · not answered yet</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack stack--tight" aria-labelledby="following-h">
        <h2 id="following-h">Following</h2>
        {following.length === 0 ? (
          <p className="muted">Not following anyone yet.</p>
        ) : (
          <ul className="entries" aria-label="Following">
            {following.map((item) => (
              <li key={item.id}>
                <div>
                  <Link href={`/${item.kind === 'person' ? 'people' : 'organizations'}/${item.id}`}>
                    <strong>{item.name}</strong>
                  </Link>
                  <p className="muted small">
                    {item.kind === 'person' ? 'Person' : 'Organization'} · {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="muted small">
          {followerCount} {followerCount === 1 ? 'person follows' : 'people follow'} this member.
          Followers are shown as a number, not a list.
        </p>
      </section>

      <section className="card stack stack--tight" aria-labelledby="rules-h">
        <h2 id="rules-h">How connecting works</h2>
        <ul>
          {connectionRules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
