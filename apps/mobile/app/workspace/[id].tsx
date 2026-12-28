import { useLocalSearchParams, useRouter } from 'expo-router';
import { WorkspaceOrganizationScreen } from '../../src/screens/WorkspaceOrganizationScreen';

export default function WorkspaceOrganizationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <WorkspaceOrganizationScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workspace'))}
      onOpenApplicants={(listing, as) =>
        router.push({
          pathname: '/workspace/applicants',
          params: { org: id, listing, ...(as ? { as } : {}) },
        })
      }
      onOpenShortlists={(as) =>
        router.push({
          pathname: '/workspace/shortlists',
          params: { org: id, ...(as ? { as } : {}) },
        })
      }
      onOpenTalent={(as) =>
        router.push({
          pathname: '/workspace/talent',
          params: { org: id, ...(as ? { as } : {}) },
        })
      }
      onOpenInbox={(as) =>
        router.push({
          pathname: '/workspace/inbox',
          params: { org: id, ...(as ? { as } : {}) },
        })
      }
      onOpenOpportunity={(listingId) =>
        router.push({ pathname: '/opportunity/[id]', params: { id: listingId } })
      }
    />
  );
}
