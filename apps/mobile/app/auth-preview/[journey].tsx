import { useLocalSearchParams } from 'expo-router';
import { AuthPreviewScreen } from '../../src/screens/AuthPreviewScreen';

export default function AuthPreviewRoute() {
  const { journey } = useLocalSearchParams<{ journey: string }>();
  return <AuthPreviewScreen initialJourney={journey === 'sign-in' ? 'sign-in' : 'register'} />;
}
