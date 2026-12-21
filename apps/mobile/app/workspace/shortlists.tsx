import { isSeatRole } from '@film/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ShortlistsScreen } from '../../src/screens/ShortlistsScreen';

export default function ShortlistsRoute() {
  const { org, as } = useLocalSearchParams<{ org: string; as?: string }>();
  const router = useRouter();
  const viewpoint = isSeatRole(as) ? as : undefined;
  return (
    <ShortlistsScreen
      organizationId={org}
      as={viewpoint}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workspace'))}
      onOpenShortlist={(shortlist) =>
        router.push({
          pathname: '/workspace/shortlist',
          params: { org, shortlist, ...(viewpoint ? { as: viewpoint } : {}) },
        })
      }
    />
  );
}
