import type { PersonProfile } from '@film/contracts';
import { availabilityLabels, disciplineLabel, experienceLabels, initials } from '@film/domain';

const mediaLabels = {
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
  document: 'Document',
} as const;

/**
 * A profile as a visitor sees it. Used for public profiles and for the member's own
 * preview, so the two can never look different. The caller provides the surrounding
 * article labelled by "profile-name".
 */
export function ProfileView({
  person,
  nameAs: Name = 'h1',
}: {
  person: PersonProfile;
  /** Use "h2" where the page already has its own main heading. */
  nameAs?: 'h1' | 'h2';
}) {
  const others = person.disciplines.filter((key) => key !== person.primaryDiscipline);
  return (
    <>
      <header className="card profile__head">
        <span className="avatar avatar--large" aria-hidden="true">
          {initials(person.name)}
        </span>
        <div className="stack stack--tight">
          <Name id="profile-name" className="profile__name">
            {person.name}
            {person.verified ? <span className="verified"> ✓ Verified</span> : null}
          </Name>
          <p className="muted">{[person.headline, person.location].filter(Boolean).join(' · ')}</p>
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
        {person.about ? <p>{person.about}</p> : null}
        <dl className="defs">
          <dt>Skills</dt>
          <dd>{person.skills.join(', ') || 'None listed yet'}</dd>
          <dt>Languages</dt>
          <dd>{person.languages.join(', ') || 'None listed yet'}</dd>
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
    </>
  );
}
