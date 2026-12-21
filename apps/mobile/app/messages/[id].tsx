import { useLocalSearchParams, useRouter } from 'expo-router';
import { ConversationScreen } from '../../src/screens/ConversationScreen';

export default function ConversationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <ConversationScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/messages'))}
      onOpenProfile={(personId) =>
        router.push({ pathname: '/people/[id]', params: { id: personId } })
      }
      onOpenOpportunity={(listingId) =>
        router.push({ pathname: '/opportunity/[id]', params: { id: listingId } })
      }
    />
  );
}
