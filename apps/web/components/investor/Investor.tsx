import type { InvestorOverview, InvestorProject, PitchRequests } from '@film/contracts';
import {
  accessLine,
  formatDate,
  INVESTOR_NOTICE,
  introductionLabels,
  introductionRules,
  investorStatusFacts,
  investorStatusLabels,
  pitchAccessLabels,
  roomRules,
  waitingRequests,
  type PitchAccessState,
} from '@film/domain';
import Link from 'next/link';
import type { ReactNode } from 'react';

const day = (iso: string) => formatDate(iso.slice(0, 10));
const accessPill: Record<PitchAccessState, string> = {
  none: 'pill',
  requested: 'pill pill--closing_soon',
  granted: 'pill pill--open',
  declined: 'pill pill--closed',
  expired: 'pill pill--closed',
};

/** The frame every investor page shares. The notice is always shown. */
export function InvestorShell({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <div className="stack">
      <header className="page-header">
        <h1>{title}</h1>
        {lead ? <p className="muted">{lead}</p> : null}
      </header>
      <p className="banner" role="note">
        {INVESTOR_NOTICE}
      </p>
      {children}
    </div>
  );
}

/** Status, projects open to partners, access requests and introductions. Read-only. */
export function InvestorHome({ overview }: { overview: InvestorOverview }) {
  const { viewer, status, projects, requests, introductions } = overview;
  return (
    <>
      <section className="card stack stack--tight" aria-labelledby="status-h">
        <h2 id="status-h">Partner status</h2>
        <p>
          <strong>
            {viewer.name}, {viewer.organization}
          </strong>{' '}
          <span className={status.state === 'approved' ? 'pill pill--open' : 'pill'}>
            {investorStatusLabels[status.state]}
          </span>
          {status.decidedAt ? (
            <span className="muted small"> · {day(status.decidedAt)}</span>
          ) : null}
        </p>
        <ul>
          {investorStatusFacts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <p className="small">
          <Link href="/investor/apply">How partner status will be requested</Link>
        </p>
      </section>

      <section aria-labelledby="projects-h" className="stack stack--tight">
        <h2 id="projects-h">Projects open to partners</h2>
        <p className="muted small">
          Only projects whose owners have opened them to partners are listed. Saved projects are
          marked.
        </p>
        <ul className="rows" aria-label="Projects open to partners">
          {projects.map((project) => (
            <li key={project.id} className="card row">
              <div className="row__head">
                <Link className="row__title" href={`/investor/projects/${project.id}`}>
                  {project.title}
                </Link>
              </div>
              <ul className="facts" aria-label={`About ${project.title}`}>
                <li className="pill">{project.format}</li>
                <li className="pill">{project.stage}</li>
                <li className={accessPill[project.access.state]}>{accessLine(project.access)}</li>
                {project.saved ? <li className="pill pill--primary">Saved</li> : null}
              </ul>
              <p>{project.logline}</p>
              <p className="muted small">
                {project.ownerName} · {project.location} · Open to: {project.openTo.join(', ')}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card stack stack--tight" aria-labelledby="requests-h">
        <h2 id="requests-h">Your access requests</h2>
        {requests.length === 0 ? (
          <p className="muted">You have not asked to read any pitch.</p>
        ) : (
          <ul className="entries" aria-label="Your access requests">
            {requests.map((request) => (
              <li key={request.id}>
                <div>
                  <Link href={`/investor/projects/${request.projectId}`}>
                    {request.projectTitle}
                  </Link>
                  <p className="muted small">
                    Asked {day(request.requestedAt)}
                    {request.decidedAt ? ` · answered ${day(request.decidedAt)}` : ''}
                  </p>
                  {request.reply ? <p className="small">Owner’s reply: {request.reply}</p> : null}
                </div>
                <span className={accessPill[request.status]}>
                  {pitchAccessLabels[request.status]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card stack stack--tight" aria-labelledby="intros-h">
        <h2 id="intros-h">Introductions</h2>
        {introductions.length === 0 ? (
          <p className="muted">You have not asked for an introduction.</p>
        ) : (
          <ul className="entries" aria-label="Introductions">
            {introductions.map((intro) => (
              <li key={intro.id}>
                <div>
                  <strong>{intro.to}</strong> · {intro.projectTitle}
                  <p className="muted small">
                    Asked {day(intro.requestedAt)} · {introductionLabels[intro.status]}
                  </p>
                  {intro.followUp ? <p className="small">Your note: {intro.followUp}</p> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
        <ul className="muted small">
          {introductionRules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** One project: overview, where access stands, and the document room when it is open. */
export function InvestorProjectView({ detail }: { detail: InvestorProject }) {
  const { project, summary, team, room } = detail;
  const next: Record<PitchAccessState, string> = {
    none: 'You have not asked to read this pitch. Asking sends the owner your name, your organization and a short message. They decide.',
    requested: 'Your request is with the owner. You will be told when they answer.',
    granted: 'The owner has let you read the documents below.',
    declined:
      'The owner declined. They do not have to give a reason, and you cannot ask again for 90 days.',
    expired: 'Your access has ended. You can ask the owner again.',
  };
  return (
    <>
      <section className="card stack stack--tight" aria-labelledby="overview-h">
        <h2 id="overview-h">Overview</h2>
        <ul className="facts" aria-label="About this project">
          <li className="pill">{project.format}</li>
          <li className="pill">{project.stage}</li>
          <li className="pill">{project.location}</li>
        </ul>
        <p>{project.logline}</p>
        <p>{summary}</p>
        <dl className="answers">
          <div>
            <dt>Owner</dt>
            <dd>{project.ownerName}</dd>
          </div>
          <div>
            <dt>Open to</dt>
            <dd>{project.openTo.join(', ')}</dd>
          </div>
          <div>
            <dt>Team</dt>
            <dd>{team.map((member) => `${member.name} (${member.role})`).join(', ')}</dd>
          </div>
        </dl>
        <p className="small">
          <Link href={`/projects/${project.id}`}>See the public project page</Link>
        </p>
      </section>

      <section className="card stack stack--tight" aria-labelledby="access-h">
        <h2 id="access-h">Pitch access</h2>
        <p>
          <span className={accessPill[project.access.state]}>{accessLine(project.access)}</span>
        </p>
        <p>{next[project.access.state]}</p>
        <p className="muted small">
          Asking for access and asking for an introduction are not available in this demonstration.
        </p>
      </section>

      <section className="card stack stack--tight" aria-labelledby="room-h">
        <h2 id="room-h">Document room</h2>
        {room ? (
          <>
            <ul className="entries" aria-label="Documents">
              {room.documents.map((document) => (
                <li key={document.id}>
                  <div>
                    <strong>{document.label}</strong>
                    <p className="muted small">
                      {document.kind} · {document.pages} {document.pages === 1 ? 'page' : 'pages'} ·
                      added {formatDate(document.addedOn)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="muted small">
              These are names only. No document exists behind them and none can be opened.
            </p>
            <h3>Rules of the room</h3>
            <ul>
              {roomRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="muted">
            The room is closed to you. You cannot see which documents it holds, or how many, until
            the owner grants access.
          </p>
        )}
      </section>
    </>
  );
}

/** The owner's side: who has asked to read the pitch. Read-only. */
export function PitchRequestsView({ page }: { page: PitchRequests }) {
  const waiting = waitingRequests(page.requests);
  const answered = page.requests.filter((request) => request.status !== 'requested');
  const row = (request: PitchRequests['requests'][number]) => (
    <li key={request.id} className="card row">
      <p>
        <strong>{request.from.name}</strong>, {request.from.organization}{' '}
        {request.from.agencyApproved ? (
          <span className="pill pill--open">Approved by the agency</span>
        ) : null}
      </p>
      <p>“{request.message}”</p>
      <p className="muted small">
        Asked {day(request.requestedAt)} ·{' '}
        {accessLine({ state: request.status, expiresOn: request.expiresOn })}
      </p>
    </li>
  );
  return (
    <>
      <p>
        People who have asked to read the pitch for{' '}
        <Link href={`/projects/${page.project.id}`}>{page.project.title}</Link>. You decide, one
        request at a time. Nobody sees your documents unless you say yes.
      </p>
      <section aria-labelledby="waiting-h" className="stack stack--tight">
        <h2 id="waiting-h">Waiting for your answer</h2>
        {waiting.length === 0 ? (
          <p className="muted">Nobody is waiting on an answer.</p>
        ) : (
          <ul className="rows" aria-label="Waiting for your answer">
            {waiting.map(row)}
          </ul>
        )}
      </section>
      <section aria-labelledby="answered-h" className="stack stack--tight">
        <h2 id="answered-h">Answered</h2>
        <ul className="rows" aria-label="Answered requests">
          {answered.map(row)}
        </ul>
      </section>
      <section className="card stack stack--tight" aria-labelledby="owner-rules-h">
        <h2 id="owner-rules-h">How this protects your work</h2>
        <ul>
          <li>Only people the agency has approved can ask.</li>
          <li>You choose which documents each person may read, and for how long.</li>
          <li>Documents are view only and marked with the reader’s name.</li>
          <li>You can end access at any time. That cannot recall what someone has already read.</li>
          <li>
            Granting access is not an agreement. Any deal is made outside the platform, with your
            own advisers.
          </li>
        </ul>
        <p className="muted small">
          Granting, declining and ending access are not available in this demonstration.
        </p>
      </section>
    </>
  );
}
