import { useRouter } from 'expo-router';
import { StudioSharingScreen } from '../../src/screens/StudioSharingScreen';

export default function StudioSharingRoute() {
  const router = useRouter();
  return (
    <StudioSharingScreen
      onOpenApplication={(id) => router.push({ pathname: '/applications/[id]', params: { id } })}
    />
  );
}
