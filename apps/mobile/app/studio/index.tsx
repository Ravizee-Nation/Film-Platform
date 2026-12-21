import { useRouter } from 'expo-router';
import { StudioScreen } from '../../src/screens/StudioScreen';

export default function StudioRoute() {
  const router = useRouter();
  return (
    <StudioScreen
      onOpen={(destination) =>
        router.push(destination === 'preview' ? '/profile' : `/studio/${destination}`)
      }
    />
  );
}
