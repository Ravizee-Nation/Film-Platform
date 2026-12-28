import { isSeatRole } from '@film/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { TalentSearchScreen } from '../../src/screens/TalentSearchScreen';

export default function TalentSearchRoute() {
  const { org, as } = useLocalSearchParams<{ org: string; as?: string }>();
  const router = useRouter();
  return (
    <TalentSearchScreen
      organizationId={org}
      as={isSeatRole(as) ? as : undefined}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workspace'))}
      onOpenPerson={(id) => router.push({ pathname: '/people/[id]', params: { id } })}
    />
  );
}
