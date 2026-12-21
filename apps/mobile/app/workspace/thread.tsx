import { isSeatRole } from '@film/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { OrgThreadScreen } from '../../src/screens/OrgThreadScreen';

export default function OrganizationThreadRoute() {
  const { org, thread, as } = useLocalSearchParams<{ org: string; thread: string; as?: string }>();
  const router = useRouter();
  const viewpoint = isSeatRole(as) ? as : undefined;
  return (
    <OrgThreadScreen
      organizationId={org}
      threadId={thread}
      as={viewpoint}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/workspace'))}
      onOpenProfile={(id) => router.push({ pathname: '/people/[id]', params: { id } })}
      onOpenApplication={(listing, applicant) =>
        router.push({
          pathname: '/workspace/applicant',
          params: { org, listing, applicant, ...(viewpoint ? { as: viewpoint } : {}) },
        })
      }
    />
  );
}
