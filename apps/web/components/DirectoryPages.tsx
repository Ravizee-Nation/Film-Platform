import type { OrganizationDetail, ProjectDetail } from '@film/contracts';
import {
  disciplineLabel,
  formatDate,
  initials,
  materialsLine,
  projectMaterialAccessLabels,
} from '@film/domain';
import Link from 'next/link';

/** A public project page. Materials are named with how they are shared, never shown. */
export function ProjectView({ project }: { project: ProjectDetail }) {
  const ownerPath =
    project.owner.id === null
      ? null
      : project.owner.type === 'person'
        ? `/people/${project.owner.id}`
        : `/organizations/${project.owner.id}`;
  return (
    <>
      <header className="card stack stack--tight">
        <ul className="facts" aria-label="Details">
          <li className="pill pill--primary">{project.format}</li>
          <li className="pill">{project.stage}</li>
          <li className="pill">{project.location}</li>
        </ul>
        <h1 id="project-title">{project.title}</h1>
        <p className="muted">
          By {ownerPath ? <Link href={ownerPath}>{project.owner.name}</Link> : project.owner.name}
        </p>
        <p>{project.logline}</p>
      </header>

      <section className="card stack stack--tight" aria-labelledby="about-h">
        <h2 id="about-h">About the project</h2>
        <p>{project.synopsis}</p>
        {project.seeking.length > 0 ? (
          <>
            <h3>Looking for</h3>
            <ul className="facts" aria-label="Looking for">
              {project.seeking.map((key) => (
                <li key={key} className="pill">
                  {disciplineLabel(key)}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <section className="card stack stack--tight" aria-labelledby="team-h">
        <h2 id="team-h">Team</h2>
        <ul>
          {project.team.map((member) => (
            <li key={`${member.name}-${member.role}`}>
              {member.profileId ? (
                <Link href={`/people/${member.profileId}`}>{member.name}</Link>
              ) : (
                member.name
              )}{' '}
              · {member.role}
            </li>
          ))}
        </ul>
      </section>

      <section className="card stack stack--tight" aria-labelledby="materials-h">
        <h2 id="materials-h">Materials</h2>
        <p className="muted small">{materialsLine(project.materials)}</p>
        {project.materials.length > 0 ? (
          <ul>
            {project.materials.map((material) => (
              <li key={material.label}>
                {material.label} ·{' '}
                <span className={material.access === 'public' ? 'pill pill--open' : 'pill'}>
                  {projectMaterialAccessLabels[material.access]}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="banner" role="note">
          Materials are listed, not shown. The owner decides who can open each one. Requesting
          access opens with member accounts.
        </p>
      </section>

      {project.listings.length > 0 ? (
        <section className="card stack stack--tight" aria-labelledby="open-h">
          <h2 id="open-h">Open opportunities on this project</h2>
          <ul>
            {project.listings.map((listing) => (
              <li key={listing.id}>
                <Link href={`/opportunities/${listing.id}`}>{listing.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

/** A public organization page: what it is, whether it is verified, and what is open. */
export function OrganizationView({ organization }: { organization: OrganizationDetail }) {
  return (
    <>
      <header className="card stack stack--tight">
        <div className="result-card__head">
          <span className="avatar avatar--organization" aria-hidden="true">
            {initials(organization.name)}
          </span>
          <div>
            <h1 id="organization-name">{organization.name}</h1>
            <p className="muted">
              {[organization.kind, organization.location].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <p>
          {organization.verified ? (
            <span className="verified">✓ Verified partner</span>
          ) : (
            <span className="pill">Not yet verified</span>
          )}
        </p>
        <p className="muted small">
          {organization.verified
            ? 'The agency has checked that this organization is who it says it is.'
            : 'The agency has not yet checked this organization. Unverified organizations can only ask for collaborators.'}
        </p>
        <p>{organization.about}</p>
      </header>

      <section className="card stack stack--tight" aria-labelledby="open-h">
        <h2 id="open-h">Open opportunities</h2>
        {organization.listings.length === 0 ? (
          <p className="muted">Nothing is open at the moment.</p>
        ) : (
          <ul>
            {organization.listings.map((listing) => (
              <li key={listing.id}>
                <Link href={`/opportunities/${listing.id}`}>{listing.title}</Link>
                <span className="muted small">
                  {' '}
                  · {listing.kind}
                  {listing.deadline ? ` · closes ${formatDate(listing.deadline)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {organization.projects.length > 0 ? (
        <section className="card stack stack--tight" aria-labelledby="projects-h">
          <h2 id="projects-h">Projects</h2>
          <ul>
            {organization.projects.map((project) => (
              <li key={project.id}>
                <Link href={`/projects/${project.id}`}>{project.title}</Link>
                <span className="muted small"> · {project.format}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
