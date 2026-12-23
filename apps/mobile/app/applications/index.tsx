import { useRouter } from 'expo-router';
import { MyApplicationsScreen } from '../../src/screens/MyApplicationsScreen';

export default function MyApplicationsRoute() {
  const router = useRouter();
  return (
    <MyApplicationsScreen
      onOpen={(id) => router.push({ pathname: '/applications/[id]', params: { id } })}
    />
  );
}
