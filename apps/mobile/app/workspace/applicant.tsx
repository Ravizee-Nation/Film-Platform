import { isSeatRole } from '@film/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApplicantScreen } from '../../src/screens/ApplicantScreen';

export default function ApplicantRoute() {
  const { org, listing, applicant, as } = useLocalSearchParams<{
    org: string;
    listing: string;
    applicant: string;
    as?: string;
  }>();
  const router = useRouter();
  return (
    <ApplicantScreen
      address={{ organizationId: org, listingId: listing, as: isSeatRole(as) ? as : undefined }}
      applicantId={applicant}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workspace'))}
      onOpenProfile={(id) => router.push({ pathname: '/people/[id]', params: { id } })}
    />
  );
}
