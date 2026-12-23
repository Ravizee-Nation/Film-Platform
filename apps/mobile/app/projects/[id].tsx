import { useLocalSearchParams, useRouter } from 'expo-router';
import { ProjectScreen } from '../../src/screens/ProjectScreen';

export default function ProjectRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <ProjectScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/discover'))}
      onOpenPerson={(personId) =>
        router.push({ pathname: '/people/[id]', params: { id: personId } })
      }
      onOpenOrganization={(organizationId) =>
        router.push({ pathname: '/organizations/[id]', params: { id: organizationId } })
      }
      onOpenListing={(listingId) =>
        router.push({ pathname: '/opportunity/[id]', params: { id: listingId } })
      }
    />
  );
}
