import { fetchPersonProfile } from '@film/contracts';
import { availabilityLabels, disciplineLabel, experienceLabels, initials } from '@film/domain';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { StateMessage } from '../../../components/StateViews';
import { serverApiClient } from '../../../lib/api';

export const dynamic = 'force-dynamic';

const loadProfile = cache((id: string) =>
  fetchPersonProfile(serverApiClient(), id, AbortSignal.timeout(3000)),
);

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadProfile((await params).id);
  return { title: result.ok ? result.profile.name : 'Profile' };
}

const mediaLabels = {
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
  document: 'Document',
} as const;

export default async function PersonPage({ params }: Props) {
  const { id } = await params;
  const result = await loadProfile(id);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this profile"
        body="Check your connection and reload the page."
        action={
          <Link className="button button--secondary" href={`/people/${id}`}>
            Try again
          </Link>
        }
      />
    );
  }
  const person = result.profile;
  const others = person.disciplines.filter((key) => key !== person.primaryDiscipline);
  return (
    <article className="stack profile" aria-labelledby="profile-name">
      <p>
        <Link href="/discover">‹ Back to Discover</Link>
      </p>
      {person.synthetic ? (
        <p className="banner" role="note">
          Demonstration profile. This person is fictional.
        </p>
      ) : null}
      <header className="card profile__head">
        <span className="avatar avatar--large" aria-hidden="true">
          {initials(person.name)}
        </span>
        <div className="stack stack--tight">
          <h1 id="profile-name">
            {person.name}
            {person.verified ? <span className="verified"> ✓ Verified</span> : null}
          </h1>
          <p className="muted">
            {person.headline} · {person.location}
          </p>
          <ul className="facts" aria-label="Disciplines">
            <li className="pill pill--primary">
              {disciplineLabel(person.primaryDiscipline)} · primary
            </li>
            {others.map((key) => (
              <li key={key} className="pill">
                {disciplineLabel(key)}
              </li>
            ))}
          </ul>
          <p className="small">
            <span className={`pill pill--${person.availability}`}>
              {availabilityLabels[person.availability]}
            </span>{' '}
            <span className="pill">{experienceLabels[person.experience]}</span>
          </p>
        </div>
      </header>

      <section className="card stack stack--tight" aria-labelledby="about-h">
        <h2 id="about-h">About</h2>
        <p>{person.about}</p>
        <dl className="defs">
          <dt>Skills</dt>
          <dd>{person.skills.join(', ')}</dd>
          <dt>Languages</dt>
          <dd>{person.languages.join(', ')}</dd>
        </dl>
      </section>

      <section className="card stack stack--tight" aria-labelledby="work-h">
        <h2 id="work-h">Portfolio</h2>
        {person.portfolio.length === 0 ? (
          <p className="muted">No public portfolio items.</p>
        ) : (
          <ul className="portfolio">
            {person.portfolio.map((item) => (
              <li key={item.id}>
                <div className={`media media--${item.kind}`} role="img" aria-label={item.alt}>
                  <span className="media__badge">{mediaLabels[item.kind]}</span>
                </div>
                <p className="small">{item.title}</p>
              </li>
            ))}
          </ul>
        )}
        {person.restrictedPortfolioCount > 0 ? (
          <p className="muted small">
            {person.restrictedPortfolioCount} more{' '}
            {person.restrictedPortfolioCount === 1 ? 'item is' : 'items are'} shared with members
            only or on request.
          </p>
        ) : null}
      </section>

      <section className="card stack stack--tight" aria-labelledby="credits-h">
        <h2 id="credits-h">Credits</h2>
        {person.credits.length === 0 ? (
          <p className="muted">No credits listed yet.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Year</th>
                  <th scope="col">Title</th>
                  <th scope="col">Role</th>
                  <th scope="col">Format</th>
                </tr>
              </thead>
              <tbody>
                {person.credits.map((credit) => (
                  <tr key={`${credit.title}-${credit.role}`}>
                    <td>{credit.year}</td>
                    <th scope="row">{credit.title}</th>
                    <td>{credit.role}</td>
                    <td>{credit.format}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="muted small">Connecting and messaging arrive with member accounts.</p>
    </article>
  );
}
