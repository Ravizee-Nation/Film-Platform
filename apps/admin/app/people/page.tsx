import { accountStatusSchema } from '@film/domain';
import type { Metadata } from 'next';
import { PeopleSearch, PeopleTable } from '../../components/People';
import { FailureState } from '../../components/States';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'People' };

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; status?: string | string[] }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === 'string' ? params.q.trim().slice(0, 80) : undefined;
  const status = accountStatusSchema.safeParse(params.status);
  const result = await (
    await staffApi()
  ).people({
    ...(q ? { q } : {}),
    ...(status.success ? { status: status.data } : {}),
  });
  const title = (
    <header className="page-header">
      <h1>People</h1>
      {result.ok ? (
        <p className="muted">
          {result.data.total}{' '}
          {q || status.success
            ? result.data.total === 1
              ? 'account matches'
              : 'accounts match'
            : result.data.total === 1
              ? 'account'
              : 'accounts'}
          . Email addresses are masked.
        </p>
      ) : null}
    </header>
  );
  if (!result.ok) {
    return (
      <>
        {title}
        <FailureState
          reason={result.reason === 'invalid' ? 'not_found' : result.reason}
          what="member accounts"
        />
      </>
    );
  }
  return (
    <>
      {title}
      {result.data.demo ? (
        <p className="banner" role="note">
          Demonstration accounts. These people are fictional and no real member accounts exist yet.
        </p>
      ) : null}
      <PeopleSearch q={q} status={status.success ? status.data : undefined} />
      <PeopleTable items={result.data.items} />
    </>
  );
}
