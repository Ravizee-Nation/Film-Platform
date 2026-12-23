import { useLocalSearchParams, useRouter } from 'expo-router';
import { OrganizationScreen } from '../../src/screens/OrganizationScreen';

export default function OrganizationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <OrganizationScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/discover'))}
      onOpenListing={(listingId) =>
        router.push({ pathname: '/opportunity/[id]', params: { id: listingId } })
      }
      onOpenProject={(projectId) =>
        router.push({ pathname: '/projects/[id]', params: { id: projectId } })
      }
    />
  );
}
