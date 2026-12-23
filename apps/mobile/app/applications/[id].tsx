import { useLocalSearchParams, useRouter } from 'expo-router';
import { MyApplicationScreen } from '../../src/screens/MyApplicationScreen';

export default function MyApplicationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <MyApplicationScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/applications'))}
      onOpenListing={(listingId) =>
        router.push({ pathname: '/opportunity/[id]', params: { id: listingId } })
      }
    />
  );
}
