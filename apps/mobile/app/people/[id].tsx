import { useLocalSearchParams, useRouter } from 'expo-router';
import { PersonProfileScreen } from '../../src/screens/PersonProfileScreen';

export default function PersonProfileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <PersonProfileScreen
      id={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/discover'))}
    />
  );
}
