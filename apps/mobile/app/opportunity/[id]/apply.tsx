import { useLocalSearchParams, useRouter } from 'expo-router';
import { ApplicationScreen } from '../../../src/screens/ApplicationScreen';

export default function ApplicationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <ApplicationScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/opportunities'))}
    />
  );
}
