import { partnerStatusReviewFacts } from '@film/domain';
import type { Metadata } from 'next';
import { StaffQueue } from '../../components/StaffQueue';
import { decidePartnerStatusRequest } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Partner status' };

export default async function PartnerStatusPage() {
  const result = await (await staffApi()).partnerStatusRequests();
  return (
    <>
      <StaffQueue
        queue="partner_status"
        title="Partner status"
        intro="Requests from investors, sponsors and strategic partners. No financial details are asked for or held."
        demoNote="Demonstration queue. These people and organizations are fictional, nobody is really approved, and decisions reset when the API restarts; the audit records are real. This queue stays closed until its legal review."
        result={result}
        decide={decidePartnerStatusRequest}
      />
      {result.ok ? (
        <div className="panel">
          <h2>What approval means</h2>
          <ul>
            {partnerStatusReviewFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
