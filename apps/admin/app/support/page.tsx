import type { Metadata } from 'next';
import { StaffQueue } from '../../components/StaffQueue';
import { decideSupportRequest } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Support and incidents' };

export default async function SupportPage() {
  return (
    <StaffQueue
      queue="support"
      title="Support and incidents"
      intro="You see what the person wrote and what it is about. Replies go through the platform, not email."
      demoNote="Demonstration queue. These people and requests are fictional, no reply is sent, and decisions reset when the API restarts; the audit records are real. Incident tracking is not built."
      result={await (await staffApi()).supportRequests()}
      decide={decideSupportRequest}
    />
  );
}
