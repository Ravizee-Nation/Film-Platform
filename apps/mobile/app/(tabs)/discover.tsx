import { discoverQuerySchema, normalizeFilters, searchQueryString } from '@film/domain';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { DiscoverScreen } from '../../src/screens/DiscoverScreen';

/** Reads a search opened from the saved list; anything invalid falls back to everyone. */
export default function DiscoverTab() {
  const params = useLocalSearchParams<Record<string, string>>();
  const router = useRouter();
  const parsed = discoverQuerySchema.safeParse({
    type: params.type,
    q: params.q,
    group: params.group || undefined,
    location: params.location,
    available: params.available,
  });
  const initial = parsed.success ? normalizeFilters(parsed.data) : undefined;
  return (
    <DiscoverScreen
      // A different saved search starts the screen again with that search.
      key={initial ? `${initial.type}?${searchQueryString(initial)}` : 'default'}
      initial={initial}
      onOpenSaved={() => router.push('/saved-searches')}
    />
  );
}
