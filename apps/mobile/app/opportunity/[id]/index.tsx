import { useLocalSearchParams, useRouter } from 'expo-router';
import { OpportunityScreen } from '../../../src/screens/OpportunityScreen';

export default function OpportunityRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <OpportunityScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/opportunities'))}
      onOpenOrganization={(organizationId) =>
        router.push({ pathname: '/organizations/[id]', params: { id: organizationId } })
      }
      onOpenSaved={() => router.push('/saved-opportunities')}
      onApply={(listingId) =>
        router.push({ pathname: '/opportunity/[id]/apply', params: { id: listingId } })
      }
    />
  );
}
