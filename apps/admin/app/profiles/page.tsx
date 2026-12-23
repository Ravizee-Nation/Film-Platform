import type { Metadata } from 'next';
import { StaffQueue } from '../../components/StaffQueue';
import { decideProfileReview } from '../../lib/actions';
import { staffApi } from '../../lib/api';

export const metadata: Metadata = { title: 'Profile review' };

export default async function ProfileReviewPage() {
  return (
    <StaffQueue
      queue="profiles"
      title="Profile review"
      intro="You see what the public profile says and why it was flagged, nothing private."
      demoNote="Demonstration queue. These people and flags are fictional, no profile is really hidden, and decisions reset when the API restarts; the audit records are real."
      result={await (await staffApi()).profileReviews()}
      decide={decideProfileReview}
    />
  );
}
