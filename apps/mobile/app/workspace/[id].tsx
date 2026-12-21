import { useLocalSearchParams, useRouter } from 'expo-router';
import { WorkspaceOrganizationScreen } from '../../src/screens/WorkspaceOrganizationScreen';

export default function WorkspaceOrganizationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <WorkspaceOrganizationScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workspace'))}
      onOpenOpportunity={(listingId) =>
        router.push({ pathname: '/opportunity/[id]', params: { id: listingId } })
      }
    />
  );
}
