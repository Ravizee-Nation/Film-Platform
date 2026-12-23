import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { InvestorProjectView, InvestorShell } from '../../../../components/investor/Investor';
import { StateMessage } from '../../../../components/StateViews';
import { loadInvestorProject } from '../../../../lib/investor';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await loadInvestorProject((await params).id);
  return { title: result.ok ? `${result.detail.project.title}: partnership` : 'Project' };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const result = await loadInvestorProject(id);
  // The same answer for a project that does not exist and one not open to partners.
  if (!result.ok && result.reason === 'not_found') notFound();
  return (
    <InvestorShell title={result.ok ? result.detail.project.title : 'Project'}>
      <p>
        <Link href="/investor">Back to project partnerships</Link>
      </p>
      {result.ok ? (
        <InvestorProjectView detail={result.detail} />
      ) : (
        <StateMessage
          tone="error"
          title="We couldn't load this project"
          body="Check your connection and reload the page."
          action={
            <Link className="button button--secondary" href={`/investor/projects/${id}`}>
              Try again
            </Link>
          }
        />
      )}
    </InvestorShell>
  );
}
