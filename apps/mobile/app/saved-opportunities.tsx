import { useRouter } from 'expo-router';
import { SavedOpportunitiesScreen } from '../src/screens/SavedOpportunitiesScreen';

export default function SavedOpportunitiesRoute() {
  const router = useRouter();
  return (
    <SavedOpportunitiesScreen
      onOpen={(id) => router.push({ pathname: '/opportunity/[id]', params: { id } })}
      onBrowse={() => router.replace('/opportunities')}
    />
  );
}
