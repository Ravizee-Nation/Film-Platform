import { isSeatRole } from '@film/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { OrgInboxScreen } from '../../src/screens/OrgInboxScreen';

export default function OrganizationInboxRoute() {
  const { org, as } = useLocalSearchParams<{ org: string; as?: string }>();
  const router = useRouter();
  const viewpoint = isSeatRole(as) ? as : undefined;
  return (
    <OrgInboxScreen
      organizationId={org}
      as={viewpoint}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workspace'))}
      onOpenThread={(thread) =>
        router.push({
          pathname: '/workspace/thread',
          params: { org, thread, ...(viewpoint ? { as: viewpoint } : {}) },
        })
      }
    />
  );
}
