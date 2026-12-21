import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Welcome' };

const audiences = [
  {
    title: 'Creative professionals',
    text: 'Actors, musicians, performers, writers, directors, filmmakers and crew build a professional profile, show their work on their own terms, and find casting calls, jobs and collaborators.',
  },
  {
    title: 'Studios and industry partners',
    text: 'Verified studios, casting teams, production companies and agencies will publish opportunities, find talent and review applications.',
  },
  {
    title: 'Investors and sponsors',
    text: 'Approved investors and sponsors will discover projects and request introductions. The platform does not handle investments or payments.',
  },
];

export default function WelcomePage() {
  return (
    <>
      <header className="page-header">
        <h1>A professional network for the entertainment industry</h1>
        <p className="muted">
          Build your professional identity, show your work, and find the opportunities and people
          that move a career or a project forward. Operated by Ravizee Nation Agency.
        </p>
      </header>
      <p className="banner" role="note">
        This is a preview. Accounts are not open yet, and the people, organizations and listings
        shown are fictional examples.
      </p>
      <section className="stack" aria-labelledby="who-h">
        <h2 id="who-h">Who it is for</h2>
        {audiences.map((audience) => (
          <article key={audience.title} className="card stack stack--tight">
            <h3>{audience.title}</h3>
            <p>{audience.text}</p>
          </article>
        ))}
      </section>
      <section className="card stack stack--tight" aria-labelledby="start-h">
        <h2 id="start-h">Get started</h2>
        <p>Set up a profile on this device in a few short steps, or look around first.</p>
        <div className="actions">
          <Link className="button" href="/onboarding/intent">
            Set up your profile
          </Link>
          <Link className="button button--secondary" href="/opportunities">
            Browse opportunities
          </Link>
          <Link className="button button--secondary" href="/discover">
            Explore Discover
          </Link>
        </div>
        <p className="muted small">
          <Link href="/sign-up">Create an account</Link> and <Link href="/sign-in">Sign in</Link>{' '}
          are not available yet.
        </p>
      </section>
    </>
  );
}
