import { isSeatRole } from '@film/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApplicantsScreen } from '../../src/screens/ApplicantsScreen';

export default function ApplicantsRoute() {
  const { org, listing, as } = useLocalSearchParams<{
    org: string;
    listing: string;
    as?: string;
  }>();
  const router = useRouter();
  const viewpoint = isSeatRole(as) ? as : undefined;
  return (
    <ApplicantsScreen
      address={{ organizationId: org, listingId: listing, as: viewpoint }}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workspace'))}
      onOpenApplicant={(applicant) =>
        router.push({
          pathname: '/workspace/applicant',
          params: { org, listing, applicant, ...(viewpoint ? { as: viewpoint } : {}) },
        })
      }
    />
  );
}
