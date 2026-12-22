import type { Metadata } from 'next';
import Link from 'next/link';
import { PersonSummary } from '../../../components/People';
import { PersonActionCard } from '../../../components/PersonActionCard';
import { FailureState, Message } from '../../../components/States';
import { actOnPerson } from '../../../lib/actions';
import { staffApi } from '../../../lib/api';

export const metadata: Metadata = { title: 'Account' };

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const api = await staffApi();
  const [result, me] = await Promise.all([api.person(id), api.me()]);
  const back = (
    <p>
      <Link href="/people">All people</Link>
    </p>
  );
  if (!result.ok) {
    return (
      <>
        <header className="page-header">
          <h1>Account</h1>
        </header>
        <FailureState reason={result.reason} what="this account" />
        {result.reason === 'not_found' ? back : null}
      </>
    );
  }
  const person = result.data;
  const canAct = me.ok && me.data.permissions.includes('people.act');
  return (
    <>
      {back}
      <header className="page-header">
        <h1>{person.name}</h1>
        <p className="muted">{person.headline}</p>
      </header>
      <p className="banner" role="note">
        {person.synthetic ? 'Demonstration account: this person is fictional. ' : ''}
        Opening this page was recorded in the audit log.
      </p>
      <PersonSummary person={person} />
      {canAct ? (
        <PersonActionCard person={person} decide={actOnPerson} />
      ) : (
        <Message tone="restricted" title="You can look up accounts, not change them">
          <p>
            Your staff role does not include restricting or suspending accounts. Pass this to a
            moderator if action is needed.
          </p>
        </Message>
      )}
    </>
  );
}
