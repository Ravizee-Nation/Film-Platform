import { staffSignInPlan } from '@film/domain';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Staff sign-in' };

/** Describes staff sign-in. It is not built: this page has no fields and signs nobody in. */
export default function StaffSignInPage() {
  return (
    <>
      <header className="page-header">
        <h1>Staff sign-in</h1>
        <p className="muted">How agency staff will sign in to the admin. Not built yet.</p>
      </header>
      <p className="banner" role="note">
        This page describes staff sign-in. It has no fields and cannot sign anyone in. Until it is
        built, the admin answers only in preview mode, in local and test environments, and refuses
        every request anywhere else.
      </p>
      <div className="panel">
        <h2>How it will work</h2>
        <ol>
          {staffSignInPlan.map((step) => (
            <li key={step.title}>
              <strong>{step.title}.</strong> {step.body}
            </li>
          ))}
        </ol>
      </div>
      <div className="panel">
        <h2>What it waits on</h2>
        <ul>
          <li>The authentication decision (D7) and its independent security review.</li>
          <li>A staff record in the database, with roles granted only by an agency owner.</li>
          <li>A way to recover a lost second step that needs two owners to approve.</li>
        </ul>
      </div>
    </>
  );
}
