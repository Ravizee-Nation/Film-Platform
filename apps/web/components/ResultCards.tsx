import type {
  DiscoverItem,
  OrganizationSummary,
  PersonSummary,
  ProjectSummary,
} from '@film/contracts';
import { availabilityLabels, disciplineLabel, initials } from '@film/domain';
import Link from 'next/link';

export function PersonCard({ person }: { person: PersonSummary }) {
  const others = person.disciplines.filter((key) => key !== person.primaryDiscipline);
  return (
    <article className="card result-card" aria-labelledby={`r-${person.id}`}>
      <div className="result-card__head">
        <span className="avatar" aria-hidden="true">
          {initials(person.name)}
        </span>
        <div>
          <h2 id={`r-${person.id}`}>
            <Link href={`/people/${person.id}`}>{person.name}</Link>
            {person.verified ? <span className="verified"> ✓ Verified</span> : null}
          </h2>
          <p className="muted small">
            {person.headline} · {person.location}
          </p>
        </div>
      </div>
      <ul className="facts" aria-label="Disciplines">
        <li className="pill pill--primary">{disciplineLabel(person.primaryDiscipline)}</li>
        {others.map((key) => (
          <li key={key} className="pill">
            {disciplineLabel(key)}
          </li>
        ))}
      </ul>
      <p className="small">{person.skills.slice(0, 4).join(' · ')}</p>
      <p className="muted small">
        {availabilityLabels[person.availability]} · {person.creditsCount}{' '}
        {person.creditsCount === 1 ? 'credit' : 'credits'} · {person.portfolioCount} portfolio{' '}
        {person.portfolioCount === 1 ? 'item' : 'items'}
      </p>
    </article>
  );
}

export function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <article className="card result-card" aria-labelledby={`r-${project.id}`}>
      <h2 id={`r-${project.id}`}>
        <Link href={`/projects/${project.id}`}>{project.title}</Link>
      </h2>
      <ul className="facts" aria-label="Details">
        <li className="pill pill--primary">{project.format}</li>
        <li className="pill">{project.stage}</li>
        <li className="pill">{project.location}</li>
      </ul>
      <p>{project.logline}</p>
      <p className="muted small">By {project.ownerName}</p>
      {project.seeking.length > 0 ? (
        <p className="small">
          <strong>Seeking:</strong> {project.seeking.map(disciplineLabel).join(', ')}
        </p>
      ) : null}
    </article>
  );
}

export function OrganizationCard({ organization }: { organization: OrganizationSummary }) {
  return (
    <article className="card result-card" aria-labelledby={`r-${organization.id}`}>
      <div className="result-card__head">
        <span className="avatar avatar--organization" aria-hidden="true">
          {initials(organization.name)}
        </span>
        <div>
          <h2 id={`r-${organization.id}`}>
            <Link href={`/organizations/${organization.id}`}>{organization.name}</Link>
            {organization.verified ? <span className="verified"> ✓ Verified partner</span> : null}
          </h2>
          <p className="muted small">
            {organization.kind} · {organization.location}
          </p>
        </div>
      </div>
      <p>{organization.about}</p>
      <p className="muted small">
        {organization.openOpportunities === 0
          ? 'No open opportunities'
          : `${organization.openOpportunities} open ${organization.openOpportunities === 1 ? 'opportunity' : 'opportunities'}`}
      </p>
    </article>
  );
}

export function ResultCard({ item }: { item: DiscoverItem }) {
  if (item.type === 'person') return <PersonCard person={item} />;
  if (item.type === 'project') return <ProjectCard project={item} />;
  return <OrganizationCard organization={item} />;
}
