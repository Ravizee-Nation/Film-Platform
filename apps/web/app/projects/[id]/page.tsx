import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjectView } from '../../../components/DirectoryPages';
import { StateMessage } from '../../../components/StateViews';
import { loadProject } from '../../../lib/directory';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadProject((await params).id);
  return { title: result.ok ? result.project.title : 'Project' };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const result = await loadProject(id);
  if (!result.ok && result.reason === 'not_found') notFound();
  if (!result.ok) {
    return (
      <StateMessage
        tone="error"
        title="We couldn't load this project"
        body="Check your connection and reload the page."
        action={
          <Link className="button button--secondary" href={`/projects/${id}`}>
            Try again
          </Link>
        }
      />
    );
  }
  return (
    <article className="stack profile" aria-labelledby="project-title">
      <p>
        <Link href="/discover?type=projects">‹ Back to Discover</Link>
      </p>
      {result.project.synthetic ? (
        <p className="banner" role="note">
          Demonstration project. This project and the people and organizations on it are fictional.
        </p>
      ) : null}
      <ProjectView project={result.project} />
    </article>
  );
}
