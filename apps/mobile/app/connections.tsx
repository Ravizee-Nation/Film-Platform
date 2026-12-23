import { useRouter } from 'expo-router';
import { ConnectionsScreen } from '../src/screens/ConnectionsScreen';

export default function ConnectionsRoute() {
  const router = useRouter();
  return (
    <ConnectionsScreen
      onOpenPerson={(id) => router.push({ pathname: '/people/[id]', params: { id } })}
    />
  );
}
