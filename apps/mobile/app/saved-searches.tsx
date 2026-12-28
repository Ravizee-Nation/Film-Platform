import { normalizeFilters } from '@film/domain';
import { useRouter } from 'expo-router';
import { SavedSearchesScreen } from '../src/screens/SavedSearchesScreen';

export default function SavedSearchesRoute() {
  const router = useRouter();
  return (
    <SavedSearchesScreen
      onRun={(filters) =>
        router.navigate({ pathname: '/discover', params: { ...normalizeFilters(filters) } })
      }
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/discover'))}
    />
  );
}
