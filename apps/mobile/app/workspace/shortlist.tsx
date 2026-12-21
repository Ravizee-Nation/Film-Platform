import { isSeatRole } from '@film/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ShortlistScreen } from '../../src/screens/ShortlistScreen';

export default function ShortlistRoute() {
  const { org, shortlist, as } = useLocalSearchParams<{
    org: string;
    shortlist: string;
    as?: string;
  }>();
  const router = useRouter();
  const viewpoint = isSeatRole(as) ? as : undefined;
  return (
    <ShortlistScreen
      organizationId={org}
      shortlistId={shortlist}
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
