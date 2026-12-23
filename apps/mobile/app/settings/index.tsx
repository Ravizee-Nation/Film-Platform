import { useRouter } from 'expo-router';
import { SettingsScreen } from '../../src/screens/SettingsScreen';

export default function SettingsRoute() {
  const router = useRouter();
  return (
    <SettingsScreen
      onOpen={(destination) =>
        router.push(
          destination === 'notifications' ? '/notification-settings' : `/settings/${destination}`,
        )
      }
    />
  );
}
