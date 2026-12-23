import { useLocalSearchParams, useRouter } from 'expo-router';
import { PostScreen } from '../../src/screens/PostScreen';

export default function PostRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <PostScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      onOpenLink={(link) =>
        router.push(
          link.type === 'opportunity' || link.type === 'event'
            ? { pathname: '/opportunity/[id]', params: { id: link.id } }
            : '/discover',
        )
      }
    />
  );
}
