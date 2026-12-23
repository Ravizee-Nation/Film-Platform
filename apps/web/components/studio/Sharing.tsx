import type { StudioSharing } from '@film/contracts';
import {
  accessRequestStatusLabels,
  activeShares,
  ENDING_ACCESS_NOTE,
  formatDate,
  pendingRequests,
  shareReasonLabels,
  sharingSummary,
  workKindLabel,
} from '@film/domain';
import Link from 'next/link';

type Party = StudioSharing['shares'][number]['recipient'];
const day = (iso: string) => formatDate(iso.slice(0, 10));

function PartyName({ party }: { party: Party }) {
  const path = party.kind === 'person' ? 'people' : 'organizations';
  return (
    <>
      {party.id ? <Link href={`/${path}/${party.id}`}>{party.name}</Link> : party.name}
      {party.kind === 'organization' ? (
        <span className="muted small">
          {' '}
          · {party.verified ? 'Verified partner' : 'Not yet verified'}
        </span>
      ) : null}
    </>
  );
}

function ShareRow({ share }: { share: StudioSharing['shares'][number] }) {
  return (
    <li className="card row">
      <p>
        <strong>
          <PartyName party={share.recipient} />
        </strong>
      </p>
      <p>Can open: {share.items.join(', ')}</p>
      <p className="muted small">
        {shareReasonLabels[share.reason]} · {share.context} · since {day(share.grantedAt)}
      </p>
      {share.status === 'ended' && share.endedAt ? (
        <p className="muted small">
          Access ended {day(share.endedAt)}. {share.endedReason}
        </p>
      ) : null}
      {share.applicationId ? (
        <p className="small">
          <Link href={`/applications/${share.applicationId}`}>See the application</Link>
        </p>
      ) : null}
    </li>
  );
}

/** A member's own view of who can open their work and who has asked to. Read-only. */
export function Sharing({ sharing }: { sharing: StudioSharing }) {
  const active = activeShares(sharing.shares);
  const ended = sharing.shares.filter((share) => share.status === 'ended');
  const waiting = pendingRequests(sharing.requests);
  const decided = sharing.requests.filter((request) => request.status !== 'pending');
  return (
    <>
      <p>
        <strong>{sharingSummary(sharing.shares)}</strong>
      </p>

      <section className="stack stack--tight" aria-labelledby="waiting-h">
        <h2 id="waiting-h">Requests waiting for you ({waiting.length})</h2>
        {waiting.length === 0 ? (
          <p className="muted">Nobody is waiting on an answer.</p>
        ) : (
          <ul className="rows">
            {waiting.map((request) => (
              <li key={request.id} className="card row" data-unread="true">
                <p>
                  <strong>
                    <PartyName party={request.requester} />
                  </strong>{' '}
                  asked to open <strong>{request.work.title}</strong> (
                  {workKindLabel(request.work.kind)})
                </p>
                {request.message ? <p>“{request.message}”</p> : null}
                <p className="muted small">Asked {day(request.requestedAt)}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="banner" role="note">
          Until you approve a request, they can see only that the work exists. Approving and
          declining open with member accounts.
        </p>
      </section>

      <section className="stack stack--tight" aria-labelledby="active-h">
        <h2 id="active-h">Who can open your work now ({active.length})</h2>
        {active.length === 0 ? (
          <p className="muted">Nobody else can open your work.</p>
        ) : (
          <ul className="rows" aria-labelledby="active-h">
            {active.map((share) => (
              <ShareRow key={share.id} share={share} />
            ))}
          </ul>
        )}
        <p className="muted small">{ENDING_ACCESS_NOTE} Ending access is not available yet.</p>
      </section>

      {ended.length > 0 ? (
        <section className="stack stack--tight" aria-labelledby="ended-h">
          <h2 id="ended-h">Access that has ended ({ended.length})</h2>
          <ul className="rows" aria-labelledby="ended-h">
            {ended.map((share) => (
              <ShareRow key={share.id} share={share} />
            ))}
          </ul>
        </section>
      ) : null}

      {decided.length > 0 ? (
        <section className="stack stack--tight" aria-labelledby="decided-h">
          <h2 id="decided-h">Requests you have answered ({decided.length})</h2>
          <ul className="rows" aria-labelledby="decided-h">
            {decided.map((request) => (
              <li key={request.id} className="card row">
                <p>
                  <strong>
                    <PartyName party={request.requester} />
                  </strong>{' '}
                  asked to open <strong>{request.work.title}</strong>
                </p>
                <p className="muted small">
                  <span className={request.status === 'approved' ? 'pill pill--open' : 'pill'}>
                    {accessRequestStatusLabels[request.status]}
                  </span>{' '}
                  {request.decidedAt ? day(request.decidedAt) : ''}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
